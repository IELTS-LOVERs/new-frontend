"use client"

import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { compressImageFile } from "@/features/media/lib/compress-image"
import { useConfirmMediaMutation, usePresignMediaMutation } from "@/hooks/use-media"
import { formatApiError } from "@/lib/api/error-messages"
import { queryKeys } from "@/lib/api/query-keys"
import type { MediaAsset } from "@/lib/api/types"
import { detectMediaFile, formatSize, uploadWithProgress, UploadError } from "@/lib/media-file"

const MAX_SIZE = 100 * 1024 * 1024 // 100MB

/** #11: one retry for transient network/5xx failures. */
async function uploadWithRetry(
  url: string,
  file: File,
  contentType: string,
  onProgress: (pct: number) => void
): Promise<void> {
  try {
    await uploadWithProgress(url, file, contentType, onProgress)
  } catch (error) {
    if (!(error instanceof UploadError) || !error.retryable) throw error
    onProgress(0)
    await uploadWithProgress(url, file, contentType, onProgress)
  }
}

export interface UploadingState {
  name: string
  size: number
  progress: number
  status: "compressing" | "presigning" | "uploading" | "confirming"
}

export function useMediaPickerUpload({
  targetType,
  onUploaded,
}: {
  targetType: "audio" | "image"
  onUploaded: (asset: MediaAsset) => void
}) {
  const [uploadingState, setUploadingState] = React.useState<UploadingState | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)
  const queryClient = useQueryClient()
  const presignMutation = usePresignMediaMutation()
  const confirmMutation = useConfirmMediaMutation()

  const handleUploadFile = async (file: File) => {
    if (!file) return
    if (file.size > MAX_SIZE) {
      toast.error("Dung lượng tệp vượt quá giới hạn 100MB")
      return
    }
    const detected = detectMediaFile(file)
    if (targetType === "audio" && detected?.type !== "audio") {
      toast.error("Vui lòng chọn tệp âm thanh (MP3 hoặc WAV)")
      return
    }
    if (targetType === "image" && detected?.type !== "image") {
      toast.error("Vui lòng chọn tệp hình ảnh (PNG hoặc JPG/JPEG)")
      return
    }
    if (!detected) {
      toast.error("Định dạng tệp không được hỗ trợ. Chỉ chấp nhận MP3, WAV, PNG, JPG")
      return
    }

    const fileKind: "audio" | "image" = detected.type
    const isImage = fileKind === "image"
    setUploadingState({
      name: file.name,
      size: file.size,
      progress: 0,
      status: isImage ? "compressing" : "presigning",
    })

    try {
      // #11: resize/compress photos before presigning; helper falls back on failure.
      const uploadFile = isImage ? await compressImageFile(file) : file
      const validMime = detectMediaFile(uploadFile)?.mimeType ?? detected.mimeType

      setUploadingState((prev) =>
        prev ? { ...prev, name: uploadFile.name, size: uploadFile.size, status: "presigning" } : null
      )
      const presign = await presignMutation.mutateAsync({
        filename: uploadFile.name,
        mimeType: validMime,
        type: fileKind,
        size: uploadFile.size,
      })

      setUploadingState((prev) => (prev ? { ...prev, status: "uploading" } : null))
      await uploadWithRetry(presign.uploadUrl, uploadFile, validMime, (pct) => {
        setUploadingState((prev) => (prev ? { ...prev, progress: pct } : null))
      })

      setUploadingState((prev) => (prev ? { ...prev, status: "confirming", progress: 100 } : null))
      const confirmed = await confirmMutation.mutateAsync(presign.mediaId)
      const resolvedUrl = confirmed.previewUrl ?? presign.previewUrl ?? presign.publicUrl

      onUploaded({
        id: presign.mediaId,
        url: resolvedUrl,
        type: fileKind,
        originalName: uploadFile.name,
        mimeType: validMime,
        size: uploadFile.size,
        sizeLabel: formatSize(uploadFile.size),
        uploadedAt: new Date().toISOString(),
        usageCount: 0,
        status: "ready",
      })
      void queryClient.invalidateQueries({ queryKey: queryKeys.media.all })
      toast.success(`Đã tải lên tệp: ${uploadFile.name}`)
    } catch (err) {
      toast.error(formatApiError(err, "Tải lên thất bại"))
    } finally {
      setUploadingState(null)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  return {
    fileInputRef,
    uploadingState,
    isUploading: Boolean(uploadingState),
    handleUploadFile,
  }
}
