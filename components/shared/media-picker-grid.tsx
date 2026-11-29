"use client"

import * as React from "react"
import {
  IconCircleCheck,
  IconLoader2,
  IconPhoto,
  IconPlayerPlay,
  IconUpload,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { formatApiError } from "@/lib/api/error-messages"
import type { MediaAsset } from "@/lib/api/types"
import { formatSize } from "@/lib/media-file"
import { cn } from "@/lib/utils"
import type { UploadingState } from "./use-media-picker-upload"

export function MediaPickerUploadProgress({ uploadingState }: { uploadingState: UploadingState }) {
  const statusLabel =
    uploadingState.status === "compressing"
      ? "Đang tối ưu ảnh…"
      : uploadingState.status === "presigning"
      ? "Chuẩn bị..."
      : uploadingState.status === "confirming"
      ? "Xác thực..."
      : `${uploadingState.progress}%`

  return (
    <div className="mt-2 flex shrink-0 flex-col gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
      <div className="flex items-center justify-between text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <IconLoader2 size={15} className="shrink-0 animate-spin text-primary" aria-hidden />
          <span className="truncate font-medium text-foreground">{uploadingState.name}</span>
          <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
            ({formatSize(uploadingState.size)})
          </span>
        </div>
        <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-primary">
          {statusLabel}
        </span>
      </div>
      <Progress value={uploadingState.progress} className="h-1.5" />
    </div>
  )
}

interface MediaPickerGridProps {
  tab: string
  targetType: "audio" | "image"
  assets: MediaAsset[]
  selectedId: string | null
  failedUrls: Record<string, true>
  isLoading: boolean
  isError: boolean
  error: unknown
  isUploading: boolean
  onSelectId: (id: string) => void
  onImageError: (url: string) => void
  onRetry: () => void
  onTriggerUpload: () => void
}

export function MediaPickerGrid(props: MediaPickerGridProps) {
  const {
    tab, targetType, assets, selectedId, failedUrls,
    isLoading, isError, error, isUploading,
    onSelectId, onImageError, onRetry, onTriggerUpload,
  } = props

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 py-2">
        <Skeleton className="h-14 w-full rounded-lg" />
        <Skeleton className="h-14 w-full rounded-lg" />
        <Skeleton className="h-14 w-full rounded-lg" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-8 text-center">
        <p className="text-xs font-semibold text-destructive">Không tải được thư viện media</p>
        <p className="text-[11px] text-muted-foreground">
          {formatApiError(error, "Vui lòng thử lại.")}
        </p>
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          Thử lại
        </Button>
      </div>
    )
  }

  if (assets.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-4 py-10 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <IconUpload size={22} aria-hidden />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-foreground">
            Chưa có tệp {targetType === "audio" ? "âm thanh" : "hình ảnh"} nào
          </p>
          <p className="mx-auto max-w-sm text-[11px] text-muted-foreground">
            Kéo thả tệp vào đây hoặc nhấn nút bên dưới để tải trực tiếp từ máy tính của bạn.
          </p>
        </div>
        <div className="pt-1">
          <Button type="button" size="sm" onClick={onTriggerUpload} disabled={isUploading} className="text-xs">
            <IconUpload data-icon="inline-start" aria-hidden />
            Tải tệp từ máy tính
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground/75">
          {targetType === "audio"
            ? "Định dạng hỗ trợ: MP3, WAV (tối đa 100MB)"
            : "Định dạng hỗ trợ: PNG, JPG, JPEG (tối đa 100MB)"}
        </p>
      </div>
    )
  }

  if (tab === "image") {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {assets.map((asset) => (
          <button
            key={asset.id}
            type="button"
            onClick={() => onSelectId(asset.id)}
            className={cn(
              "group relative aspect-video cursor-pointer overflow-hidden rounded-lg border-2 bg-muted text-left transition-all",
              selectedId === asset.id
                ? "border-primary ring-2 ring-primary/30"
                : "border-transparent hover:border-border"
            )}
          >
            {!asset.url || failedUrls[asset.url] ? (
              <div className="flex size-full flex-col items-center justify-center gap-1 bg-muted text-muted-foreground">
                <IconPhoto size={22} aria-hidden />
                <span className="text-[10px]">Không tải được ảnh</span>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={asset.url}
                alt={asset.originalName}
                onError={() => onImageError(asset.url)}
                className="size-full object-cover"
              />
            )}
            {selectedId === asset.id && (
              <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm">
                <IconCircleCheck size={13} aria-hidden />
              </span>
            )}
            <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-2 py-1 text-[10px] text-white">
              {asset.originalName}
            </span>
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {assets.map((asset) => (
        <button
          key={asset.id}
          type="button"
          onClick={() => onSelectId(asset.id)}
          className={cn(
            "flex w-full cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
            selectedId === asset.id
              ? "border-primary bg-primary/5 ring-1 ring-primary/20"
              : "border-border hover:bg-muted/70"
          )}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <IconPlayerPlay size={16} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-foreground">
              {asset.originalName}
            </span>
            <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-muted-foreground">
              {asset.sizeLabel}
            </span>
          </span>
          {selectedId === asset.id && (
            <IconCircleCheck size={18} className="shrink-0 text-primary" aria-hidden />
          )}
        </button>
      ))}
    </div>
  )
}
