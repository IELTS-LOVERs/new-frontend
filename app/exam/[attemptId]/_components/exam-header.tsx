"use client"

import * as React from "react"
import {
  IconAlertTriangle,
  IconChevronDown,
  IconCircleCheck,
  IconClockHour4,
  IconNote,
} from "@tabler/icons-react"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { SKILL_LABEL, formatDuration } from "@/lib/format"
import type { CandidateSection } from "@/lib/api/types"
import {
  getExamThemeClass,
  type ExamProseSize,
  type ExamTheme,
  type SaveStatus,
} from "@/stores/exam-session.store"

export function formatExamSectionLabel(
  sec: CandidateSection,
  idx: number
): string {
  const skillLabel = SKILL_LABEL[sec.skill] ?? sec.skill
  if (sec.skill === "listening") {
    return `${skillLabel} · Phần ${sec.part || idx + 1}`
  }
  if (sec.skill === "reading") {
    return `${skillLabel} · Bài đọc ${sec.part || idx + 1}`
  }
  if (sec.skill === "writing") {
    const groups = sec.questionGroups ?? []
    const hasTask1 = groups.some((g) => g.groupType === "writing_task_1")
    const hasTask2 = groups.some((g) => g.groupType === "writing_task_2")
    if (hasTask1 && hasTask2) return `${skillLabel} · Task 1–2`
    if (hasTask2) return `${skillLabel} · Task 2`
    if (hasTask1) return `${skillLabel} · Task 1`
    return `${skillLabel} · Task ${sec.part || idx + 1}`
  }
  return `${skillLabel} ${sec.part || idx + 1}`
}

export interface ExamHeaderProps {
  title: string
  sections: CandidateSection[]
  activeSectionIndex: number
  onSelectSection: (index: number) => void
  saveStatus: SaveStatus
  secondsLeft: number
  theme: ExamTheme
  onSelectTheme: (theme: ExamTheme) => void
  proseSize: ExamProseSize
  onSelectProseSize: (size: ExamProseSize) => void
  showNotesButton?: boolean
  notesCount?: number
  onOpenNotes?: () => void
  onDisplayOpenChange?: (open: boolean) => void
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
  proseSize,
  onSelectProseSize,
  showNotesButton = false,
  notesCount = 0,
  onOpenNotes,
  onDisplayOpenChange,
  onOpenSubmit,
}: ExamHeaderProps) {
  const [displayOpen, setDisplayOpen] = React.useState(false)
  const themeClass = getExamThemeClass(theme)

  const handleDisplayOpenChange = (next: boolean) => {
    setDisplayOpen(next)
    onDisplayOpenChange?.(next)
  }

  return (
    <header className="z-30 flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-surface px-3 select-none sm:gap-4 sm:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">
        <BrandLogo href="/student" compact />
        <div className="hidden h-4 w-px bg-border sm:block" />
        <h1
          className="min-w-0 truncate font-heading text-xs font-semibold text-foreground sm:max-w-[240px] sm:text-sm"
          title={title}
        >
          {title}
        </h1>
      </div>

      <div className="hidden items-center gap-1 rounded-md border border-border bg-subtle p-0.5 lg:flex">
        {sections.map((sec, idx) => (
          <button
            key={sec.id || `${sec.skill}-${sec.part}-${idx}`}
            type="button"
            onClick={() => onSelectSection(idx)}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              idx === activeSectionIndex
                ? "bg-surface text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {formatExamSectionLabel(sec, idx)}
          </button>
        ))}
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        {/* Autosave status */}
        <div className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex">
          {saveStatus === "saving" ? (
            <span>Đang lưu...</span>
          ) : saveStatus === "saved" ? (
            <span className="flex items-center gap-1 font-medium text-[var(--success)]">
              <IconCircleCheck size={14} />
              Đã lưu
            </span>
          ) : saveStatus === "offline" ? (
            <span className="flex items-center gap-1 font-medium text-[var(--warning)]">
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
        <div className="flex min-h-11 items-center gap-1 rounded-md border border-border bg-subtle px-2 py-1 font-mono text-xs font-semibold tabular-nums md:min-h-8 sm:gap-1.5 sm:px-2.5 sm:text-sm">
          <IconClockHour4 size={15} className="text-primary" />
          <span
            className={cn(
              "tabular-nums",
              secondsLeft <= 60
                ? "font-bold text-destructive"
                : secondsLeft <= 300
                  ? "text-destructive"
                  : secondsLeft <= 600
                    ? "text-[var(--warning)]"
                    : "text-foreground"
            )}
          >
            {formatDuration(secondsLeft)}
          </span>
        </div>

        {showNotesButton && onOpenNotes && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenNotes}
            aria-label={`Ghi chú (${notesCount})`}
            className={cn(
              "min-h-11 gap-1.5 rounded-md px-2.5 text-xs tabular-nums md:min-h-8 md:h-8",
              notesCount > 0 &&
                "border-[var(--pending-border)] bg-[var(--pending-bg)] text-[var(--pending)] hover:bg-[var(--exam-mark-bg)]/40"
            )}
          >
            <IconNote size={14} />
            <span className="hidden sm:inline">Ghi chú</span>
            <span className="font-mono text-[11px] font-semibold tabular-nums">
              ({notesCount})
            </span>
          </Button>
        )}

        {/* Single Display Popover: Aa Hiển thị ▾ */}
        <Popover open={displayOpen} onOpenChange={handleDisplayOpenChange}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Hiển thị bài thi"
              className="min-h-11 gap-1 rounded-md px-2.5 text-xs font-medium md:min-h-8 md:h-8"
            >
              <span className="font-serif font-semibold">Aa</span>
              <span className="hidden sm:inline">Hiển thị</span>
              <IconChevronDown size={13} className="text-muted-foreground" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className={cn("w-72 space-y-3 p-3.5", themeClass)}
          >
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-foreground">Nền đọc</p>
              <ToggleGroup
                type="single"
                variant="outline"
                spacing={0}
                value={theme}
                onValueChange={(val) => {
                  if (val === "white" || val === "cream" || val === "dark") {
                    onSelectTheme(val)
                  }
                }}
                aria-label="Nền đọc"
                className="w-full"
              >
                <ToggleGroupItem
                  value="white"
                  className="min-h-9 flex-1 px-2 text-xs"
                >
                  Trắng
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="cream"
                  className="min-h-9 flex-1 px-2 text-xs"
                >
                  Giấy dịu mắt
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="dark"
                  className="min-h-9 flex-1 px-2 text-xs"
                >
                  Tối
                </ToggleGroupItem>
              </ToggleGroup>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-foreground">Cỡ chữ</p>
              <ToggleGroup
                type="single"
                variant="outline"
                spacing={0}
                value={proseSize}
                onValueChange={(val) => {
                  if (val === "s" || val === "m" || val === "l") {
                    onSelectProseSize(val)
                  }
                }}
                aria-label="Cỡ chữ"
                className="w-full"
              >
                <ToggleGroupItem value="s" className="min-h-9 flex-1 text-xs">
                  S
                </ToggleGroupItem>
                <ToggleGroupItem value="m" className="min-h-9 flex-1 text-xs">
                  M
                </ToggleGroupItem>
                <ToggleGroupItem value="l" className="min-h-9 flex-1 text-xs">
                  L
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
          </PopoverContent>
        </Popover>

        <Button
          size="sm"
          onClick={onOpenSubmit}
          className="min-h-11 rounded-md px-2.5 text-xs font-medium md:min-h-8 md:h-8 sm:px-3"
          aria-label="Nộp bài"
        >
          <span className="sm:hidden">Nộp</span>
          <span className="hidden sm:inline">Nộp bài</span>
        </Button>
      </div>
    </header>
  )
}
