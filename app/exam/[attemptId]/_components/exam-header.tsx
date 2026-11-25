"use client"

import {
  IconAlertTriangle,
  IconCircleCheck,
  IconClockHour4,
  IconTypography,
} from "@tabler/icons-react"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { formatDuration } from "@/lib/format"
import type { CandidateSection } from "@/lib/api/types"
import type { SaveStatus } from "@/stores/exam-session.store"

export interface ExamHeaderProps {
  title: string
  sections: CandidateSection[]
  activeSectionIndex: number
  onSelectSection: (index: number) => void
  saveStatus: SaveStatus
  secondsLeft: number
  theme: "white" | "cream"
  onSelectTheme: (theme: "white" | "cream") => void
  fontScale: number
  onDecreaseFont: () => void
  onResetFont: () => void
  onIncreaseFont: () => void
  onOpenDisplaySettings: () => void
  onOpenSubmit: () => void
}

export function ExamHeader({
  title,
  sections,
  activeSectionIndex,
  onSelectSection,
  saveStatus,
  secondsLeft,
  theme,
  onSelectTheme,
  fontScale,
  onDecreaseFont,
  onResetFont,
  onIncreaseFont,
  onOpenDisplaySettings,
  onOpenSubmit,
}: ExamHeaderProps) {
  return (
    <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-3 select-none sm:gap-4 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-6">
        <BrandLogo href="/student" compact />
        <div className="hidden h-4 w-px bg-border sm:block" />
        <span
          className="min-w-0 truncate font-heading text-xs font-semibold text-foreground sm:max-w-[260px] sm:text-sm"
          title={title}
        >
          {title}
        </span>
      </div>

      <div className="hidden items-center gap-1 rounded-xl bg-muted/50 p-1 lg:flex">
        {sections.map((sec, idx) => (
          <button
            key={sec.id || `${sec.skill}-${sec.part}-${idx}`}
            onClick={() => onSelectSection(idx)}
            className={cn(
              "rounded-lg px-3 py-1 text-xs font-medium capitalize transition-colors",
              idx === activeSectionIndex
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {sec.skill}
          </button>
        ))}
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
        {/* Autosave status */}
        <div className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex">
          {saveStatus === "saving" ? (
            <span className="animate-pulse">Đang lưu...</span>
          ) : saveStatus === "saved" ? (
            <span className="flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
              <IconCircleCheck size={14} />
              Đã lưu
            </span>
          ) : saveStatus === "offline" ? (
            <span className="flex items-center gap-1 font-medium text-amber-600">
              <IconAlertTriangle size={14} />
              Chưa đồng bộ
            </span>
          ) : saveStatus === "error" ? (
            <span className="flex items-center gap-1 font-medium text-destructive">
              <IconAlertTriangle size={14} />
              Lỗi lưu
            </span>
          ) : (
            <span>—</span>
          )}
        </div>

        {/* Timer */}
        <div className="flex items-center gap-1 rounded-xl border border-border bg-muted/40 px-2 py-1 font-mono text-xs font-semibold sm:gap-1.5 sm:px-3 sm:text-sm">
          <IconClockHour4 size={15} className="text-primary" />
          <span
            className={cn(
              secondsLeft <= 60
                ? "animate-pulse font-bold text-destructive"
                : secondsLeft <= 300
                  ? "text-destructive"
                  : secondsLeft <= 600
                    ? "text-amber-600"
                    : "text-foreground"
            )}
          >
            {formatDuration(secondsLeft)}
          </span>
        </div>

        {/* Theme */}
        <div className="hidden items-center rounded-xl border border-border p-0.5 text-xs sm:flex">
          <button
            onClick={() => onSelectTheme("white")}
            className={cn(
              "rounded-lg px-2 py-0.5 text-[11px] font-medium transition-colors",
              theme === "white"
                ? "bg-muted font-semibold text-foreground"
                : "text-muted-foreground"
            )}
          >
            Trắng
          </button>
          <button
            onClick={() => onSelectTheme("cream")}
            className={cn(
              "rounded-lg px-2 py-0.5 text-[11px] font-medium transition-colors",
              theme === "cream"
                ? "bg-accent font-semibold text-foreground shadow-2xs"
                : "text-muted-foreground"
            )}
          >
            Ngà
          </button>
        </div>

        {/* Điều chỉnh cỡ chữ to/nhỏ */}
        <div className="hidden items-center rounded-xl border border-border bg-muted/20 p-0.5 text-xs sm:flex">
          <button
            type="button"
            onClick={onDecreaseFont}
            disabled={fontScale <= 0.85}
            className="flex size-6 items-center justify-center rounded-lg text-xs font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
            title="Giảm cỡ chữ"
            aria-label="Giảm cỡ chữ"
          >
            -
          </button>
          <button
            type="button"
            onClick={onResetFont}
            className="px-1.5 font-mono text-[11px] font-semibold text-foreground hover:underline"
            title="Đặt lại cỡ chữ mặc định (100%)"
          >
            {Math.round(fontScale * 100)}%
          </button>
          <button
            type="button"
            onClick={onIncreaseFont}
            disabled={fontScale >= 1.4}
            className="flex size-6 items-center justify-center rounded-lg text-xs font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
            title="Tăng cỡ chữ"
            aria-label="Tăng cỡ chữ"
          >
            +
          </button>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={onOpenDisplaySettings}
          className="size-10 sm:hidden"
          title="Cỡ chữ và giao diện"
          aria-label="Cỡ chữ và giao diện"
        >
          <IconTypography size={16} />
        </Button>

        <Button
          size="sm"
          onClick={onOpenSubmit}
          className="h-10 px-2.5 text-xs font-medium sm:h-8 sm:px-3"
          aria-label="Nộp bài"
        >
          <span className="sm:hidden">Nộp</span>
          <span className="hidden sm:inline">Nộp bài</span>
        </Button>
      </div>
    </header>
  )
}
