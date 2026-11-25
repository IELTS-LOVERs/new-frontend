"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  IconChevronLeft,
  IconChevronRight,
  IconCircleCheck,
} from "@tabler/icons-react"

export interface GradingHeaderProps {
  studentName: string
  hasTask1: boolean
  hasTask2: boolean
  queuePosition: number | null
  queueLength: number
  prevAttemptId: string | null
  nextAttemptId: string | null
  isPending: boolean
  hasAnyScore: boolean
  onRequestSave: () => void
}

export function GradingHeader({
  studentName,
  hasTask1,
  hasTask2,
  queuePosition,
  queueLength,
  prevAttemptId,
  nextAttemptId,
  isPending,
  hasAnyScore,
  onRequestSave,
}: GradingHeaderProps) {
  const taskAvailabilityText =
    hasTask1 && hasTask2
      ? " · Đề gồm Task 1 & Task 2"
      : hasTask1
        ? " · Chỉ có Task 1"
        : hasTask2
          ? " · Chỉ có Task 2"
          : ""

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" asChild className="gap-2 text-xs">
          <Link href="/teacher/submissions">
            <IconChevronLeft size={16} />
            <span>Danh sách bài nộp</span>
          </Link>
        </Button>
        <div className="h-4 w-px bg-border" />
        <div>
          <h1 className="font-heading text-lg font-bold text-foreground">
            Writing Review Studio
          </h1>
          <p className="text-xs text-muted-foreground">
            Học sinh: <span className="font-semibold text-foreground">{studentName}</span>
            {taskAvailabilityText}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {queuePosition !== null ? (
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon-sm"
              asChild={!!prevAttemptId}
              disabled={!prevAttemptId}
              title={prevAttemptId ? "Bài trước ([)" : "Không có bài trước"}
            >
              {prevAttemptId ? (
                <Link href={`/teacher/grading/${prevAttemptId}`}>
                  <IconChevronLeft size={14} />
                </Link>
              ) : (
                <IconChevronLeft size={14} />
              )}
            </Button>
            <Badge variant="outline" className="font-mono text-xs">
              Bài {queuePosition}/{queueLength}
            </Badge>
            <Button
              variant="outline"
              size="icon-sm"
              asChild={!!nextAttemptId}
              disabled={!nextAttemptId}
              title={nextAttemptId ? "Bài tiếp (])" : "Không có bài tiếp"}
            >
              {nextAttemptId ? (
                <Link href={`/teacher/grading/${nextAttemptId}`}>
                  <IconChevronRight size={14} />
                </Link>
              ) : (
                <IconChevronRight size={14} />
              )}
            </Button>
          </div>
        ) : (
          <Badge variant="outline" className="font-mono text-xs">
            Ngoài hàng đợi
          </Badge>
        )}
        <Button
          variant="default"
          size="sm"
          onClick={onRequestSave}
          disabled={isPending || !hasAnyScore}
          title={!hasAnyScore ? "Chọn band điểm cho ít nhất 1 task" : "Lưu & chấm bài tiếp (Ctrl+Enter)"}
          className="gap-1.5 font-semibold"
        >
          <IconCircleCheck size={16} />
          <span>{isPending ? "Đang lưu..." : "Lưu & Chấm bài tiếp"}</span>
        </Button>
      </div>
    </div>
  )
}
