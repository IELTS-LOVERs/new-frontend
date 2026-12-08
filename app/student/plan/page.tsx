"use client"

import * as React from "react"
import { IconAdjustmentsHorizontal, IconCalendarOff, IconRefresh } from "@tabler/icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { ErrorBoundaryCard } from "@/components/shared/error-boundary-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { PracticeHeatmap } from "@/features/practice/components/practice-heatmap"
import {
  getDefaultSurveyExamDateIso,
  PlanSurveyForm,
} from "@/features/study-plan/components/plan-survey-form"
import { PlanWeekBoard } from "@/features/study-plan/components/plan-week-board"
import {
  useCreateStudyPlanMutation,
  useCurrentStudyPlanQuery,
  useRegenerateStudyPlanMutation,
  useStudyPlanHeatmapQuery,
} from "@/features/study-plan/hooks/use-study-plan"
import { formatApiError } from "@/lib/api/error-messages"
import type { CreateStudyPlanPayload } from "@/lib/api/types"
import { formatBand, formatDateShort } from "@/lib/format"
import { useAuthStore } from "@/stores/auth.store"

export default function StudentPlanPage() {
  const authUser = useAuthStore((s) => s.user)
  const [editingSurvey, setEditingSurvey] = React.useState(false)

  const planQuery = useCurrentStudyPlanQuery()
  const heatmapQuery = useStudyPlanHeatmapQuery(180)
  const createMutation = useCreateStudyPlanMutation()
  const regenerateMutation = useRegenerateStudyPlanMutation()

  const planData = planQuery.data
  const plan = planData?.plan ?? null

  const handleCreateOrUpdatePlan = async (payload: CreateStudyPlanPayload) => {
    try {
      await createMutation.mutateAsync(payload)
      setEditingSurvey(false)
      toast.success("Đã cập nhật lộ trình học cá nhân")
    } catch (err) {
      toast.error("Không thể tạo lộ trình học", {
        description: formatApiError(err, "Vui lòng kiểm tra lại thông tin."),
      })
    }
  }

  const handleRegenerate = async () => {
    try {
      await regenerateMutation.mutateAsync()
      toast.success("Đã lập lại kế hoạch theo năng lực mới nhất")
    } catch (err) {
      toast.error("Không thể lập lại kế hoạch", {
        description: formatApiError(err, "Vui lòng thử lại."),
      })
    }
  }

  const surveyDefaults: Partial<CreateStudyPlanPayload> = plan
    ? {
        targetBand: plan.inputs.targetBand,
        examDate: getDefaultSurveyExamDateIso(plan.inputs.examDate),
        weeklyHours: plan.inputs.weeklyHours,
        preferredDays: plan.inputs.preferredDays,
        focusSkills: plan.inputs.focusSkills,
      }
    : {
        targetBand: authUser?.targetBand ?? 6.5,
        examDate: getDefaultSurveyExamDateIso(authUser?.examDate),
        weeklyHours: 8,
        preferredDays: [1, 3, 5],
        focusSkills: [],
      }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-16">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/student" },
          { label: "Lộ trình học" },
        ]}
        title="Lộ trình học cá nhân"
        description="Kế hoạch ôn luyện hàng tuần tự động điều chỉnh theo mục tiêu Band, quỹ thời gian và lỗ hổng dạng câu hỏi."
        actions={
          plan && !editingSurvey ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingSurvey(true)}
              >
                <IconAdjustmentsHorizontal data-icon="inline-start" aria-hidden />
                <span>Chỉnh mục tiêu</span>
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={regenerateMutation.isPending}
                onClick={() => void handleRegenerate()}
              >
                <IconRefresh data-icon="inline-start" aria-hidden />
                <span>
                  {regenerateMutation.isPending ? "Đang cập nhật..." : "Lập lại kế hoạch"}
                </span>
              </Button>
            </div>
          ) : undefined
        }
      />

      {planQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-72 w-full rounded-lg" />
        </div>
      ) : planQuery.isError ? (
        <ErrorBoundaryCard
          error={planQuery.error}
          onRetry={() => void planQuery.refetch()}
          title="Không tải được lộ trình học"
          homeHref="/student"
          homeLabel="Về tổng quan"
        />
      ) : !plan || editingSurvey ? (
        <PlanSurveyForm
          defaultValues={surveyDefaults}
          isSubmitting={createMutation.isPending}
          submitLabel={plan ? "Lưu & Tạo kế hoạch mới" : "Tạo lộ trình học"}
          onCancel={plan ? () => setEditingSurvey(false) : undefined}
          onSubmit={handleCreateOrUpdatePlan}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {planData?.isExpiredCycle && (
            <Alert className="border-[var(--warning-border)] bg-status-warning-muted text-status-warning-foreground">
              <IconCalendarOff aria-hidden />
              <AlertTitle>Chu kỳ ôn luyện trước ngày thi đã hoàn tất</AlertTitle>
              <AlertDescription className="mt-1.5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <span>
                  Ngày dự kiến thi ({formatDateShort(plan.inputs.examDate)}) đã qua. Hãy cập nhật ngày thi mới để tiếp tục lộ trình ôn tập.
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setEditingSurvey(true)}
                >
                  Lập kế hoạch mới
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-xs">
            <Badge variant="categoryBlue">
              Mục tiêu Band {formatBand(plan.inputs.targetBand)}
            </Badge>
            <Badge variant="secondary">
              Ngày thi {formatDateShort(plan.inputs.examDate)}
            </Badge>
            <Badge variant="secondary" className="tabular-nums">
              {plan.inputs.weeklyHours} giờ/tuần
            </Badge>
            {plan.baseline.placementResultId ? (
              <span className="text-muted-foreground">
                Đã hiệu chỉnh theo bài kiểm tra đầu vào
              </span>
            ) : (
              <span className="text-muted-foreground">
                Dựa trên điểm giả định và lịch sử tự luyện
              </span>
            )}
          </div>

          <PlanWeekBoard
            plan={plan}
            currentWeekIndex={planData?.currentWeekIndex ?? null}
            progress={planData?.progress ?? []}
          />

          <PracticeHeatmap
            data={heatmapQuery.data}
            isLoading={heatmapQuery.isLoading}
            isError={heatmapQuery.isError}
            error={heatmapQuery.error}
            onRetry={() => void heatmapQuery.refetch()}
          />
        </div>
      )}
    </div>
  )
}
