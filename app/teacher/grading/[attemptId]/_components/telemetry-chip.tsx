"use client"

import {
  IconAlertTriangle,
  IconClock,
  IconClipboardOff,
  IconKeyboard,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import type { WritingTelemetryDto } from "@/lib/api/types"
import { formatDurationHuman } from "@/lib/format"
import { cn } from "@/lib/utils"

export interface TelemetryChipProps {
  telemetry?: WritingTelemetryDto | null
  className?: string
}

export function TelemetryChip({ telemetry, className }: TelemetryChipProps) {
  if (!telemetry) return null

  const activeSeconds = Math.round((telemetry.activeWritingMs ?? 0) / 1000)
  const blockedPasteCount = telemetry.blockedPasteCount ?? 0
  const suspectedInsertCount = telemetry.suspectedInsertCount ?? 0
  const keystrokes = telemetry.keystrokes ?? 0

  return (
    <div
      data-testid="writing-telemetry-chip"
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-lg border border-border bg-bg-subtle/60 px-3 py-2 text-xs",
        className
      )}
    >
      <Badge variant="outline" className="gap-1 font-mono text-[11px] tabular-nums">
        <IconClock className="size-3.5 text-primary" aria-hidden />
        Viết thực: {formatDurationHuman(activeSeconds)}
      </Badge>

      {keystrokes > 0 && (
        <Badge variant="neutral" className="gap-1 font-mono text-[11px] tabular-nums">
          <IconKeyboard className="size-3.5" aria-hidden />
          {keystrokes} phím
        </Badge>
      )}

      {blockedPasteCount > 0 && (
        <Badge variant="warning" className="gap-1 font-mono text-[11px] tabular-nums">
          <IconClipboardOff className="size-3.5" aria-hidden />
          Chặn dán: {blockedPasteCount} lần
        </Badge>
      )}

      {suspectedInsertCount > 0 && (
        <Badge variant="destructive" className="gap-1 font-mono text-[11px] tabular-nums">
          <IconAlertTriangle className="size-3.5" aria-hidden />
          Nghi chèn đoạn dài: {suspectedInsertCount} lần
        </Badge>
      )}
    </div>
  )
}
