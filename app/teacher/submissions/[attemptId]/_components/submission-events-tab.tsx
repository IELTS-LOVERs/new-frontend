"use client"

import * as React from "react"
import {
  IconAlertTriangle,
  IconClock,
  IconCopy,
  IconFlag,
  IconMaximize,
  IconRefresh,
  IconShield,
  IconWifiOff,
  type TablerIcon,
} from "@tabler/icons-react"
import { QueryError } from "@/components/shared/query-states"
import { StatCard } from "@/components/shared/stat-card"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { AntiCheatEvent } from "@/lib/api/types"
import { formatDate, formatDurationHuman } from "@/lib/format"
import { cn } from "@/lib/utils"

const EVENT_META: Record<
  AntiCheatEvent["type"],
  { label: string; icon: TablerIcon; tone: "warning" | "danger" | "neutral" }
> = {
  TAB_SWITCH: { label: "Rời tab / chuyển cửa sổ", icon: IconAlertTriangle, tone: "warning" },
  WINDOW_BLUR: { label: "Mất focus cửa sổ", icon: IconAlertTriangle, tone: "warning" },
  FULLSCREEN_EXIT: { label: "Thoát toàn màn hình", icon: IconMaximize, tone: "danger" },
  RELOAD: { label: "Tải lại trang", icon: IconRefresh, tone: "warning" },
  COPY: { label: "Sao chép nội dung", icon: IconCopy, tone: "danger" },
  PASTE: { label: "Dán văn bản", icon: IconCopy, tone: "danger" },
  CUT: { label: "Cắt văn bản", icon: IconCopy, tone: "danger" },
  CONTEXT_MENU: { label: "Mở menu chuột phải", icon: IconFlag, tone: "warning" },
  INTERRUPTION: { label: "Gián đoạn kết nối", icon: IconWifiOff, tone: "neutral" },
}

export interface SubmissionEventsTabProps {
  events: AntiCheatEvent[]
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  totalEvents: number
  tabSwitches: number
  pastes: number
  fullscreenExits: number
  durationSeconds: number | null
  isTooFast: boolean
}

export function SubmissionEventsTab({
  events,
  isLoading,
  isError,
  error,
  onRetry,
  totalEvents,
  tabSwitches,
  pastes,
  fullscreenExits,
  durationSeconds,
  isTooFast,
}: SubmissionEventsTabProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    )
  }

  if (isError) {
    return <QueryError error={error} onRetry={onRetry} />
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
        <StatCard label="Tổng sự kiện" value={totalEvents} icon={IconShield} accent />
        <StatCard
          label="Thời gian hoàn thành"
          value={formatDurationHuman(durationSeconds)}
          icon={IconClock}
          className={cn(
            isTooFast &&
              "border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning)]"
          )}
          hint={isTooFast ? "Bất thường (< 5 phút)" : "Thời gian làm bài"}
        />
        <StatCard label="Rời tab" value={tabSwitches} icon={IconAlertTriangle} hint="Lần chuyển cửa sổ" />
        <StatCard label="Dán văn bản" value={pastes} icon={IconCopy} hint="Lần dán" />
        <StatCard label="Thoát toàn màn hình" value={fullscreenExits} icon={IconMaximize} hint="Lần thoát" />
      </div>

      <Card padding="default">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="font-heading text-sm font-bold">
            Dòng thời gian sự kiện
          </CardTitle>
          <CardDescription className="text-xs">
            Ghi nhận tự động trong quá trình làm bài. Ngôn ngữ trung tính — cần kiểm tra, không kết luận gian lận.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-1">
          {events.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Không ghi nhận sự kiện bất thường nào.
            </p>
          ) : (
            <ol className="relative flex flex-col gap-5 border-l border-border pl-6">
              {events.map((ev, idx) => {
                const meta = EVENT_META[ev.type]
                return (
                  <li key={ev.id ?? `${ev.type}-${idx}`} className="relative">
                    <span
                      className={cn(
                        "absolute -left-[31px] flex size-6 items-center justify-center rounded-md ring-4 ring-background",
                        meta.tone === "danger"
                          ? "bg-destructive/10 text-destructive"
                          : meta.tone === "warning"
                            ? "bg-[var(--warning-bg)] text-[var(--warning)]"
                            : "bg-muted text-muted-foreground"
                      )}
                    >
                      <meta.icon className="size-3.5" aria-hidden />
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{meta.label}</p>
                      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        {formatDate(ev.timestamp)}
                      </span>
                    </div>
                    {typeof ev.metadata?.durationMs === "number" && (
                      <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                        Rời {Math.round(ev.metadata.durationMs / 1000)} giây
                      </p>
                    )}
                    {typeof ev.metadata?.target === "string" && (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Tại: {ev.metadata.target.replace(/_/g, " ")}
                      </p>
                    )}
                  </li>
                )
              })}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
