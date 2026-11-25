"use client"

import * as React from "react"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import {
  IconFolder,
  IconMusic,
  IconPhoto,
  IconRefresh,
  IconSearch,
  IconUpload,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  useConfirmMediaMutation,
  useDeleteMediaMutation,
  useMediaQuery,
  usePresignMediaMutation,
} from "@/hooks/use-media"
import { ApiError } from "@/lib/api/client"
import type { MediaListItem } from "@/lib/api/media"
import { detectMediaFile, uploadWithProgress } from "@/lib/media-file"
import { MediaDeleteDialog } from "./_components/media-delete-dialog"
import { MediaLibraryTable } from "./_components/media-library-table"
import { MediaPreviewDialog } from "./_components/media-preview-dialog"
import { MediaUploadDropzone } from "./_components/media-upload-dropzone"
import {
  MEDIA_MAX_PARALLEL,
  MEDIA_PAGE_SIZE,
  filterMediaByQuery,
  formatDeleteMediaError,
  partitionSelectedMediaFiles,
  type MediaPreviewItem,
  type UploadingItem,
} from "./media-library-helpers"

export default function TeacherMediaPage() {
  const [tab, setTab] = useQueryState("type", parseAsString.withDefault("audio"))
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1))
  const [query, setQuery] = React.useState("")
  const [playingId, setPlayingId] = React.useState<string | null>(null)
  const [preview, setPreview] = React.useState<MediaPreviewItem | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<MediaListItem | null>(
    null
  )
  const [uploading, setUploading] = React.useState<UploadingItem[]>([])
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.onended = null
        audioRef.current.src = ""
        audioRef.current = null
      }
    }
  }, [])

  const type = tab === "image" ? "image" : "audio"
  const mediaQuery = useMediaQuery({ type, page, limit: MEDIA_PAGE_SIZE })
  const presignMutation = usePresignMediaMutation()
  const confirmMutation = useConfirmMediaMutation()
  const deleteMutation = useDeleteMediaMutation()

  const items = React.useMemo(
    () => mediaQuery.data?.items ?? [],
    [mediaQuery.data?.items]
  )
  const meta = mediaQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1

  const filtered = React.useMemo(
    () => filterMediaByQuery(items, query),
    [items, query]
  )

  const uploadingForTab = uploading.filter(
    (u) => detectMediaFile(u.file)?.type === type
  )

  const copyUrl = (asset: { url?: string; originalName?: string }) => {
    if (!asset.url) return
    navigator.clipboard?.writeText(asset.url)
    toast.success("Đã sao chép URL tệp vào clipboard")
  }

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
      setUploading((prev) => prev.filter((u) => u.localId !== item.localId))
      toast.success(`Đã tải lên tệp ${item.file.name}`)
    } catch (err) {
      patch({
        status: "error",
        errorMessage:
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Tải lên thất bại",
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
    setTab(firstType === "image" ? "image" : "audio")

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
      } catch (err) {
        if (err instanceof ApiError && err.code === "MEDIA_IN_USE") {
          toast.error("Tệp đang được sử dụng, không thể huỷ bỏ")
          return
        }
        // Media chưa confirm hoặc đã hết hạn presign có thể không tồn tại trên server
      }
    }
    setUploading((prev) => prev.filter((u) => u.localId !== item.localId))
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      if (playingId === deleteTarget.id) {
        audioRef.current?.pause()
        setPlayingId(null)
      }
      toast.success("Đã xoá tệp")
      setDeleteTarget(null)
    } catch (err) {
      const formatted = formatDeleteMediaError(err)
      toast.error(formatted.title, {
        description: formatted.description,
      })
    }
  }

  const togglePlay = (asset: MediaListItem) => {
    if (playingId === asset.id) {
      audioRef.current?.pause()
      setPlayingId(null)
      return
    }
    if (asset.url) {
      if (!audioRef.current) audioRef.current = new Audio()
      audioRef.current.src = asset.url
      audioRef.current
        .play()
        .catch(() => toast.error("Không thể phát tệp audio"))
      setPlayingId(asset.id)
      audioRef.current.onended = () => setPlayingId(null)
    }
  }

  const isLoading = mediaQuery.isLoading
  const isError = mediaQuery.isError

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Thư viện Media" },
        ]}
        title="Quản lý Thư viện Media"
        description="Quản lý tệp audio và hình ảnh dùng cho đề thi. Hỗ trợ MP3, WAV, PNG, JPG tối đa 100MB."
        actions={
          <Button
            variant="default"
            size="sm"
            className="gap-2 font-semibold"
            onClick={() => inputRef.current?.click()}
          >
            <IconUpload size={16} />
            <span>Tải lên tệp mới</span>
          </Button>
        }
      />

      <MediaUploadDropzone
        inputRef={inputRef}
        onFilesSelected={handleFiles}
      />

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v)
          setPage(null)
        }}
        className="space-y-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="bg-muted/50 p-1">
            <TabsTrigger value="audio" className="gap-1.5 text-xs">
              <IconMusic size={14} />
              <span>Audio</span>
            </TabsTrigger>
            <TabsTrigger value="image" className="gap-1.5 text-xs">
              <IconPhoto size={14} />
              <span>Hình ảnh</span>
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2">
            <div className="relative sm:w-64">
              <IconSearch
                size={15}
                className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo tên tệp..."
                className="h-9 pl-9 text-xs"
              />
            </div>
            <p className="text-xs text-muted-foreground hidden sm:block">
              {filtered.length + uploadingForTab.length} tệp
            </p>
          </div>
        </div>

        <TabsContent value={tab} className="mt-0 space-y-4">
          {isLoading ? (
            <Card className="border-border shadow-xs">
              <div className="space-y-3 p-6">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            </Card>
          ) : isError ? (
            <Card className="border-border shadow-xs">
              <div className="flex flex-col items-center gap-3 p-10 text-center">
                <p className="text-sm font-medium text-foreground">
                  Không tải được thư viện media
                </p>
                <p className="text-xs text-muted-foreground">
                  {mediaQuery.error instanceof ApiError
                    ? mediaQuery.error.message
                    : "Đã xảy ra lỗi. Vui lòng thử lại."}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-xs font-medium"
                  onClick={() => mediaQuery.refetch()}
                >
                  <IconRefresh size={14} />
                  <span>Thử lại</span>
                </Button>
              </div>
            </Card>
          ) : filtered.length === 0 && uploadingForTab.length === 0 ? (
            <EmptyState
              icon={IconFolder}
              title={`Chưa có ${tab === "audio" ? "audio" : "hình ảnh"} nào`}
              description={
                query
                  ? `Không tìm thấy tệp nào phù hợp với từ khóa "${query}".`
                  : "Tải lên tệp đầu tiên để dùng trong câu hỏi và đề thi."
              }
              action={
                <Button
                  variant="default"
                  size="sm"
                  className="gap-2 font-semibold"
                  onClick={() => inputRef.current?.click()}
                >
                  <IconUpload size={15} />
                  <span>Tải lên tệp ngay</span>
                </Button>
              }
            />
          ) : (
            <MediaLibraryTable
              tab={tab}
              uploadingForTab={uploadingForTab}
              items={filtered}
              meta={meta}
              page={page}
              totalPages={totalPages}
              playingId={playingId}
              isDeletePending={deleteMutation.isPending}
              onRetryUpload={retryUpload}
              onDiscardUpload={discardUpload}
              onTogglePlay={togglePlay}
              onPreview={setPreview}
              onCopyUrl={copyUrl}
              onRequestDelete={setDeleteTarget}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          )}
        </TabsContent>
      </Tabs>

      <MediaPreviewDialog
        preview={preview}
        onClose={() => setPreview(null)}
        onCopyUrl={copyUrl}
      />

      <MediaDeleteDialog
        asset={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        isPending={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
