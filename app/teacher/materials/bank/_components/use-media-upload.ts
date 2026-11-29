"use client"

import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import {
  useConfirmMediaMutation,
  useDeleteMediaMutation,
  usePresignMediaMutation,
} from "@/hooks/use-media"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import { queryKeys } from "@/lib/api/query-keys"
import { detectMediaFile, uploadWithProgress } from "@/lib/media-file"
import {
  MEDIA_MAX_PARALLEL,
  partitionSelectedMediaFiles,
  type UploadingItem,
} from "@/app/teacher/media/media-library-helpers"

export function useMediaUpload(onDetectedType: (type: "audio" | "image") => void) {
  const queryClient = useQueryClient()
  const presignMutation = usePresignMediaMutation()
  const confirmMutation = useConfirmMediaMutation()
  const deleteMutation = useDeleteMediaMutation()
  const [uploading, setUploading] = React.useState<UploadingItem[]>([])

  const runUpload = async (item: UploadingItem) => {
    const detected = detectMediaFile(item.file)
    if (!detected) {
      toast.error(`Định dạng không hỗ trợ: ${item.file.name}`, {
        description: "Chỉ chấp nhận MP3, WAV, PNG, JPG.",
      })
      return
    }
    const patch = (p: Partial<UploadingItem>) =>
      setUploading((prev) =>
        prev.map((u) => (u.localId === item.localId ? { ...u, ...p } : u))
      )
    try {
      patch({ status: "presigning" })
      const presign = await presignMutation.mutateAsync({
        filename: item.file.name,
        mimeType: detected.mimeType,
        type: detected.type,
        size: item.file.size,
      })
      patch({ mediaId: presign.mediaId, status: "uploading" })
      await uploadWithProgress(
        presign.uploadUrl,
        item.file,
        detected.mimeType,
        (pct) => patch({ progress: pct })
      )
      patch({ status: "confirming" })
      await confirmMutation.mutateAsync(presign.mediaId)
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
      setUploading((prev) => prev.filter((u) => u.localId !== item.localId))
      toast.success(`Đã tải lên tệp ${item.file.name}`)
    } catch (err) {
      patch({
        status: "error",
        errorMessage: formatApiError(err, "Tải lên thất bại"),
      })
    }
  }

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return
    const { valid, errors } = partitionSelectedMediaFiles(Array.from(files))

    for (const err of errors) {
      if (err.reason === "unsupported") {
        toast.error(`Định dạng không hỗ trợ: ${err.filename}`, {
          description: "Chỉ chấp nhận MP3, WAV, PNG, JPG.",
        })
      } else {
        toast.error(`Tệp vượt quá 100MB: ${err.filename}`)
      }
    }
    if (valid.length === 0) return

    const firstType = detectMediaFile(valid[0])?.type
    onDetectedType(firstType === "image" ? "image" : "audio")

    const queue = valid.map((file, i) => ({
      localId: `up-${Date.now()}-${i}`,
      file,
      progress: 0,
      status: "presigning" as const,
    }))
    setUploading((prev) => [...prev, ...queue])

    let idx = 0
    const workers = Array.from(
      { length: Math.min(MEDIA_MAX_PARALLEL, queue.length) },
      async () => {
        while (idx < queue.length) {
          const current = queue[idx++]
          await runUpload(current)
        }
      }
    )
    void Promise.all(workers)
  }

  const retryUpload = (item: UploadingItem) => {
    setUploading((prev) =>
      prev.map((u) =>
        u.localId === item.localId
          ? { ...u, status: "presigning", progress: 0, errorMessage: undefined }
          : u
      )
    )
    void runUpload({ ...item, status: "presigning", progress: 0 })
  }

  const discardUpload = async (item: UploadingItem) => {
    if (item.mediaId) {
      try {
        await deleteMutation.mutateAsync(item.mediaId)
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
      } catch (err) {
        if (err instanceof ApiError && err.code === "MEDIA_IN_USE") {
          toast.error("Tệp đang được sử dụng, không thể huỷ bỏ")
          return
        }
      }
    }
    setUploading((prev) => prev.filter((u) => u.localId !== item.localId))
  }

  return {
    uploading,
    deleteMutation,
    handleFiles,
    retryUpload,
    discardUpload,
  }
}
