"use client"

import Link from "next/link"
import { IconAlertTriangle, IconCopy, IconMaximize } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { AntiCheatEvent } from "@/lib/api/types"

export interface AntiCheatBannerProps {
  attemptId: string
  events: AntiCheatEvent[]
  suspicious?: boolean
}

export function AntiCheatBanner({ attemptId, events, suspicious = false }: AntiCheatBannerProps) {
  const pastes = events.filter((e) => e.type === "PASTE").length
  const tabSwitches = events.filter((e) => e.type === "TAB_SWITCH" || e.type === "WINDOW_BLUR").length
  const fullscreenExits = events.filter((e) => e.type === "FULLSCREEN_EXIT").length

  if (pastes === 0 && tabSwitches === 0 && fullscreenExits === 0 && !suspicious) {
    return null
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <IconAlertTriangle className="size-4 shrink-0 text-[var(--warning)]" aria-hidden />
        <span className="text-xs font-medium text-foreground">
          Bài làm có dấu hiệu cần kiểm tra:
        </span>
        {pastes > 0 && (
          <Badge variant="destructive" className="gap-1 font-mono text-[10px] font-normal tabular-nums">
            <IconCopy className="size-3" aria-hidden />
            {pastes} lần dán văn bản
          </Badge>
        )}
        {tabSwitches > 0 && (
          <Badge variant="outline" className="font-mono text-[10px] font-normal tabular-nums">
            {tabSwitches} lần rời tab
          </Badge>
        )}
        {fullscreenExits > 0 && (
          <Badge variant="outline" className="gap-1 font-mono text-[10px] font-normal tabular-nums">
            <IconMaximize className="size-3" aria-hidden />
            {fullscreenExits} lần thoát toàn màn hình
          </Badge>
        )}
      </div>
      <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-primary" asChild>
        <Link href={`/teacher/submissions/${attemptId}?tab=log`}>
          Xem nhật ký hành vi
        </Link>
      </Button>
    </div>
  )
}
