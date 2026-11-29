"use client"

import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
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
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useMediaQuery } from "@/hooks/use-media"
import { formatApiError } from "@/lib/api/error-messages"
import type { MediaListItem } from "@/lib/api/media"
import { queryKeys } from "@/lib/api/query-keys"
import { detectMediaFile } from "@/lib/media-file"
import { MediaDeleteDialog } from "@/app/teacher/media/_components/media-delete-dialog"
import { MediaLibraryTable } from "@/app/teacher/media/_components/media-library-table"
import { MediaPreviewDialog } from "@/app/teacher/media/_components/media-preview-dialog"
import { MediaUploadDropzone } from "@/app/teacher/media/_components/media-upload-dropzone"
import {
  MEDIA_PAGE_SIZE,
  filterMediaByQuery,
  formatDeleteMediaError,
  type MediaPreviewItem,
} from "@/app/teacher/media/media-library-helpers"
import { useMediaUpload } from "./use-media-upload"

export interface MediaBankPanelProps {
  uploadTrigger?: number
}

export function MediaBankPanel({ uploadTrigger = 0 }: MediaBankPanelProps) {
  const queryClient = useQueryClient()
  const [tab, setTab] = useQueryState("type", parseAsString.withDefault("audio"))
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1))
  const [query, setQuery] = React.useState("")
  const [playingId, setPlayingId] = React.useState<string | null>(null)
  const [preview, setPreview] = React.useState<MediaPreviewItem | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<MediaListItem | null>(null)
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const prevUploadTriggerRef = React.useRef(uploadTrigger)
  React.useEffect(() => {
    if (uploadTrigger > prevUploadTriggerRef.current) {
      prevUploadTriggerRef.current = uploadTrigger
      inputRef.current?.click()
    }
  }, [uploadTrigger])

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
  const upload = useMediaUpload((detectedType) =>
    setTab(detectedType === "image" ? "image" : null)
  )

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
  const uploadingForTab = upload.uploading.filter(
    (u) => detectMediaFile(u.file)?.type === type
  )

  const copyUrl = (asset: { url?: string; originalName?: string }) => {
    if (!asset.url) return
    navigator.clipboard?.writeText(asset.url)
    toast.success("Đã sao chép URL tệp vào clipboard")
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await upload.deleteMutation.mutateAsync(deleteTarget.id)
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
      if (playingId === deleteTarget.id) {
        audioRef.current?.pause()
        setPlayingId(null)
      }
      toast.success("Đã xoá tệp")
      setDeleteTarget(null)
    } catch (err) {
      const formatted = formatDeleteMediaError(err)
      toast.error(formatted.title, { description: formatted.description })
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
        .catch(() => toast.error("Không thể phát tệp âm thanh"))
      setPlayingId(asset.id)
      audioRef.current.onended = () => setPlayingId(null)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <MediaUploadDropzone
        inputRef={inputRef}
        onFilesSelected={upload.handleFiles}
      />

      <Tabs
        value={type}
        onValueChange={(v) => {
          setTab(v === "image" ? "image" : null)
          setPage(null)
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="audio" className="text-xs">
              <IconMusic data-icon="inline-start" aria-hidden />
              <span>Âm thanh</span>
            </TabsTrigger>
            <TabsTrigger value="image" className="text-xs">
              <IconPhoto data-icon="inline-start" aria-hidden />
              <span>Hình ảnh</span>
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2">
            <div className="relative sm:w-64">
              <IconSearch
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo tên tệp..."
                className="h-9 pl-9 text-xs"
              />
            </div>
            <p className="hidden text-xs tabular-nums text-muted-foreground sm:block">
              {filtered.length + uploadingForTab.length} tệp
            </p>
          </div>
        </div>

        <TabsContent value={type} className="mt-0 flex flex-col gap-4">
          {mediaQuery.isLoading ? (
            <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : mediaQuery.isError ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-surface p-10 text-center">
              <p className="text-sm font-medium text-foreground">
                Không tải được kho tệp
              </p>
              <p className="text-xs text-muted-foreground">
                {formatApiError(mediaQuery.error, "Đã xảy ra lỗi. Vui lòng thử lại.")}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="text-xs font-medium"
                onClick={() => mediaQuery.refetch()}
              >
                <IconRefresh data-icon="inline-start" aria-hidden />
                <span>Thử lại</span>
              </Button>
            </div>
          ) : filtered.length === 0 && uploadingForTab.length === 0 ? (
            <EmptyState
              icon={IconFolder}
              title={`Chưa có ${type === "audio" ? "âm thanh" : "hình ảnh"} nào`}
              description={
                query
                  ? `Không tìm thấy tệp nào phù hợp với từ khóa "${query}".`
                  : "Tải lên tệp đầu tiên để dùng trong câu hỏi và đề thi."
              }
              action={
                <Button
                  variant="default"
                  size="sm"
                  className="font-semibold"
                  onClick={() => inputRef.current?.click()}
                >
                  <IconUpload data-icon="inline-start" aria-hidden />
                  <span>Tải lên tệp ngay</span>
                </Button>
              }
            />
          ) : (
            <MediaLibraryTable
              tab={type}
              uploadingForTab={uploadingForTab}
              items={filtered}
              meta={meta}
              page={page}
              totalPages={totalPages}
              playingId={playingId}
              isDeletePending={upload.deleteMutation.isPending}
              onRetryUpload={upload.retryUpload}
              onDiscardUpload={upload.discardUpload}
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
        isPending={upload.deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
