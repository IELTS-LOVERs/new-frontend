"use client"

import * as React from "react"
import Link from "next/link"
import { QueryClientContext } from "@tanstack/react-query"
import {
  IconAlertTriangle,
  IconArrowRight,
  IconBook,
  IconCheck,
  IconClockHour4,
  IconRoute,
  IconTarget,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { QueryError } from "@/components/shared/query-states"
import { SkillBadges } from "@/components/shared/skill-badges"
import { StartExamDialog, type StartExamDialogTarget } from "@/components/shared/start-exam-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { StudentBottleneck } from "@/features/analytics/components/student-insights"
import { useCurrentPlacementQuery } from "@/features/placement/hooks/use-placement"
import { useCurrentStudyPlanQuery } from "@/features/study-plan/hooks/use-study-plan"
import { formatPlanGroupLabel, getSkillBadgeVariant } from "@/features/study-plan/lib/plan-labels"
import { useVocabularyStatsQuery } from "@/features/vocabulary/hooks/use-vocabulary"
import { useStudentProgressQuery } from "@/hooks/use-analytics"
import { useMyAttemptsQuery } from "@/hooks/use-attempts"
import { useClassesQuery } from "@/hooks/use-classes"
import { useStudentDashboardQuery } from "@/hooks/use-dashboard"
import { useAcknowledgeWarningMutation, useMyWarningsQuery } from "@/hooks/use-students"
import type { MyAttemptItem } from "@/lib/api/attempts"
import { formatApiError } from "@/lib/api/error-messages"
import { formatDateShort, greeting, SKILL_LABEL } from "@/lib/format"
import { useAuthStore } from "@/stores/auth.store"
import { StudentActionQueue, type HeroInProgressItem } from "./_components/student-action-queue"
import { StudentCompactProgress } from "./_components/student-compact-progress"
import { StudentRecentAttempts } from "./_components/student-recent-attempts"

function isUnexpiredInProgress(attempt: MyAttemptItem, now: number): boolean {
  if (attempt.status !== "in_progress") return false
  const expiresMs = new Date(attempt.expiresAt).getTime()
  return Number.isFinite(expiresMs) && expiresMs > now
}

function StudentDashboardWidgets({ enabled }: { enabled: boolean }) {
  const placementQuery = useCurrentPlacementQuery(enabled)
  const planQuery = useCurrentStudyPlanQuery(enabled)
  const vocabStatsQuery = useVocabularyStatsQuery(enabled)

  const invitation = placementQuery.data?.invitation ?? null
  const planData = planQuery.data
  const currentWeek =
    planData?.plan?.weeks.find((w) => w.index === planData.currentWeekIndex) ??
    planData?.plan?.weeks[0] ??
    null
  const progressByItemId = React.useMemo(() => {
    const map = new Map<string, number>()
    for (const p of planData?.progress ?? []) {
      map.set(p.itemId, p.completedCount)
    }
    return map
  }, [planData?.progress])

  const weekSummary = React.useMemo(() => {
    if (!currentWeek) return { completed: 0, target: 0, pct: 0 }
    let completed = 0
    let target = 0
    for (const item of currentWeek.items) {
      const done = progressByItemId.get(item.id) ?? item.completedCountSnapshot ?? 0
      completed += Math.min(done, item.targetCount)
      target += item.targetCount
    }
    const pct = target > 0 ? Math.min(100, Math.round((completed / target) * 100)) : 0
    return { completed, target, pct }
  }, [currentWeek, progressByItemId])

  const vocabStats = vocabStatsQuery.data

  return (
    <div className="flex flex-col gap-4">
      {invitation !== null && (
        <section
          data-testid="placement-banner-card"
          aria-label="Bài kiểm tra đầu vào"
          className="rounded-lg border border-primary/25 bg-primary-soft/60 p-4 shadow-[var(--elevation-card)]"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="categoryBlue" className="gap-1">
                  <IconTarget className="size-3.5" aria-hidden />
                  <span>Test đầu vào được chỉ định</span>
                </Badge>
                {invitation.targetClassName && (
                  <Badge variant="secondary">Lớp {invitation.targetClassName}</Badge>
                )}
                <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                  <IconClockHour4 className="size-3.5" aria-hidden />
                  {invitation.exam.durationMinutes} phút
                </span>
              </div>
              <h2 className="truncate font-heading text-base font-semibold text-foreground">
                {invitation.exam.title}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <SkillBadges skills={invitation.exam.skills} />
                <span className="text-xs text-text-secondary">
                  Điền hồ sơ đầu vào và hoàn thành bài test để đồng bộ kết quả cho giáo viên.
                </span>
              </div>
            </div>
            <div className="shrink-0">
              <Button size="sm" asChild>
                <Link href="/student/placement">
                  <span>Làm bài kiểm tra đầu vào</span>
                  <IconArrowRight data-icon="inline-end" aria-hidden />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      )}

      <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <div className="flex min-w-0 items-center gap-2">
              <IconRoute className="size-4 shrink-0 text-primary" aria-hidden />
              <CardTitle className="truncate text-sm font-semibold">Kế hoạch tuần này</CardTitle>
            </div>
            {planData?.plan && (
              <Button variant="ghost" size="sm" asChild>
                <Link href="/student/plan">
                  <span>Xem lộ trình</span>
                  <IconArrowRight data-icon="inline-end" aria-hidden />
                </Link>
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {planQuery.isLoading ? (
              <Skeleton className="h-24 w-full rounded-md" />
            ) : planQuery.isError ? (
              <QueryError
                fallbackMessage="Không tải được kế hoạch tuần."
                error={planQuery.error}
                onRetry={() => void planQuery.refetch()}
              />
            ) : !planData?.plan || !currentWeek ? (
              <div className="flex flex-col gap-2.5">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Chưa có lộ trình học cá nhân. Chọn Band mục tiêu và thời gian học mỗi tuần để hệ thống gợi ý bài luyện phù hợp.
                </p>
                <Button variant="outline" size="sm" className="self-start" asChild>
                  <Link href="/student/plan">Lập kế hoạch học</Link>
                </Button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground">
                    {currentWeek.label} ({currentWeek.startDate} → {currentWeek.endDate})
                  </span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {weekSummary.completed}/{weekSummary.target} bài ({weekSummary.pct}%)
                  </span>
                </div>
                <Progress value={weekSummary.pct} className="h-2" />
                <ul className="space-y-1.5">
                  {currentWeek.items.slice(0, 3).map((item) => {
                    const done = progressByItemId.get(item.id) ?? item.completedCountSnapshot ?? 0
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Badge
                            variant={getSkillBadgeVariant(item.skill)}
                            className="shrink-0 px-1.5 py-0 text-[10px]"
                          >
                            {SKILL_LABEL[item.skill]}
                          </Badge>
                          <span className="truncate text-text-secondary">
                            {formatPlanGroupLabel(item)}
                          </span>
                        </div>
                        <span className="shrink-0 font-medium text-foreground tabular-nums">
                          {done}/{item.targetCount}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <div className="flex min-w-0 items-center gap-2">
              <IconBook className="size-4 shrink-0 text-primary" aria-hidden />
              <CardTitle className="truncate text-sm font-semibold">Từ vựng cần ôn hôm nay</CardTitle>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/student/vocabulary">
                <span>Sổ từ vựng</span>
                <IconArrowRight data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {vocabStatsQuery.isLoading ? (
              <Skeleton className="h-24 w-full rounded-md" />
            ) : vocabStatsQuery.isError ? (
              <QueryError
                fallbackMessage="Không tải được thống kê từ vựng."
                error={vocabStatsQuery.error}
                onRetry={() => void vocabStatsQuery.refetch()}
              />
            ) : (
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                    {vocabStats?.dueToday ?? 0}{" "}
                    <span className="text-xs font-normal text-muted-foreground">từ đến hạn ôn</span>
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Tổng {vocabStats?.total ?? 0} từ đã lưu · {vocabStats?.mastered ?? 0} từ đã thuộc
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={(vocabStats?.dueToday ?? 0) > 0 ? "default" : "outline"}
                  asChild
                >
                  <Link href="/student/vocabulary/review">
                    <span>Ôn tập ngay</span>
                    <IconArrowRight data-icon="inline-end" aria-hidden />
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function StudentDashboardPage() {
  const authUser = useAuthStore((s) => s.user)
  const queryClient = React.useContext(QueryClientContext)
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
        isPlacement: inProgressAttempt.examPurpose === "placement",
        isPractice: inProgressAttempt.examPurpose !== "placement" && (
          inProgressAttempt.examKind === "practice" ||
          heroAttemptExam?.kind === "practice" ||
          inProgressAttempt.assignmentId == null
        ),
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
          <div className="flex flex-wrap items-center gap-2">
            {examDate && (
              <Badge variant="categoryBlue">
                {daysToExam === 0
                  ? "Thi hôm nay"
                  : daysToExam != null && daysToExam > 0
                    ? `Còn ${daysToExam} ngày tới kỳ thi`
                    : `Ngày thi ${formatDateShort(examDate)}`}
              </Badge>
            )}
            <Button variant="outline" size="sm" asChild>
              <Link href="/student/practice">
                <span>Vào Kho Tự luyện</span>
                <IconArrowRight data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
          </div>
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

      {queryClient && (
        <StudentDashboardWidgets enabled={!authUser?.role || authUser.role === "student"} />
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
        focus={
          <StudentBottleneck
            row={
              dashboard?.weakestGroupType ??
              progress?.groupTypeMatrix?.find((row) => row.masteryStatus === "bottleneck")
            }
            hasPractice={Boolean(
              dashboard?.practiceStats?.attemptsCount ?? progress?.practiceSummary?.attemptsCount
            )}
          />
        }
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
