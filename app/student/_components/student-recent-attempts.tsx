"use client"

import * as React from "react"
import Link from "next/link"
import { IconChevronRight, IconSchool } from "@tabler/icons-react"
import { QueryError } from "@/components/shared/query-states"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ClassSummary, StudentDashboardStats } from "@/lib/api/types"
import { formatBand, formatDateShort, SKILL_LABEL } from "@/lib/format"
import { formatStudentAttemptScore } from "@/lib/score-format"

interface StudentRecentAttemptsProps {
  recentAttempts: StudentDashboardStats["recentAttempts"]
  isDashboardLoading: boolean
  isDashboardError: boolean
  dashboardError: unknown
  onRetryDashboard: () => void
  classes: ClassSummary[]
  isClassesLoading: boolean
  isClassesError: boolean
  classesError: unknown
  onRetryClasses: () => void
}

export function StudentRecentAttempts({
  recentAttempts,
  isDashboardLoading,
  isDashboardError,
  dashboardError,
  onRetryDashboard,
  classes,
  isClassesLoading,
  isClassesError,
  classesError,
  onRetryClasses,
}: StudentRecentAttemptsProps) {
  const submittedAttempts = React.useMemo(
    () => recentAttempts.filter((item) => item.status !== "in_progress").slice(0, 5),
    [recentAttempts]
  )

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Kết quả thi gần đây" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-semibold text-foreground">
              Kết quả thi gần đây
            </h2>
            <p className="text-xs text-muted-foreground">
              Lịch sử điểm số các bài thi đã nộp
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/student/progress?tab=history">
              <span>Toàn bộ lịch sử</span>
              <IconChevronRight data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
        </div>

        {isDashboardLoading ? (
          <Skeleton className="h-52 w-full rounded-lg" />
        ) : isDashboardError ? (
          <QueryError
            fallbackMessage="Không tải được kết quả thi gần đây."
            error={dashboardError}
            onRetry={onRetryDashboard}
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên bài thi</TableHead>
                  <TableHead className="hidden w-24 text-center md:table-cell">Listening</TableHead>
                  <TableHead className="hidden w-24 text-center md:table-cell">Reading</TableHead>
                  <TableHead className="hidden w-24 text-center md:table-cell">Writing</TableHead>
                  <TableHead className="whitespace-normal text-center">Kết quả</TableHead>
                  <TableHead className="hidden w-32 sm:table-cell">Ngày nộp</TableHead>
                  <TableHead className="w-28 text-right">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submittedAttempts.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="py-8 text-center text-xs text-muted-foreground"
                    >
                      Chưa có bài thi nào đã nộp.
                    </TableCell>
                  </TableRow>
                ) : (
                  submittedAttempts.map((item) => {
                    const { overallText, isRawAttempt, isWritingOnlyRaw, isWritingPending } = formatStudentAttemptScore(item)
                    const scoreVisible = item.showScore !== false
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="whitespace-normal font-medium text-foreground">
                          {item.examTitle ?? item.exam?.title ?? "Bài thi"}
                          {isRawAttempt && item.exam?.skills?.length ? (
                            <p className="text-xs text-muted-foreground">{item.exam.skills.map((skill) => SKILL_LABEL[skill as keyof typeof SKILL_LABEL] ?? skill).join(" · ")}</p>
                          ) : null}
                        </TableCell>
                        <TableCell className="hidden text-center text-xs font-medium tabular-nums md:table-cell">
                          {scoreVisible && !isRawAttempt ? formatBand(item.scores?.listeningBand) : "—"}
                        </TableCell>
                        <TableCell className="hidden text-center text-xs font-medium tabular-nums md:table-cell">
                          {scoreVisible && !isRawAttempt ? formatBand(item.scores?.readingBand) : "—"}
                        </TableCell>
                        <TableCell className="hidden text-center text-xs font-medium tabular-nums md:table-cell">
                          {scoreVisible && !isRawAttempt ? formatBand(item.scores?.writingBand) : "—"}
                        </TableCell>
                        <TableCell className="whitespace-normal text-center text-xs font-semibold tracking-[-0.03em] text-primary tabular-nums">
                          {!scoreVisible ? <Badge variant="warning" className="h-auto whitespace-normal">Chưa công bố điểm</Badge> : isWritingOnlyRaw && isWritingPending ? "Chờ chấm Writing" : overallText}
                        </TableCell>
                        <TableCell className="hidden text-xs text-muted-foreground tabular-nums sm:table-cell">
                          {formatDateShort(item.submittedAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/student/results/${item.id}`}>Xem bài</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <section aria-label="Lớp học đang tham gia" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-semibold text-foreground">
              Lớp học đang tham gia
            </h2>
            <p className="text-xs text-muted-foreground">
              Các lớp học bạn đang theo học cùng giáo viên phụ trách
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/student/classes">
              <span>Xem tất cả lớp</span>
              <IconChevronRight data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
        </div>

        {isClassesLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-lg" />
            ))}
          </div>
        ) : isClassesError ? (
          <QueryError
            fallbackMessage="Không tải được danh sách lớp học."
            error={classesError}
            onRetry={onRetryClasses}
          />
        ) : classes.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface p-6 text-center text-xs text-muted-foreground">
            Bạn chưa tham gia lớp học nào.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {classes.map((cls) => {
              const teacherName = cls.teacher?.fullName ?? null
              return (
                <div
                  key={cls.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface p-4 shadow-[var(--elevation-card)] transition-colors hover:border-primary/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                      <IconSchool className="size-5" aria-hidden />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-medium text-foreground">
                        {cls.name}
                      </h3>
                      <p className="truncate text-xs text-muted-foreground tabular-nums">
                        {teacherName
                          ? `GV: ${teacherName} · ${cls.studentsCount} học sinh`
                          : `${cls.studentsCount} học sinh`}
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="shrink-0" asChild>
                    <Link href={`/student/classes/${cls.id}`}>Vào lớp</Link>
                  </Button>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
