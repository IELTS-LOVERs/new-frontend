"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { IconMusic, IconPhoto, IconSearch, IconUpload } from "@tabler/icons-react"
import { toast } from "sonner"
import { useMediaQuery } from "@/hooks/use-media"
import type { MediaAsset } from "@/lib/api/types"
import { formatSize } from "@/lib/media-file"
import { MediaPickerGrid, MediaPickerUploadProgress } from "./media-picker-grid"
import { useMediaPickerUpload } from "./use-media-picker-upload"

export interface MediaPickerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  type?: "audio" | "image" | "all"
  onSelect?: (asset: MediaAsset) => void
}

export function MediaPicker({ open, onOpenChange, type = "all", onSelect }: MediaPickerProps) {
  // Remount body on open/close so transient state starts fresh without effect sync.
  return (
    <MediaPickerBody
      key={open ? "open" : "closed"}
      open={open}
      onOpenChange={onOpenChange}
      type={type}
      onSelect={onSelect}
    />
  )
}

function MediaPickerBody({ open, onOpenChange, type = "all", onSelect }: MediaPickerProps) {
  const [tab, setTab] = React.useState<string>(type === "all" ? "image" : type)
  const [query, setQuery] = React.useState("")
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [localUploaded, setLocalUploaded] = React.useState<MediaAsset[]>([])
  const [isDragging, setIsDragging] = React.useState(false)
  const [failedUrls, setFailedUrls] = React.useState<Record<string, true>>({})

  const targetType = type === "all" ? (tab as "audio" | "image") : type
  const mediaQuery = useMediaQuery({ type: targetType, limit: 100 }, open)

  const { fileInputRef, uploadingState, isUploading, handleUploadFile } = useMediaPickerUpload({
    targetType,
    onUploaded: (newAsset) => {
      setLocalUploaded((prev) => [newAsset, ...prev])
      setSelectedId(newAsset.id)
    },
  })

  const rawAssets: MediaAsset[] = React.useMemo(() => {
    const base: MediaAsset[] = (mediaQuery.data?.items ?? []).map((m) => ({
      id: m.id,
      url: m.url,
      type: m.type,
      originalName: m.originalName ?? "Tệp chưa đặt tên",
      mimeType: m.mimeType,
      size: m.size,
      sizeLabel: formatSize(m.size),
      uploadedAt: m.createdAt ?? new Date().toISOString(),
      usageCount: 0,
      status: "ready" as const,
    }))
    const existingIds = new Set(base.map((b) => b.id))
    return [...localUploaded.filter((a) => !existingIds.has(a.id)), ...base]
  }, [mediaQuery.data?.items, localUploaded])

  const assets = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return rawAssets
      .filter((m) => (m.status === "ready" || !m.status) && m.type === targetType)
      .filter((m) => !q || (m.originalName ?? "").toLowerCase().includes(q) || (m.id ?? "").toLowerCase().includes(q))
  }, [rawAssets, targetType, query])

  const selected = assets.find((a) => a.id === selectedId)

  const handleConfirm = () => {
    if (!selected) return
    onSelect?.(selected)
    toast.success(`Đã chọn: ${selected.originalName}`)
    onOpenChange(false)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isDragging) setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.currentTarget.contains(e.relatedTarget as Node)) return
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void handleUploadFile(file)
  }

  const acceptedMimeTypes =
    targetType === "audio"
      ? "audio/mpeg,audio/wav,.mp3,.wav"
      : targetType === "image"
      ? "image/png,image/jpeg,.png,.jpg,.jpeg"
      : "audio/mpeg,audio/wav,image/png,image/jpeg,.mp3,.wav,.png,.jpg,.jpeg"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex max-h-[90vh] flex-col overflow-hidden sm:max-w-2xl"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <DialogHeader className="shrink-0">
          <DialogTitle className="font-heading text-lg font-bold">Chọn từ Thư viện Media</DialogTitle>
          <DialogDescription className="text-xs">
            Tìm và chọn tệp đã có, hoặc tải lên trực tiếp từ máy tính để sử dụng ngay.
          </DialogDescription>
        </DialogHeader>

        <input
          ref={fileInputRef}
          type="file"
          accept={acceptedMimeTypes}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleUploadFile(file)
          }}
        />

        <div className="relative flex min-h-0 flex-1 flex-col gap-3">
          {isDragging && (
            <div className="backdrop-blur-xs absolute inset-0 z-50 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-primary bg-primary/10">
              <IconUpload size={36} className="mb-2 animate-bounce text-primary" aria-hidden />
              <p className="text-sm font-semibold text-primary">Thả tệp vào đây để tải lên ngay</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {targetType === "audio" ? "Hỗ trợ định dạng MP3, WAV" : "Hỗ trợ định dạng PNG, JPG"}
              </p>
            </div>
          )}

          <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
            <div className="flex shrink-0 items-center justify-between gap-3 pb-1">
              {type === "all" ? (
                <TabsList>
                  <TabsTrigger value="image" className="gap-1.5 text-xs">
                    <IconPhoto size={14} aria-hidden /> Hình ảnh
                  </TabsTrigger>
                  <TabsTrigger value="audio" className="gap-1.5 text-xs">
                    <IconMusic size={14} aria-hidden /> Audio
                  </TabsTrigger>
                </TabsList>
              ) : (
                <div className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1 text-xs font-semibold text-foreground">
                  {targetType === "audio" ? <IconMusic size={14} aria-hidden /> : <IconPhoto size={14} aria-hidden />}
                  <span>{targetType === "audio" ? "Audio (Âm thanh)" : "Hình ảnh"}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <div className="relative w-44 sm:w-56">
                  <IconSearch size={14} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm tệp..." className="h-8 pl-8 text-xs" />
                </div>
                <Button type="button" size="sm" variant="outline" disabled={isUploading} onClick={() => fileInputRef.current?.click()} className="h-8 shrink-0 border-primary/30 text-xs text-primary hover:bg-primary/5">
                  <IconUpload data-icon="inline-start" aria-hidden />
                  <span>Tải tệp lên</span>
                </Button>
              </div>
            </div>

            {uploadingState && <MediaPickerUploadProgress uploadingState={uploadingState} />}

            <TabsContent value={tab} className="mt-2 min-h-0 flex-1 overflow-y-auto pr-1">
              <MediaPickerGrid
                tab={tab}
                targetType={targetType}
                assets={assets}
                selectedId={selectedId}
                failedUrls={failedUrls}
                isLoading={mediaQuery.isLoading}
                isError={mediaQuery.isError}
                error={mediaQuery.error}
                isUploading={isUploading}
                onSelectId={setSelectedId}
                onImageError={(url) => setFailedUrls((prev) => ({ ...prev, [url]: true }))}
                onRetry={() => void mediaQuery.refetch()}
                onTriggerUpload={() => fileInputRef.current?.click()}
              />
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="shrink-0 border-t border-border pt-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="text-xs"
          >
            <IconUpload data-icon="inline-start" aria-hidden />
            Tải tệp từ máy tính
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <Button type="button" size="sm" onClick={handleConfirm} disabled={!selected || isUploading} className="font-semibold">
              Chọn tệp
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
