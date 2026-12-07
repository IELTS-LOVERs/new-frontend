"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Target } from "kubai-icons-react"
import { IconArrowRight, IconLock, IconRoute } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { ErrorBoundaryCard } from "@/components/shared/error-boundary-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { PlacementGroupTypeChart } from "@/features/placement/components/placement-group-type-chart"
import { WeakAreasList } from "@/features/placement/components/weak-areas-list"
import {
  useCurrentPlacementQuery,
  usePlacementResultQuery,
} from "@/features/placement/hooks/use-placement"
import { ApiError } from "@/lib/api/client"
import { formatBand, SKILL_COLOR_VAR, SKILL_LABEL } from "@/lib/format"

function isScoreHiddenError(err: unknown): boolean {
  if (err instanceof ApiError && err.code === "SCORE_HIDDEN") return true
  if (typeof err === "object" && err !== null && "code" in err) {
    return (err as { code?: unknown }).code === "SCORE_HIDDEN"
  }
  return false
}

function PlacementResultInner() {
  const searchParams = useSearchParams()
  const attemptIdParam = searchParams.get("attemptId")?.trim() ?? ""

  const currentQuery = useCurrentPlacementQuery(!attemptIdParam)
  const resolvedAttemptId = attemptIdParam || currentQuery.data?.latestResult?.attemptId || ""
  const resultQuery = usePlacementResultQuery(resolvedAttemptId, Boolean(resolvedAttemptId))

  const result = resultQuery.data ?? (!attemptIdParam ? currentQuery.data?.latestResult ?? null : null)
  const isLoading =
    (!attemptIdParam && currentQuery.isLoading) ||
    (Boolean(resolvedAttemptId) && resultQuery.isLoading)

  const activeError = resultQuery.isError
    ? resultQuery.error
    : currentQuery.isError
      ? currentQuery.error
      : null

  const estimatedHasFlag = Boolean(
    result?.estimatedBands.listening?.isEstimate || result?.estimatedBands.reading?.isEstimate
  )

  const bandCards = result
    ? [
        {
          skill: "listening" as const,
          label: SKILL_LABEL.listening,
          band: result.estimatedBands.listening?.band ?? null,
          isEstimate: Boolean(result.estimatedBands.listening?.isEstimate),
        },
        {
          skill: "reading" as const,
          label: SKILL_LABEL.reading,
          band: result.estimatedBands.reading?.band ?? null,
          isEstimate: Boolean(result.estimatedBands.reading?.isEstimate),
        },
        {
          skill: "writing" as const,
          label: SKILL_LABEL.writing,
          band: result.estimatedBands.writing ?? null,
          isEstimate: false,
        },
        {
          skill: "speaking" as const,
          label: SKILL_LABEL.speaking,
          band: result.estimatedBands.speaking ?? null,
          isEstimate: false,
        },
      ]
    : []

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-16">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/student" },
          { label: "Kiểm tra đầu vào", href: "/student/placement" },
          { label: "Kết quả chẩn đoán" },
        ]}
        title="Kết quả chẩn đoán đầu vào"
        actions={
          <Button size="sm" asChild>
            <Link href="/student/plan">
              <IconRoute data-icon="inline-start" aria-hidden />
              <span>Lập kế hoạch học</span>
            </Link>
          </Button>
        }
      />

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      ) : activeError && isScoreHiddenError(activeError) ? (
        <Card className="border-border bg-surface">
          <CardHeader className="space-y-2">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <IconLock size={20} aria-hidden />
            </div>
            <CardTitle className="text-lg">Kết quả đang được giáo viên giữ kín</CardTitle>
            <CardDescription>
              Giáo viên thiết lập ẩn điểm sau khi nộp đối với bài kiểm tra này. Kết quả và chẩn đoán chi tiết sẽ hiển thị ngay khi giáo viên công bố.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button size="sm" asChild>
              <Link href="/student/plan">
                <span>Lập kế hoạch học</span>
                <IconArrowRight data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/student">Về tổng quan</Link>
            </Button>
          </CardContent>
        </Card>
      ) : activeError ? (
        <ErrorBoundaryCard
          error={activeError}
          onRetry={() => {
            if (resolvedAttemptId) void resultQuery.refetch()
            else void currentQuery.refetch()
          }}
          title="Không tải được kết quả kiểm tra đầu vào"
          homeHref="/student"
          homeLabel="Về tổng quan"
        />
      ) : !result ? (
        <Empty className="border border-dashed border-border bg-surface/60 px-6 py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
              <Target size={22} aria-hidden />
            </EmptyMedia>
            <EmptyTitle className="font-heading text-base font-semibold text-foreground">
              Chưa có kết quả kiểm tra đầu vào
            </EmptyTitle>
            <EmptyDescription>
              Khi bạn hoàn thành bài kiểm tra đầu vào và được phép xem điểm, chẩn đoán năng lực sẽ hiển thị tại đây.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="sm" asChild>
              <Link href="/student/placement">Kiểm tra đầu vào</Link>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="flex flex-col gap-5">
          <Card className="border-border bg-surface">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base font-semibold">Điểm đầu vào theo kỹ năng</CardTitle>
                {estimatedHasFlag && <Badge variant="warning">Band ước lượng</Badge>}
              </div>
              <CardDescription>
                {estimatedHasFlag
                  ? "Đề kiểm tra rút gọn (dưới 40 câu): Band Listening/Reading được quy đổi theo tỷ lệ phần trăm chính xác (Band ước lượng)."
                  : "Kết quả quy đổi theo chuẩn 40 câu và điểm chấm trực tiếp từ giáo viên."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {bandCards.map((card) => (
                  <div
                    key={card.skill}
                    className="rounded-lg border border-border bg-bg-subtle/40 p-3"
                  >
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <span
                        aria-hidden
                        className="size-2 rounded-[2px]"
                        style={{ backgroundColor: SKILL_COLOR_VAR[card.skill] }}
                      />
                      <span>{card.label}</span>
                    </dt>
                    <dd className="mt-1 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                      {formatBand(card.band)}
                    </dd>
                    {card.isEstimate && (
                      <span className="mt-1 inline-block text-[11px] font-medium text-status-warning-foreground">
                        Band ước lượng
                      </span>
                    )}
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <PlacementGroupTypeChart stats={result.groupTypeStats} />

          <WeakAreasList result={result} />

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-primary-soft/50 p-4">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-foreground">
                Sẵn sàng xây dựng lộ trình cá nhân hóa
              </p>
              <p className="text-xs text-text-secondary">
                Hệ thống sẽ dùng kết quả đầu vào này để ưu tiên đúng dạng câu hỏi bạn còn yếu.
              </p>
            </div>
            <Button asChild>
              <Link href="/student/plan">
                <span>Lập kế hoạch học</span>
                <IconArrowRight data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function StudentPlacementResultPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-16">
          <Skeleton className="h-12 w-full rounded-lg" />
          <Skeleton className="h-44 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      }
    >
      <PlacementResultInner />
    </React.Suspense>
  )
}
