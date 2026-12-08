"use client"

import {
  IconAlertTriangle,
  IconMusic,
  IconPhoto,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { TableCell, TableRow } from "@/components/ui/table"
import { formatSize } from "@/lib/media-file"
import type { UploadingItem } from "../media-library-helpers"

export interface MediaUploadingRowProps {
  item: UploadingItem
  onRetry: (item: UploadingItem) => void
  onDiscard: (item: UploadingItem) => void
}

export function MediaUploadingRow({
  item: u,
  onRetry,
  onDiscard,
}: MediaUploadingRowProps) {
  const isAudio = u.file.type.startsWith("audio")

  return (
    <TableRow className="bg-muted/10">
      <TableCell className="py-2.5 text-center">
        <span
          className="mx-auto flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
          title="Đang tải lên…"
        >
          {isAudio ? <IconMusic size={15} /> : <IconPhoto size={15} />}
        </span>
      </TableCell>
      <TableCell className="py-2.5">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <p className="max-w-sm truncate font-heading text-xs font-semibold text-foreground">
              {u.file.name}
            </p>
            <Badge
              variant="outline"
              className="h-4 gap-1 border-[var(--warning)]/30 bg-[var(--warning-bg)] px-1.5 text-[10px] font-normal text-[var(--warning)]"
            >
              <IconAlertTriangle size={10} />
              {u.status === "error" ? "Lỗi" : "Chưa hoàn tất"}
            </Badge>
          </div>
          {u.status === "error" ? (
            <p className="text-[11px] text-destructive">{u.errorMessage}</p>
          ) : (
            <div className="max-w-40">
              <Progress value={u.progress} className="h-1" />
            </div>
          )}
        </div>
      </TableCell>
      <TableCell className="py-2.5">
        <span className="font-mono text-xs tabular-nums text-foreground">
          {formatSize(u.file.size)}
        </span>
      </TableCell>
      <TableCell className="py-2.5">
        <span className="font-mono text-xs text-muted-foreground">—</span>
      </TableCell>
      <TableCell className="py-2.5 text-right">
        <div className="flex items-center justify-end gap-1">
          {u.status === "error" && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Thử tải lên lại"
              className="size-7 text-muted-foreground hover:text-foreground"
              onClick={() => onRetry(u)}
              title="Thử lại"
            >
              <IconRefresh size={13} aria-hidden />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Hủy tải lên"
            className="size-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            onClick={() => onDiscard(u)}
            title="Huỷ tải lên"
          >
            <IconTrash size={13} aria-hidden />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  )
}
