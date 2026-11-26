"use client"

import { QueryError } from "@/components/shared/query-states"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/shared/status-badge"
import { StatCard } from "@/components/shared/stat-card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  IconAlertTriangle,
  IconAward,
  IconBook,
  IconCalendar,
  IconCheck,
  IconChevronRight,
  IconClockHour4,
  IconPlayerPlay,
  IconSchool,
} from "@tabler/icons-react"
import { useStudentDashboardQuery } from "@/hooks/use-dashboard"
import { useMyAttemptsQuery } from "@/hooks/use-attempts"
import { useStudentProgressQuery } from "@/hooks/use-analytics"
import { useClassesQuery } from "@/hooks/use-classes"
import {
  useAcknowledgeWarningMutation,
  useMyWarningsQuery,
} from "@/hooks/use-students"
import { formatBand, formatDateShort, deadlineLabel, greeting } from "@/lib/format"
import { formatApiError } from "@/lib/api/error-messages"
import { formatStudentAttemptScore } from "@/lib/score-format"
import { useAuthStore } from "@/stores/auth.store"
import type { MyAttemptItem } from "@/lib/api/attempts"
import type { MyAssignment, ClassSummary } from "@/lib/api/types"

function teacherNameOf(cls: ClassSummary): string | null {
  return cls.teacher?.fullName ?? null
}

function isUnexpiredInProgress(attempt: MyAttemptItem): boolean {
  if (attempt.status !== "in_progress") return false
  const expiresMs = new Date(attempt.expiresAt).getTime()
  return Number.isFinite(expiresMs) && expiresMs > Date.now()
}

export default function StudentDashboardPage() {
  const authUser = useAuthStore((s) => s.user)

  const dashboardQuery = useStudentDashboardQuery()
  const myAttemptsQuery = useMyAttemptsQuery({ status: "in_progress", limit: 10 })
  const progressQuery = useStudentProgressQuery()
  const classesQuery = useClassesQuery()
  const warningsQuery = useMyWarningsQuery()
  const acknowledgeMutation = useAcknowledgeWarningMutation()

  const dashboard = dashboardQuery.data
  const progress = progressQuery.data
  const classes = classesQuery.data ?? []
  const targetBand = progress?.targetBand ?? authUser?.targetBand
  const unacknowledgedWarnings = (warningsQuery.data ?? []).filter(
    (w) => !w.acknowledgedAt
  )

  const upcoming = (dashboard?.upcomingAssignments ?? []).slice(0, 5)
  const recentAttempts = dashboard?.recentAttempts ?? []

  // Hero "Việc tiếp theo" — ưu tiên attempt đang làm dở còn hạn (cả luyện tập tự do & bài được giao)
  const inProgressAttempt = (myAttemptsQuery.data?.items ?? []).find(isUnexpiredInProgress)
  const matchedAssignment = inProgressAttempt
    ? (dashboard?.upcomingAssignments ?? []).find(
        (a) =>
          a.attemptId === inProgressAttempt.id ||
          (inProgressAttempt.assignmentId != null && a.id === inProgressAttempt.assignmentId)
      )
    : undefined
  const fallbackInProgress = !myAttemptsQuery.isSuccess
    ? (dashboard?.upcomingAssignments ?? []).find(
        (a) => a.submissionStatus === "in_progress" && a.attemptId
      )
    : undefined

  const heroAttemptExam = inProgressAttempt
    ? (inProgressAttempt.exam as MyAttemptItem["exam"] | null | undefined)
    : undefined

  const heroInProgress = inProgressAttempt
    ? {
        attemptId: inProgressAttempt.id,
        title: heroAttemptExam?.title?.trim() || matchedAssignment?.examTitle || "Bài thi",
        durationMinutes:
          typeof heroAttemptExam?.durationMinutes === "number" &&
          heroAttemptExam.durationMinutes > 0
            ? heroAttemptExam.durationMinutes
            : (matchedAssignment?.durationMinutes ?? 0),
        isPractice:
          inProgressAttempt.examKind === "practice" ||
          heroAttemptExam?.kind === "practice" ||
          inProgressAttempt.assignmentId == null,
        className: matchedAssignment?.className ?? null,
        deadline: matchedAssignment?.deadline ?? null,
      }
    : fallbackInProgress && fallbackInProgress.attemptId
      ? {
          attemptId: fallbackInProgress.attemptId,
          title: fallbackInProgress.examTitle,
          durationMinutes: fallbackInProgress.durationMinutes,
          isPractice: fallbackInProgress.examKind === "practice",
          className: fallbackInProgress.className,
          deadline: fallbackInProgress.deadline,
        }
      : null

  const notStartedSorted = (dashboard?.upcomingAssignments ?? [])
    .filter((a) => a.submissionStatus === "not_started")
    .sort((a, b) => {
      if (!a.deadline) return 1
      if (!b.deadline) return -1
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
    })
  const nextTodo = notStartedSorted[0]

  const hasNoClasses = classesQuery.isSuccess && classes.length === 0

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Greeting */}
      <div className="space-y-1">
        <h1 className="font-heading text-xl sm:text-2xl font-semibold text-foreground tracking-tight">
          {greeting()}, {authUser?.fullName ?? "bạn"}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Đây là tổng quan tiến độ học tập của bạn.
        </p>
      </div>

      {/* Unacknowledged disciplinary / homework warnings */}
      {warningsQuery.isError && (
        <div className="rounded-xl border border-destructive/30 bg-[var(--danger-bg)] p-3 flex items-center justify-between gap-3 text-xs">
          <span className="text-[var(--danger)]">
            {formatApiError(warningsQuery.error, "Không tải được danh sách nhắc nhở.")}
          </span>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs shrink-0"
            onClick={() => void warningsQuery.refetch()}
          >
            Thử lại
          </Button>
        </div>
      )}

      {unacknowledgedWarnings.length > 0 && (
        <div className="rounded-2xl border border-[var(--warning)]/40 bg-[var(--warning-bg)] p-4 space-y-3">
          <div className="flex items-center gap-2 text-[var(--warning)]">
            <IconAlertTriangle size={18} className="shrink-0" />
            <h2 className="font-heading text-sm font-bold">
              Cảnh cáo & Nhắc nhở từ giáo viên ({unacknowledgedWarnings.length})
            </h2>
          </div>
          <div className="space-y-2">
            {unacknowledgedWarnings.map((warning) => (
              <div
                key={warning.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-[var(--warning)]/25 bg-card/90 p-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="font-medium text-foreground">{warning.reason}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Gửi bởi {warning.issuedByName || "Giáo viên"} ·{" "}
                    {formatDateShort(warning.createdAt)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 shrink-0 gap-1 text-[11px] font-semibold border-[var(--warning)]/40 hover:bg-[var(--warning)]/10"
                  disabled={acknowledgeMutation.isPending}
                  onClick={() =>
                    acknowledgeMutation.mutate(warning.id, {
                      onError: (err) =>
                        toast.error("Không thể xác nhận nhắc nhở", {
                          description: formatApiError(err, "Vui lòng thử lại."),
                        }),
                    })
                  }
                >
                  <IconCheck size={13} />
                  Đã hiểu
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {myAttemptsQuery.isError && !dashboardQuery.isError && (
        <div className="rounded-xl border border-destructive/30 bg-[var(--danger-bg)] p-3 flex items-center justify-between gap-3 text-xs">
          <span className="text-[var(--danger)]">
            {formatApiError(myAttemptsQuery.error, "Không tải được bài đang làm dở.")}
          </span>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs shrink-0"
            onClick={() => void myAttemptsQuery.refetch()}
          >
            Thử lại
          </Button>
        </div>
      )}

      {/* Active Work In Progress (Next Action Hero) */}
      {dashboardQuery.isLoading ? (
        <Skeleton className="h-28 w-full rounded-2xl" />
      ) : dashboardQuery.isError ? (
        <QueryError
          fallbackMessage="Không tải được dữ liệu tổng quan."
          error={dashboardQuery.error}
          onRetry={() => void dashboardQuery.refetch()}
        />
      ) : heroInProgress ? (
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status="in_progress" label="Đang làm dở" />
                <Badge variant="secondary" className="text-[11px]">
                  {heroInProgress.isPractice ? "Luyện tập" : "Bài thi được giao"}
                </Badge>
                {heroInProgress.durationMinutes > 0 && (
                  <span className="text-xs font-mono text-muted-foreground flex items-center gap-1">
                    <IconClockHour4 size={14} aria-hidden />
                    {heroInProgress.durationMinutes} phút làm bài
                  </span>
                )}
              </div>
              <h2 className="font-heading text-lg sm:text-xl font-semibold text-foreground tracking-tight">
                {heroInProgress.title}
              </h2>
              <p className="text-xs text-muted-foreground leading-normal">
                {heroInProgress.isPractice
                  ? "Tự luyện tập theo lộ trình cá nhân"
                  : heroInProgress.className
                    ? `Lớp ${heroInProgress.className}`
                    : "Bài tập được giao trực tiếp"}
                {!heroInProgress.isPractice && heroInProgress.deadline
                  ? ` · ${deadlineLabel(heroInProgress.deadline)}`
                  : ""}
              </p>
            </div>

            <div className="sm:shrink-0">
              <Button size="default" variant="default" className="w-full sm:w-auto font-medium gap-2" asChild>
                <Link href={`/exam/${heroInProgress.attemptId}`}>
                  <IconPlayerPlay size={15} data-icon="inline-start" aria-hidden />
                  <span>Tiếp tục làm bài</span>
                </Link>
              </Button>
            </div>
          </div>
        </div>
      ) : nextTodo ? (
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2">
                <StatusBadge status="info" label="Việc tiếp theo" />
                {nextTodo.deadline && (
                  <span className="text-xs font-mono text-muted-foreground flex items-center gap-1">
                    <IconClockHour4 size={14} />
                    {deadlineLabel(nextTodo.deadline)}
                  </span>
                )}
              </div>
              <h2 className="font-heading text-lg sm:text-xl font-semibold text-foreground tracking-tight">
                {nextTodo.examTitle}
              </h2>
              <p className="text-xs text-muted-foreground leading-normal">
                {nextTodo.durationMinutes} phút
                {nextTodo.className ? ` · Lớp ${nextTodo.className}` : ""}
              </p>
            </div>

            <div className="sm:shrink-0">
              <Button size="default" className="w-full sm:w-auto font-medium gap-2" asChild>
                <Link href={`/exam/start/${nextTodo.id}`}>
                  <IconPlayerPlay size={15} />
                  <span>Bắt đầu</span>
                </Link>
              </Button>
            </div>
          </div>
        </div>
      ) : hasNoClasses ? (
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <h2 className="font-heading text-lg sm:text-xl font-semibold text-foreground tracking-tight">
                Bạn chưa tham gia lớp học nào
              </h2>
              <p className="text-xs text-muted-foreground leading-normal">
                Nhập mã lớp do giáo viên cung cấp để nhận bài tập và đề thi.
              </p>
            </div>

            <div className="sm:shrink-0">
              <Button size="default" className="w-full sm:w-auto font-medium gap-2" asChild>
                <Link href="/student/classes">
                  <IconSchool size={15} />
                  <span>Tham gia lớp học</span>
                </Link>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 transition-colors">
          <div className="space-y-1.5 min-w-0">
            <h2 className="font-heading text-lg sm:text-xl font-semibold text-foreground tracking-tight">
              Không còn bài tập nào cần làm
            </h2>
            <p className="text-xs text-muted-foreground leading-normal">
              Bạn đã hoàn thành tất cả bài tập được giao. Bài mới sẽ hiện ở đây.
            </p>
          </div>
        </div>
      )}

      {/* KPI Scores Row */}
      {progressQuery.isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : progressQuery.isError ? (
        <QueryError
          fallbackMessage="Không tải được điểm số tiến độ."
          error={progressQuery.error}
          onRetry={() => void progressQuery.refetch()}
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            label="Tổng điểm Band"
            value={formatBand(progress?.latest?.overall)}
            hint={
              targetBand != null
                ? `Mục tiêu: Band ${formatBand(targetBand)} (${
                    progress && (progress.deltaFromTarget ?? 0) > 0 ? "+" : ""
                  }${progress?.deltaFromTarget?.toFixed(1) ?? "—"})`
                : undefined
            }
            accent
            icon={IconAward}
          />
          <StatCard
            label="Listening"
            value={formatBand(progress?.latest?.listening)}
            icon={IconBook}
          />
          <StatCard
            label="Reading"
            value={formatBand(progress?.latest?.reading)}
            icon={IconBook}
          />
          <StatCard
            label="Writing"
            value={formatBand(progress?.latest?.writing)}
            icon={IconBook}
          />
        </div>
      )}

      {/* Upcoming Assignments Section (Flat List without nested card borders) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-base font-semibold text-foreground">
              Bài tập sắp đến hạn
            </h2>
            <p className="text-xs text-muted-foreground">
              Các bài thi được giao cần hoàn thành
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild className="text-xs font-medium h-8">
            <Link href="/student/exams" className="flex items-center gap-1">
              <span>Xem tất cả</span>
              <IconChevronRight size={14} />
            </Link>
          </Button>
        </div>

        {dashboardQuery.isLoading ? (
          <Skeleton className="h-40 w-full rounded-xl" />
        ) : dashboardQuery.isError ? (
          <QueryError
            fallbackMessage="Không tải được danh sách bài tập sắp đến hạn."
            error={dashboardQuery.error}
            onRetry={() => void dashboardQuery.refetch()}
          />
        ) : upcoming.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center text-xs text-muted-foreground">
            Giáo viên chưa giao bài nào. Bài mới sẽ hiện ở đây.
          </div>
        ) : (
          <div className="rounded-xl border border-border divide-y divide-border bg-card overflow-hidden">
            {upcoming.map((assignment: MyAssignment) => (
              <div
                key={assignment.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 gap-3 hover:bg-muted/30 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-foreground">
                      {assignment.examTitle}
                    </span>
                    <Badge variant="secondary" className="text-[11px] font-mono px-1.5 py-0">
                      {assignment.durationMinutes} phút
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {assignment.className ? `Lớp ${assignment.className}` : "Giao trực tiếp"}
                    {" · "}GV: {assignment.teacherName}
                  </p>
                  <div className="text-xs text-destructive font-medium flex items-center gap-1">
                    <IconCalendar size={13} />
                    <span>
                      Hạn nộp: {formatDateShort(assignment.deadline)}
                      {assignment.deadline ? ` (${deadlineLabel(assignment.deadline)})` : ""}
                    </span>
                  </div>
                </div>

                <div className="sm:shrink-0">
                  {assignment.submissionStatus === "in_progress" && assignment.attemptId ? (
                    <Button size="sm" asChild className="gap-1.5 font-medium text-xs">
                      <Link href={`/exam/${assignment.attemptId}`}>
                        <IconPlayerPlay size={14} />
                        <span>Tiếp tục làm bài</span>
                      </Link>
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" asChild className="gap-1.5 font-medium text-xs">
                      <Link href={`/exam/start/${assignment.id}`}>
                        <IconBook size={14} />
                        <span>Bắt đầu thi</span>
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Enrolled Classes Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-base font-semibold text-foreground">
              Lớp học đang tham gia
            </h2>
            <p className="text-xs text-muted-foreground">
              Các lớp học bạn đang theo học cùng giáo viên phụ trách
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild className="text-xs font-medium h-8">
            <Link href="/student/classes" className="flex items-center gap-1">
              <span>Xem tất cả lớp</span>
              <IconChevronRight size={14} />
            </Link>
          </Button>
        </div>

        {classesQuery.isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : classesQuery.isError ? (
          <QueryError
            fallbackMessage="Không tải được danh sách lớp học."
            error={classesQuery.error}
            onRetry={() => void classesQuery.refetch()}
          />
        ) : classes.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center text-xs text-muted-foreground">
            Bạn chưa tham gia lớp học nào.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {classes.map((cls) => {
              const teacherName = teacherNameOf(cls)
              return (
                <div
                  key={cls.id}
                  className="flex items-center justify-between p-4 rounded-xl border border-border bg-card hover:border-primary/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <IconSchool size={20} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium text-sm text-foreground truncate">
                        {cls.name}
                      </h3>
                      <p className="text-xs text-muted-foreground truncate">
                        {teacherName
                          ? `GV: ${teacherName} · ${cls.studentsCount} học sinh`
                          : `${cls.studentsCount} học sinh`}
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="h-8 text-xs font-medium shrink-0 ml-3" asChild>
                    <Link href={`/student/classes/${cls.id}`}>
                      <span>Vào lớp</span>
                    </Link>
                  </Button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Recent Results Section (Direct Table without wrapping inside Card) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-base font-semibold text-foreground">
              Kết quả thi gần đây
            </h2>
            <p className="text-xs text-muted-foreground">
              Lịch sử điểm số các bài thi đã nộp
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild className="text-xs font-medium h-8">
            <Link href="/student/results" className="flex items-center gap-1">
              <span>Toàn bộ lịch sử</span>
              <IconChevronRight size={14} />
            </Link>
          </Button>
        </div>

        {dashboardQuery.isLoading ? (
          <Skeleton className="h-52 w-full rounded-xl" />
        ) : dashboardQuery.isError ? (
          <QueryError
            fallbackMessage="Không tải được kết quả thi gần đây."
            error={dashboardQuery.error}
            onRetry={() => void dashboardQuery.refetch()}
          />
        ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Tên bài thi</TableHead>
                <TableHead className="text-center font-mono text-xs w-24">Listening</TableHead>
                <TableHead className="text-center font-mono text-xs w-24">Reading</TableHead>
                <TableHead className="text-center font-mono text-xs w-24">Writing</TableHead>
                <TableHead className="text-center font-mono text-xs w-24">Tổng điểm</TableHead>
                <TableHead className="text-xs hidden sm:table-cell w-32">Ngày nộp</TableHead>
                <TableHead className="text-right text-xs w-28">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentAttempts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-xs text-muted-foreground py-8">
                    Chưa có bài thi nào đã nộp.
                  </TableCell>
                </TableRow>
              ) : (
                recentAttempts.map((item) => {
                  const { overallText } = formatStudentAttemptScore(item)
                  return (
                  <TableRow key={item.id} className="hover:bg-muted/30">
                    <TableCell className="font-medium text-xs sm:text-sm text-foreground">
                      {item.examTitle ?? item.exam?.title ?? "Bài thi"}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs font-medium">
                      {formatBand(item.scores?.listeningBand)}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs font-medium">
                      {formatBand(item.scores?.readingBand)}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs font-medium">
                      {formatBand(item.scores?.writingBand)}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs font-semibold text-primary">
                      {overallText}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground hidden sm:table-cell">
                      {formatDateShort(item.submittedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" className="h-7 text-xs font-medium px-2.5" asChild>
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
      </div>
    </div>
  )
}
