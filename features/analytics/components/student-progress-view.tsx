"use client"

import Link from "next/link"
import { IconBook, IconChevronLeft } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ProgressHeaderStrip } from "@/features/analytics/components/progress-header-strip"
import { ProgressHistoryTable } from "@/features/analytics/components/progress-history-table"
import { ProgressTrendChartCard } from "@/features/analytics/components/progress-trend-chart-card"
import { StudentInsights } from "@/features/analytics/components/student-insights"
import { PracticeHeatmap } from "@/features/practice/components/practice-heatmap"
import { StudentMilestoneCard } from "@/features/students/components/student-milestone-card"
import { formatApiError } from "@/lib/api/error-messages"
import { isGraderModeUser } from "@/lib/api/grading"
import type {
  PracticeHeatmapResponse,
  StudentProgressAnalytics,
} from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"

export type StudentProgressViewer = "student" | "teacher" | "admin"

export interface StudentProgressViewProps {
  analytics?: StudentProgressAnalytics
  heatmap?: PracticeHeatmapResponse
  isLoading: boolean
  isHeatmapLoading?: boolean
  error: unknown
  onRetry: () => void
  viewer?: StudentProgressViewer
  backHref?: string
  backLabel?: string
}

/**
 * Shared progress dashboard used by the student's own progress page and the
 * teacher/admin student-progress pages.
 */
export function StudentProgressView({
  analytics,
  heatmap,
  isLoading,
  isHeatmapLoading = false,
  error,
  onRetry,
  viewer = "student",
  backHref,
  backLabel,
}: StudentProgressViewProps) {
  const user = useAuthStore((s) => s.user)
  const isGrader = isGraderModeUser(user)
  const isStudent = viewer === "student"
  const student = analytics?.student

  const headerTitle = isStudent
    ? "Kết quả & Tiến độ"
    : (student?.fullName ?? "Tiến độ học viên")

  const headerBreadcrumbs = isStudent
    ? undefined
    : [
        {
          label: backLabel ?? "Quay lại",
          href: backHref,
        },
        { label: student?.fullName ?? "Học viên" },
      ]

  const headerActions = isStudent ? (
    <>
      <Button variant="outline" size="sm" asChild>
        <Link href="/student/exams">Bài thi được giao</Link>
      </Button>
      <Button variant="default" size="sm" asChild>
        <Link href="/student/practice">
          <IconBook data-icon="inline-start" aria-hidden />
          Kho tự luyện
        </Link>
      </Button>
    </>
  ) : backHref ? (
    <Button variant="outline" size="sm" asChild>
      <Link href={backHref}>
        <IconChevronLeft data-icon="inline-start" aria-hidden />
        {backLabel ?? "Quay lại"}
      </Link>
    </Button>
  ) : undefined

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-16">
        <WorkspaceHeader
          breadcrumbs={headerBreadcrumbs}
          title={headerTitle}
          actions={headerActions}
        />
        <Skeleton className="h-36 w-full rounded-lg" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Skeleton className="h-72 rounded-lg lg:col-span-8" />
          <Skeleton className="h-72 rounded-lg lg:col-span-4" />
        </div>
        <Skeleton className="h-48 w-full rounded-lg" />
        <Skeleton className="h-56 w-full rounded-lg" />
      </div>
    )
  }

  if (error || !analytics) {
    const message = formatApiError(error, "Không tải được dữ liệu tiến độ.")
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 pb-16">
        <WorkspaceHeader
          breadcrumbs={headerBreadcrumbs}
          title={headerTitle}
          actions={headerActions}
        />
        <PracticeHeatmap data={heatmap} isLoading={isHeatmapLoading} />
        <EmptyState
          icon={IconBook}
          title={
            isStudent
              ? "Không tải được tiến độ học tập"
              : "Không tải được tiến độ học viên"
          }
          description={message}
          action={
            <Button variant="default" size="sm" onClick={onRetry}>
              Thử lại
            </Button>
          }
        />
      </div>
    )
  }

  const targetBand = analytics.targetBand
  const hasProgress = Boolean(
    analytics.points.length || analytics.speakingEvaluations?.length ||
    analytics.practiceSummary?.attemptsCount || analytics.rollingMockBand?.mockAttemptsCount
  )

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-16">
      <WorkspaceHeader
        breadcrumbs={headerBreadcrumbs}
        title={headerTitle}
        description={
          isStudent
            ? "Theo dõi nhịp luyện tập, biến thiên band điểm và bảng lịch sử bài làm."
            : student?.email
              ? `${student.email} · Nhịp luyện tập, band điểm và lịch sử bài làm.`
              : "Nhịp luyện tập, band điểm và lịch sử bài làm của học viên."
        }
        actions={headerActions}
      />

      {hasProgress && <ProgressHeaderStrip analytics={analytics} streak={heatmap?.streak} />}

      {!isStudent && analytics.studentTracking && (
        <StudentMilestoneCard
          student={{
            id: analytics.student.id,
            fullName: analytics.student.fullName,
            email: analytics.student.email,
          }}
          tracking={analytics.studentTracking}
          canEdit={!isGrader}
          hideSensitiveFields={isGrader}
        />
      )}

      {!hasProgress ? (
        <EmptyState
          icon={IconBook}
          title={
            isStudent
              ? "Hoàn thành ít nhất 1 bài để xem biểu đồ biến thiên"
              : "Học viên chưa hoàn thành bài thi thử nào"
          }
          description={
            isStudent
              ? "Dữ liệu tiến độ sẽ hiển thị sau khi bạn hoàn thành bài thi đầu tiên."
              : "Dữ liệu tiến độ sẽ hiển thị sau khi học viên nộp bài thi đầu tiên."
          }
          action={
            isStudent ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button variant="default" size="sm" asChild>
                  <Link href="/student/practice">Luyện tập theo kỹ năng</Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/student/exams">Xem bài thi được giao</Link>
                </Button>
              </div>
            ) : undefined
          }
        />
      ) : (
        <ProgressTrendChartCard
          analytics={analytics}
          targetBand={targetBand}
          isStudent={isStudent}
        />
      )}

      <StudentInsights analytics={analytics} isStudent={isStudent} />
      <PracticeHeatmap data={heatmap} isLoading={isHeatmapLoading} />

      <ProgressHistoryTable
        isStudent={isStudent}
        fallbackPoints={analytics.points}
        allowStaffLinks={viewer === "teacher"}
      />
    </div>
  )
}
