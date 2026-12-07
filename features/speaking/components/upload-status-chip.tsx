"use client"

import {
  IconAlertTriangle,
  IconCheck,
  IconCloudUpload,
  IconDeviceFloppy,
  IconRefresh,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export interface UploadStatusChipProps {
  pendingCount: number
  uploading: boolean
  failedCount: number
  lastError?: string | null
  onRetry?: () => void
  className?: string
}

export function UploadStatusChip({
  pendingCount,
  uploading,
  failedCount,
  lastError,
  onRetry,
  className,
}: UploadStatusChipProps) {
  if (failedCount > 0 && pendingCount > 0) {
    return (
      <div className={className}>
        <div className="inline-flex flex-wrap items-center gap-2">
          <Badge variant="destructive" className="gap-1.5" title={lastError ?? undefined}>
            <IconAlertTriangle className="size-3.5" aria-hidden />
            <span className="tabular-nums">
              Lưu tạm trên máy ({pendingCount} chờ tải)
            </span>
          </Badge>
          {onRetry && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onRetry}
              className="h-6 gap-1 px-2 text-[11px]"
            >
              <IconRefresh className="size-3" aria-hidden />
              Thử lại
            </Button>
          )}
        </div>
      </div>
    )
  }

  if (uploading || pendingCount > 0) {
    return (
      <Badge variant="warning" className={className}>
        {uploading ? (
          <IconCloudUpload className="size-3.5 animate-pulse" aria-hidden />
        ) : (
          <IconDeviceFloppy className="size-3.5" aria-hidden />
        )}
        <span className="tabular-nums">
          {uploading
            ? `Đang tải lên (${pendingCount})`
            : `Lưu tạm trên máy (${pendingCount})`}
        </span>
      </Badge>
    )
  }

  return (
    <Badge variant="success" className={className}>
      <IconCheck className="size-3.5" aria-hidden />
      <span>Đã lưu lên máy chủ</span>
    </Badge>
  )
}
