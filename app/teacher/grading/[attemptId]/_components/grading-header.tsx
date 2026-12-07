"use client"

import Link from "next/link"
import {
  IconArrowRight,
  IconChevronLeft,
  IconChevronRight,
  IconFileText,
  IconLayoutSidebar,
  IconShield,
} from "@tabler/icons-react"
import { SuspiciousBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { formatDate } from "@/lib/format"

export interface GradingHeaderProps {
  attemptId: string
  studentName: string
  examTitle?: string
  submittedAt?: string | null
  waitingHours?: number
  slaTier?: "overdue_48h" | "warning_24h" | "normal"
  suspicious?: boolean
  hasTask1: boolean
  hasTask2: boolean
  eventsCount: number
  queuePosition: number | null
  queueLength: number
  remainingCount: number
  prevAttemptId: string | null
  nextAttemptId: string | null
  railOpen: boolean
  onToggleRail: () => void
  quickSave: boolean
  onQuickSaveChange: (next: boolean) => void
  isPending: boolean
  readOnly?: boolean
  hasAnyScore: boolean
  onRequestSaveStay: () => void
  onRequestSaveNext: () => void
}

export function GradingHeader({
  attemptId,
  studentName,
  examTitle,
  submittedAt,
  waitingHours,
  slaTier,
  suspicious = false,
  hasTask1,
  hasTask2,
  eventsCount,
  queuePosition,
  queueLength,
  remainingCount,
  prevAttemptId,
  nextAttemptId,
  railOpen,
  onToggleRail,
  quickSave,
  onQuickSaveChange,
  isPending,
  readOnly = false,
  hasAnyScore,
  onRequestSaveStay,
  onRequestSaveNext,
}: GradingHeaderProps) {
  const taskAvailabilityText =
    hasTask1 && hasTask2
      ? "Task 1 & Task 2"
      : hasTask1
        ? "Chỉ có Task 1"
        : hasTask2
          ? "Chỉ có Task 2"
          : ""

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-3 py-2.5 sm:px-4">
      <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
        <Button
          type="button"
          variant={railOpen ? "secondary" : "outline"}
          size="sm"
          onClick={onToggleRail}
          aria-expanded={railOpen}
          aria-label="Bật/tắt hàng đợi chấm bài"
          className="text-xs"
        >
          <IconLayoutSidebar data-icon="inline-start" aria-hidden />
          <span>Hàng đợi</span>
          <Badge variant="outline" className="ml-1 font-sans text-[10px] tabular-nums">
            {remainingCount}
          </Badge>
        </Button>

        <Button variant="ghost" size="sm" asChild className="text-xs">
          <Link href="/teacher/submissions">
            <IconChevronLeft data-icon="inline-start" aria-hidden />
            <span>Quay lại danh sách</span>
          </Link>
        </Button>

        <div className="hidden h-4 w-px bg-border sm:block" />

        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-sm font-semibold text-foreground sm:text-base">
              Chấm bài Writing
            </h1>
            {examTitle && (
              <span className="truncate text-xs font-medium text-muted-foreground">
                · {examTitle}
              </span>
            )}
            {waitingHours != null && slaTier && slaTier !== "normal" && <Badge variant={slaTier === "overdue_48h" ? "destructive" : "warning"} className="tabular-nums">Chờ {waitingHours} giờ</Badge>}
            {suspicious && <SuspiciousBadge label="Cần kiểm tra" />}
          </div>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <span>
              Học sinh: <span className="font-semibold text-foreground">{studentName}</span>
            </span>
            {taskAvailabilityText && <span>· {taskAvailabilityText}</span>}
            {submittedAt && (
              <span className="font-sans tabular-nums">· Nộp {formatDate(submittedAt)}</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" asChild className="text-xs">
          <Link href={`/teacher/submissions/${attemptId}`}>
            <IconFileText data-icon="inline-start" aria-hidden />
            <span>Chi tiết bài nộp</span>
          </Link>
        </Button>

        {eventsCount > 0 && (
          <Button variant="outline" size="sm" asChild className="text-xs text-destructive">
            <Link href={`/teacher/submissions/${attemptId}?tab=log`}>
              <IconShield data-icon="inline-start" aria-hidden />
              <span className="tabular-nums">Nhật ký hành vi ({eventsCount})</span>
            </Link>
          </Button>
        )}

        <div className="flex h-8 items-center gap-2 rounded-md border border-border bg-muted/40 px-2.5">
          <Checkbox
            id="quick-save-toggle"
            checked={quickSave}
            onCheckedChange={(checked) => onQuickSaveChange(checked === true)}
          />
          <Label
            htmlFor="quick-save-toggle"
            className="cursor-pointer text-xs font-medium text-foreground select-none"
          >
            Lưu nhanh không hỏi lại
          </Label>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            asChild={!!prevAttemptId}
            disabled={!prevAttemptId}
            aria-label="Bài trước"
            title={prevAttemptId ? "Bài trước ([)" : "Không có bài trước"}
          >
            {prevAttemptId ? (
              <Link href={`/teacher/grading/${prevAttemptId}`}>
                <IconChevronLeft aria-hidden />
              </Link>
            ) : (
              <IconChevronLeft aria-hidden />
            )}
          </Button>
          <Badge variant="outline" className="font-sans text-xs tabular-nums">
            {queuePosition !== null ? `Bài ${queuePosition}/${queueLength}` : `Còn ${remainingCount}`}
          </Badge>
          <Button
            variant="outline"
            size="icon-sm"
            asChild={!!nextAttemptId}
            disabled={!nextAttemptId}
            aria-label="Bài tiếp"
            title={nextAttemptId ? "Bài tiếp (])" : "Không có bài tiếp"}
          >
            {nextAttemptId ? (
              <Link href={`/teacher/grading/${nextAttemptId}`}>
                <IconChevronRight aria-hidden />
              </Link>
            ) : (
              <IconChevronRight aria-hidden />
            )}
          </Button>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onRequestSaveStay}
          disabled={readOnly || isPending || !hasAnyScore}
          title={
            readOnly
              ? "Bài làm đang được chấm bởi giáo viên khác"
              : !hasAnyScore
                ? "Chọn band điểm cho ít nhất 1 task"
                : "Lưu điểm và ở lại trang này"
          }
          className="text-xs font-medium"
        >
          <span>Lưu &amp; ở lại</span>
        </Button>

        <Button
          variant="default"
          size="sm"
          onClick={onRequestSaveNext}
          disabled={readOnly || isPending || !hasAnyScore}
          title={
            readOnly
              ? "Bài làm đang được chấm bởi giáo viên khác"
              : !hasAnyScore
                ? "Chọn band điểm cho ít nhất 1 task"
                : "Lưu & Chuyển bài kế (Ctrl+Enter)"
          }
          className="text-xs font-semibold"
        >
          <span>{isPending ? "Đang lưu..." : "Lưu & Chuyển bài kế"}</span>
          <IconArrowRight data-icon="inline-end" aria-hidden />
        </Button>
      </div>
    </header>
  )
}
