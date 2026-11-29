"use client"

import {
  IconAlertTriangle,
  IconCalendar,
  IconChecklist,
  IconChevronLeft,
  IconChevronRight,
  IconCircleCheck,
  IconUsers,
} from "@tabler/icons-react"
import { StatCard } from "@/components/shared/stat-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { WeeklyReportResponse } from "@/lib/api/types"
import { formatDayMonth } from "@/lib/format"

export interface WeeklyReportControlsProps {
  weekStart: string
  weekEnd: string
  currentMonday: string
  timezone?: string
  isLoading: boolean
  totals?: WeeklyReportResponse["totals"]
  onPrevWeek: () => void
  onNextWeek: () => void
  onCurrentWeek: () => void
}

export function WeeklyReportControls({
  weekStart,
  weekEnd,
  currentMonday,
  timezone,
  isLoading,
  totals,
  onPrevWeek,
  onNextWeek,
  onCurrentWeek,
}: WeeklyReportControlsProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* Week Selector Control Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <IconCalendar size={16} className="text-primary" aria-hidden />
          <span className="text-xs font-semibold text-foreground tabular-nums">
            Tuần từ {formatDayMonth(weekStart)} đến {formatDayMonth(weekEnd)}
          </span>
          {timezone && (
            <Badge variant="outline" className="font-mono text-[10px] text-muted-foreground">
              {timezone}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto">
          <Button variant="outline" size="sm" onClick={onPrevWeek}>
            <IconChevronLeft data-icon="inline-start" aria-hidden />
            <span>Tuần trước</span>
          </Button>
          {weekStart !== currentMonday && (
            <Button variant="ghost" size="sm" onClick={onCurrentWeek}>
              Tuần này
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onNextWeek}>
            <span>Tuần sau</span>
            <IconChevronRight data-icon="inline-end" aria-hidden />
          </Button>
        </div>
      </div>

      {/* Privacy Notice */}
      <Alert className="border-[var(--warning-border)] bg-[var(--warning-bg)]">
        <IconAlertTriangle className="text-[var(--warning)]" aria-hidden />
        <AlertTitle className="text-xs font-semibold text-foreground">
          Lưu ý bảo mật và quyền riêng tư
        </AlertTitle>
        <AlertDescription className="text-xs text-muted-foreground">
          Báo cáo này là dữ liệu nội bộ dành riêng cho giáo viên quản trị lớp, chứa điểm số và hoạt động của tất cả học sinh trong lớp. Vui lòng không gửi trực tiếp nguyên tệp CSV này cho phụ huynh hoặc bên ngoài.
        </AlertDescription>
      </Alert>

      {/* Summary Totals */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      ) : totals ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <StatCard label="Sĩ số lớp" value={totals.students} icon={IconUsers} />
          <StatCard
            label="Bài tập đến hạn"
            value={totals.assignmentsDue}
            icon={IconChecklist}
          />
          <StatCard
            label="Bài tập đã nộp"
            value={totals.assignmentsCompleted}
            icon={IconCircleCheck}
          />
          <StatCard
            label="Tỷ lệ hoàn thành"
            value={
              totals.completionRate !== null
                ? `${Math.round(totals.completionRate * 100)}%`
                : "—"
            }
            icon={IconCircleCheck}
            accent
          />
        </div>
      ) : null}
    </div>
  )
}
