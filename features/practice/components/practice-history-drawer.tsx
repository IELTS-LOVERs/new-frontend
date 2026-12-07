"use client"

import * as React from "react"
import Link from "next/link"
import { IconArrowRight, IconHistory, IconRefresh } from "@tabler/icons-react"
import { EmptyState } from "@/components/shared/empty-state"
import { StatusBadge } from "@/components/shared/status-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { PracticeSkill } from "@/features/practice/lib/practice-skill"
import { useMyAttemptsQuery } from "@/hooks/use-attempts"
import { formatApiError } from "@/lib/api/error-messages"
import {
  SKILL_LABEL,
  formatDateShort,
  formatDurationHuman,
} from "@/lib/format"
import { formatStudentAttemptScore } from "@/lib/score-format"

export interface PracticeHistoryDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeSkill: PracticeSkill
  mode?: "skill" | "exam"
  examId?: string
  examTitle?: string
}

export function PracticeHistoryDrawer({
  open,
  onOpenChange,
  activeSkill,
  mode = "skill",
  examId,
  examTitle,
}: PracticeHistoryDrawerProps) {
  const isExamMode = mode === "exam" && Boolean(examId)

  const attemptsQuery = useMyAttemptsQuery(
    isExamMode
      ? {
          examId,
          status: "submitted,expired",
          limit: 20,
        }
      : {
          examKind: "practice",
          skill: activeSkill,
          status: "submitted,expired",
          limit: 20,
        },
    open && (!isExamMode || Boolean(examId))
  )

  const items = attemptsQuery.data?.items ?? []
  const skillLabel = SKILL_LABEL[activeSkill]
  const drawerTitle = isExamMode
    ? `Lịch sử làm bài · ${examTitle ?? "Đề luyện tập"}`
    : `Lịch sử luyện tập · ${skillLabel}`
  const drawerDescription = isExamMode
    ? "Các lượt nộp bài gần nhất của bạn cho đề này."
    : `Các lượt làm bài tự luyện ${skillLabel} đã nộp gần nhất của bạn.`

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-xl">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="truncate pr-6">{drawerTitle}</SheetTitle>
          <SheetDescription>{drawerDescription}</SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {attemptsQuery.isLoading ? (
            <div className="flex flex-col gap-2.5">
              {[0, 1, 2, 3, 4].map((idx) => (
                <Skeleton key={idx} className="h-11 w-full rounded-md" />
              ))}
            </div>
          ) : attemptsQuery.isError ? (
            <Alert variant="destructive">
              <AlertTitle>Không tải được lịch sử luyện tập</AlertTitle>
              <AlertDescription className="flex flex-col gap-3">
                <span>
                  {formatApiError(
                    attemptsQuery.error,
                    "Vui lòng kiểm tra kết nối và thử lại."
                  )}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void attemptsQuery.refetch()}
                  className="w-fit"
                >
                  <IconRefresh data-icon="inline-start" aria-hidden />
                  Thử lại
                </Button>
              </AlertDescription>
            </Alert>
          ) : items.length === 0 ? (
            <EmptyState
              icon={IconHistory}
              title={
                isExamMode
                  ? "Chưa có lịch sử làm bài"
                  : `Chưa có lịch sử luyện ${skillLabel}`
              }
              description="Hoàn thành một bài tự luyện để xem điểm số và đối chiếu đáp án tại đây."
            />
          ) : isExamMode ? (
            <div className="overflow-hidden rounded-lg border border-border bg-surface">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14">Lần</TableHead>
                    <TableHead>Ngày nộp</TableHead>
                    <TableHead className="hidden sm:table-cell">Thời lượng</TableHead>
                    <TableHead className="text-right">Kết quả</TableHead>
                    <TableHead className="text-right">Xem</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((att, idx) => {
                    const summary = formatStudentAttemptScore(att)
                    const isHidden = att.showScore === false
                    return (
                      <TableRow key={att.id}>
                        <TableCell className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                          #{items.length - idx}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                          {formatDateShort(att.submittedAt)}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-xs text-muted-foreground tabular-nums">
                          {formatDurationHuman(att.durationSeconds)}
                        </TableCell>
                        <TableCell className="text-right text-xs font-semibold tracking-[-0.03em] text-foreground tabular-nums">
                          {isHidden ? (
                            <StatusBadge
                              status="warning"
                              label="Đã nộp · Chưa công bố điểm"
                            />
                          ) : (
                            <div className="flex flex-col items-end gap-0.5">
                              <span>{summary.overallText}</span>
                              {summary.isWritingPending && (
                                <StatusBadge
                                  status={summary.statusBadge.status}
                                  label={summary.statusBadge.label}
                                />
                              )}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" asChild>
                            <Link
                              href={`/student/results/${att.id}`}
                              onClick={() => onOpenChange(false)}
                            >
                              Xem lại
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border bg-surface">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tên bài luyện</TableHead>
                    <TableHead className="text-right">Kết quả</TableHead>
                    <TableHead className="hidden sm:table-cell">Trạng thái</TableHead>
                    <TableHead className="hidden sm:table-cell text-right">
                      Ngày nộp
                    </TableHead>
                    <TableHead className="text-right">Xem</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((att) => {
                    const summary = formatStudentAttemptScore(att)
                    return (
                      <TableRow key={att.id}>
                        <TableCell className="max-w-[180px] truncate font-medium text-foreground">
                          <Link
                            href={`/student/results/${att.id}`}
                            onClick={() => onOpenChange(false)}
                            className="hover:text-primary transition-colors"
                            title={att.exam?.title ?? "Bài luyện tập"}
                          >
                            {att.exam?.title ?? "Bài luyện tập"}
                          </Link>
                        </TableCell>
                        <TableCell className="text-right text-xs font-semibold tracking-[-0.03em] text-foreground tabular-nums">
                          {summary.overallText}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <StatusBadge
                            status={summary.statusBadge.status}
                            label={summary.statusBadge.label}
                          />
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-right text-xs text-muted-foreground tabular-nums">
                          {formatDateShort(att.submittedAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" asChild>
                            <Link
                              href={`/student/results/${att.id}`}
                              onClick={() => onOpenChange(false)}
                            >
                              Chi tiết
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        <SheetFooter className="border-t border-border bg-bg-subtle/40 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs text-muted-foreground">
            Hiển thị tối đa 20 lượt nộp gần nhất
          </span>
          <Button variant="outline" size="sm" asChild>
            <Link
              href="/student/progress?tab=history"
              onClick={() => onOpenChange(false)}
            >
              Xem toàn bộ lịch sử
              <IconArrowRight data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
