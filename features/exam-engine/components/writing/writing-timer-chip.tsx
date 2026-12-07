"use client"

import { IconClock } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { formatDuration } from "@/lib/format"
import { cn } from "@/lib/utils"

export interface WritingTimerChipProps {
  activeWritingSeconds: number
  timeLimitMinutes?: number
  remainingLimitSeconds?: number | null
  className?: string
}

export function WritingTimerChip({
  activeWritingSeconds,
  timeLimitMinutes,
  remainingLimitSeconds,
  className,
}: WritingTimerChipProps) {
  const limitExpired =
    typeof timeLimitMinutes === "number" &&
    typeof remainingLimitSeconds === "number" &&
    remainingLimitSeconds <= 0

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <Badge
        variant="neutral"
        className="gap-1.5 px-2 py-0.5 text-[11px] font-medium"
        title="Thời gian viết thực tế (chỉ đếm khi tab đang mở và có thao tác gõ phím)"
      >
        <IconClock className="size-3.5 text-primary" aria-hidden />
        <span>Thời gian viết thực:</span>
        <span className="font-mono font-bold tabular-nums text-foreground">
          {formatDuration(activeWritingSeconds)}
        </span>
      </Badge>

      {typeof timeLimitMinutes === "number" &&
        typeof remainingLimitSeconds === "number" && (
          <Badge
            variant={limitExpired ? "warning" : "info"}
            className="gap-1 px-2 py-0.5 text-[11px] font-medium"
          >
            <span>Khuyến nghị:</span>
            <span className="font-mono font-bold tabular-nums">
              {formatDuration(Math.max(0, remainingLimitSeconds))}
            </span>
          </Badge>
        )}
    </div>
  )
}
