"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import { IconAlertTriangle, IconArrowRight, IconCheck } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { StartExamDialog, type StartExamDialogTarget } from "@/components/shared/start-exam-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { StudentBottleneck } from "@/features/analytics/components/student-insights"
import { useStudentProgressQuery } from "@/hooks/use-analytics"
import { useMyAttemptsQuery } from "@/hooks/use-attempts"
import { useClassesQuery } from "@/hooks/use-classes"
import { useStudentDashboardQuery } from "@/hooks/use-dashboard"
import { useAcknowledgeWarningMutation, useMyWarningsQuery } from "@/hooks/use-students"
import type { MyAttemptItem } from "@/lib/api/attempts"
import { formatApiError } from "@/lib/api/error-messages"
import { formatDateShort, greeting } from "@/lib/format"
import { useAuthStore } from "@/stores/auth.store"
import { StudentActionQueue, type HeroInProgressItem } from "./_components/student-action-queue"
import { StudentCompactProgress } from "./_components/student-compact-progress"
import { StudentRecentAttempts } from "./_components/student-recent-attempts"

function isUnexpiredInProgress(attempt: MyAttemptItem, now: number): boolean {
  if (attempt.status !== "in_progress") return false
  const expiresMs = new Date(attempt.expiresAt).getTime()
  return Number.isFinite(expiresMs) && expiresMs > now
}

export default function StudentDashboardPage() {
  const authUser = useAuthStore((s) => s.user)
  const [startTarget, setStartTarget] = React.useState<StartExamDialogTarget | null>(null)
  const [now] = React.useState(Date.now)

  const dashboardQuery = useStudentDashboardQuery()
  const myAttemptsQuery = useMyAttemptsQuery({ status: "in_progress", limit: 10 })
  const progressQuery = useStudentProgressQuery()
  const classesQuery = useClassesQuery()
  const warningsQuery = useMyWarningsQuery()
  const acknowledgeMutation = useAcknowledgeWarningMutation()

  const dashboard = dashboardQuery.data
  const progress = progressQuery.data
  const classes = classesQuery.data ?? []
  const targetBand = dashboard?.targetBand ?? progress?.targetBand ?? authUser?.targetBand
  const examDate = dashboard?.examDate ?? progress?.examDate ?? authUser?.examDate
  const daysToExam = dashboard?.daysToExam ?? progress?.daysToExam
  const unacknowledgedWarnings = (warningsQuery.data ?? []).filter((w) => !w.acknowledgedAt)

  const inProgressAttempt = (myAttemptsQuery.data?.items ?? []).find((attempt) =>
    isUnexpiredInProgress(attempt, now)
  )
  const matchedAssignment = inProgressAttempt
    ? (dashboard?.upcomingAssignments ?? []).find(
        (a) =>
          a.attemptId === inProgressAttempt.id ||
          (inProgressAttempt.assignmentId != null && a.id === inProgressAttempt.assignmentId)
      )
    : undefined
  const fallbackInProgress = !myAttemptsQuery.isSuccess
    ? (dashboard?.upcomingAssignments ?? []).find((a) => a.submissionStatus === "in_progress" && a.attemptId)
    : undefined

  const heroAttemptExam = inProgressAttempt
    ? (inProgressAttempt.exam as MyAttemptItem["exam"] | null | undefined)
    : undefined

  const heroInProgress: HeroInProgressItem | null = inProgressAttempt
    ? {
        attemptId: inProgressAttempt.id,
        title: heroAttemptExam?.title?.trim() || matchedAssignment?.examTitle || "Bài thi",
        durationMinutes:
          typeof heroAttemptExam?.durationMinutes === "number" && heroAttemptExam.durationMinutes > 0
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

  const nextTodo = [...(dashboard?.upcomingAssignments ?? [])]
    .filter((a) => a.submissionStatus === "not_started" && (!a.deadline || new Date(a.deadline).getTime() >= now))
    .sort((a, b) => (a.deadline ? +new Date(a.deadline) : Infinity) - (b.deadline ? +new Date(b.deadline) : Infinity))[0]

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <WorkspaceHeader
        title={`${greeting()}, ${authUser?.fullName ?? "bạn"}`}
        actions={
          examDate ? <Badge variant="categoryBlue">{daysToExam === 0 ? "Thi hôm nay" : daysToExam != null && daysToExam > 0 ? `Còn ${daysToExam} ngày tới kỳ thi` : `Ngày thi ${formatDateShort(examDate)}`}</Badge> :
          <Button variant="outline" size="sm" asChild>
            <Link href="/student/practice">
              <span>Vào Kho Tự luyện</span>
              <IconArrowRight data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
        }
      />

      {warningsQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{formatApiError(warningsQuery.error, "Không tải được danh sách nhắc nhở.")}</span>
            <Button size="sm" variant="outline" onClick={() => void warningsQuery.refetch()}>
              Thử lại
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {unacknowledgedWarnings.length > 0 && (
        <Alert className="border-[var(--warning-border)] bg-status-warning-muted text-status-warning-foreground">
          <IconAlertTriangle aria-hidden />
          <AlertTitle>Cảnh cáo & Nhắc nhở từ giáo viên ({unacknowledgedWarnings.length})</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-2">
            {unacknowledgedWarnings.map((warning) => (
              <div
                key={warning.id}
                className="flex flex-col justify-between gap-2.5 rounded-md border border-[var(--warning-border)] bg-surface p-3 text-xs sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{warning.reason}</p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    Gửi bởi {warning.issuedByName || "Giáo viên"} · {formatDateShort(warning.createdAt)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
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
                  <IconCheck data-icon="inline-start" aria-hidden />
                  <span>Đã hiểu</span>
                </Button>
              </div>
            ))}
          </AlertDescription>
        </Alert>
      )}

      {myAttemptsQuery.isError && !dashboardQuery.isError && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{formatApiError(myAttemptsQuery.error, "Không tải được bài đang làm dở.")}</span>
            <Button size="sm" variant="outline" onClick={() => void myAttemptsQuery.refetch()}>
              Thử lại
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <StudentActionQueue
        isLoading={dashboardQuery.isLoading}
        isError={dashboardQuery.isError}
        error={dashboardQuery.error}
        onRetry={() => void dashboardQuery.refetch()}
        heroInProgress={heroInProgress}
        nextTodo={nextTodo}
        hasNoClasses={classesQuery.isSuccess && classes.length === 0}
        upcoming={dashboard?.upcomingAssignments ?? []}
        now={now}
        onStartAssignment={(assignment) => setStartTarget({ kind: "assignment", assignment })}
        focus={<StudentBottleneck row={dashboard?.weakestGroupType ?? progress?.groupTypeMatrix?.find((row) => row.masteryStatus === "bottleneck")} hasPractice={Boolean(dashboard?.practiceStats?.attemptsCount ?? progress?.practiceSummary?.attemptsCount)} />}
        afterHero={
          <StudentCompactProgress
            progress={progress}
            targetBand={targetBand}
            dashboard={dashboard}
            isLoading={progressQuery.isLoading}
            isError={progressQuery.isError}
            error={progressQuery.error}
            onRetry={() => void progressQuery.refetch()}
          />
        }
      />

      <StudentRecentAttempts
        recentAttempts={dashboard?.recentAttempts ?? []}
        isDashboardLoading={dashboardQuery.isLoading}
        isDashboardError={dashboardQuery.isError}
        dashboardError={dashboardQuery.error}
        onRetryDashboard={() => void dashboardQuery.refetch()}
        classes={classes}
        isClassesLoading={classesQuery.isLoading}
        isClassesError={classesQuery.isError}
        classesError={classesQuery.error}
        onRetryClasses={() => void classesQuery.refetch()}
      />

      <StartExamDialog
        open={Boolean(startTarget)}
        onOpenChange={(open) => {
          if (!open) setStartTarget(null)
        }}
        target={startTarget}
      />
    </div>
  )
}
