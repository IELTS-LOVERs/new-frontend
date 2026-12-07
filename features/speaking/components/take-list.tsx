"use client"

import * as React from "react"
import { IconCheck, IconClock, IconTrash } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { SpeakingRecording } from "@/lib/api/types"
import { formatDuration } from "@/lib/format"
import { cn } from "@/lib/utils"

export interface LocalPendingTake {
  localId: string
  questionId: string
  take: number
  durationMs: number
  localUrl: string
  status: "uploading" | "failed"
}

export interface TakeListProps {
  recordings: SpeakingRecording[]
  localPending?: LocalPendingTake[]
  onSelectTake: (recordingId: string) => void
  onDiscardLocal?: (localId: string) => void
  selectingId?: string | null
  className?: string
}

export function TakeList({
  recordings,
  localPending = [],
  onSelectTake,
  onDiscardLocal,
  selectingId,
  className,
}: TakeListProps) {
  if (recordings.length === 0 && localPending.length === 0) {
    return (
      <div className={cn("rounded-lg border border-dashed border-border bg-bg-subtle/40 p-4 text-center text-xs text-muted-foreground", className)}>
        Chưa có bản thu âm nào cho câu hỏi này. Bấm nút ghi âm để thực hiện lượt thu đầu tiên.
      </div>
    )
  }

  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-foreground">
          Các lần thu âm ({recordings.length + localPending.length})
        </h3>
        <span className="text-[11px] text-muted-foreground">
          Chọn bản tốt nhất để nộp bài
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {localPending.map((item) => (
          <div
            key={item.localId}
            className="flex flex-col gap-2 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)]/35 p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-foreground">Lần {item.take}</span>
                <Badge variant="warning">
                  {item.status === "uploading" ? "Đang tải lên…" : "Lưu tạm trên máy"}
                </Badge>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {formatDuration(Math.round(item.durationMs / 1000))}
                </span>
              </div>
              {onDiscardLocal && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => onDiscardLocal(item.localId)}
                  aria-label={`Xóa bản tạm lần ${item.take}`}
                  className="h-7 px-2 text-destructive hover:text-destructive"
                >
                  <IconTrash className="size-3.5" aria-hidden />
                </Button>
              )}
            </div>
            <audio controls src={item.localUrl} className="h-8 w-full" />
          </div>
        ))}

        {recordings.map((rec) => (
          <div
            key={rec.id}
            className={cn(
              "flex flex-col gap-2 rounded-lg border p-3 transition-colors",
              rec.isSelected
                ? "border-primary/45 bg-primary-soft/35"
                : "border-border bg-surface"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-foreground">Lần {rec.take}</span>
                {rec.isSelected && (
                  <Badge variant="success" withDot>
                    <IconCheck className="size-3" aria-hidden />
                    Bản đang chọn
                  </Badge>
                )}
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground tabular-nums">
                  <IconClock className="size-3" aria-hidden />
                  {formatDuration(Math.round((rec.durationMs ?? 0) / 1000))}
                </span>
              </div>

              {!rec.isSelected && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={selectingId === rec.id}
                  onClick={() => onSelectTake(rec.id)}
                  className="h-7 text-xs font-medium"
                >
                  Dùng bản này
                </Button>
              )}
            </div>

            {rec.url ? (
              <audio controls src={rec.url} className="h-8 w-full" />
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Đang đồng bộ liên kết nghe lại…
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
