"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Target } from "kubai-icons-react"
import { IconArrowRight, IconPlayerPlay } from "@tabler/icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { ErrorBoundaryCard } from "@/components/shared/error-boundary-card"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { PlacementIntakeForm } from "@/features/placement/components/placement-intake-form"
import {
  useCurrentPlacementQuery,
  useStartPlacementMutation,
} from "@/features/placement/hooks/use-placement"
import { formatApiError } from "@/lib/api/error-messages"
import type { StartPlacementPayload } from "@/lib/api/types"

export default function StudentPlacementPage() {
  const router = useRouter()
  const placementQuery = useCurrentPlacementQuery()
  const startMutation = useStartPlacementMutation()

  const data = placementQuery.data
  const invitation = data?.invitation ?? null
  const latestResult = data?.latestResult ?? null

  const handleStart = async (payload: StartPlacementPayload) => {
    try {
      const res = await startMutation.mutateAsync(payload)
      router.push(`/exam/${res.attemptId}`)
    } catch (err) {
      toast.error("Không thể bắt đầu bài kiểm tra đầu vào", {
        description: formatApiError(err, "Vui lòng kiểm tra lại thông tin."),
      })
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-16">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/student" },
          { label: "Kiểm tra đầu vào" },
        ]}
        title="Kiểm tra đầu vào"
        description="Xác nhận thông tin cá nhân và hoàn thành bài test chẩn đoán trình độ ban đầu."
      />

      {placementQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-lg" />
          <Skeleton className="h-80 w-full rounded-lg" />
        </div>
      ) : placementQuery.isError ? (
        <ErrorBoundaryCard
          error={placementQuery.error}
          onRetry={() => void placementQuery.refetch()}
          title="Không tải được thông tin kiểm tra đầu vào"
          homeHref="/student"
          homeLabel="Về tổng quan"
        />
      ) : invitation === null ? (
        <Empty className="border border-dashed border-border bg-surface/60 px-6 py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
              <Target size={22} aria-hidden />
            </EmptyMedia>
            <EmptyTitle className="font-heading text-base font-semibold text-foreground">
              Bạn chưa được chỉ định làm bài kiểm tra đầu vào
            </EmptyTitle>
            <EmptyDescription>
              Chỉ học viên được giáo viên hoặc quản trị viên cấp quyền mới có thể truy cập bài kiểm tra đầu vào.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {latestResult && (
                <Button size="sm" asChild>
                  <Link href={`/student/placement/result?attemptId=${latestResult.attemptId}`}>
                    <span>Xem kết quả gần nhất</span>
                    <IconArrowRight data-icon="inline-end" aria-hidden />
                  </Link>
                </Button>
              )}
              <Button variant="outline" size="sm" asChild>
                <Link href="/student">Về tổng quan</Link>
              </Button>
            </div>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {invitation.status === "in_progress" && invitation.attemptId && (
            <Card className="border-primary/30 bg-primary-soft/50">
              <CardContent className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    Bạn đang có lượt làm bài kiểm tra đầu vào chưa nộp
                  </p>
                  <p className="text-xs text-text-secondary">
                    Bấm để quay lại phòng thi và hoàn thành bài làm trước khi hết giờ.
                  </p>
                </div>
                <Button size="sm" asChild>
                  <Link href={`/exam/${invitation.attemptId}`}>
                    <IconPlayerPlay data-icon="inline-start" aria-hidden />
                    <span>Tiếp tục làm bài</span>
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}

          <PlacementIntakeForm
            intakeDefaults={data!.intakeDefaults}
            examTitle={invitation.exam.title}
            durationMinutes={invitation.exam.durationMinutes}
            targetClassName={invitation.targetClassName}
            isSubmitting={startMutation.isPending}
            onSubmit={handleStart}
          />
        </div>
      )}
    </div>
  )
}
