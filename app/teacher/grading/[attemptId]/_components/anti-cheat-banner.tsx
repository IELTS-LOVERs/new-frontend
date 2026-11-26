"use client"

import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { AntiCheatEvent } from "@/lib/api/types"
import {
  IconAlertTriangle,
  IconCopy,
  IconMaximize,
} from "@tabler/icons-react"

export interface AntiCheatBannerProps {
  attemptId: string
  events: AntiCheatEvent[]
}

export function AntiCheatBanner({ attemptId, events }: AntiCheatBannerProps) {
  const pastes = events.filter((e) => e.type === "PASTE").length
  const tabSwitches = events.filter((e) => e.type === "TAB_SWITCH" || e.type === "WINDOW_BLUR").length
  const fullscreenExits = events.filter((e) => e.type === "FULLSCREEN_EXIT").length

  if (pastes === 0 && tabSwitches === 0 && fullscreenExits === 0) {
    return null
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-bg)] px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <IconAlertTriangle size={15} className="text-[var(--warning)] shrink-0" />
        <span className="text-xs font-medium text-foreground">
          Bài làm có dấu hiệu cần kiểm tra:
        </span>
        {pastes > 0 && (
          <Badge variant="destructive" className="gap-1 text-[10px] font-normal">
            <IconCopy size={10} />
            {pastes} lần dán văn bản
          </Badge>
        )}
        {tabSwitches > 0 && (
          <Badge variant="outline" className="text-[10px] font-normal">
            {tabSwitches} lần rời tab
          </Badge>
        )}
        {fullscreenExits > 0 && (
          <Badge variant="outline" className="gap-1 text-[10px] font-normal">
            <IconMaximize size={10} />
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
