"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { Target } from "kubai-icons-react"
import { IconArrowLeft } from "@tabler/icons-react"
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
import { usePlacementResultQuery } from "@/features/placement/hooks/use-placement"
import { formatBand, SKILL_COLOR_VAR, SKILL_LABEL } from "@/lib/format"

export default function TeacherPlacementResultPage() {
  const params = useParams<{ attemptId: string }>()
  const attemptId = params?.attemptId ?? ""

  const resultQuery = usePlacementResultQuery(attemptId, Boolean(attemptId))
  const result = resultQuery.data ?? null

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
          { label: "Tổng quan", href: "/teacher" },
          { label: "Test đầu vào", href: "/teacher/placement" },
          { label: "Kết quả đầu vào" },
        ]}
        title="Kết quả Test đầu vào của học viên"
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/teacher/placement">
              <IconArrowLeft data-icon="inline-start" aria-hidden />
              <span>Quay lại Test đầu vào</span>
            </Link>
          </Button>
        }
      />

      {resultQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      ) : resultQuery.isError ? (
        <ErrorBoundaryCard
          error={resultQuery.error}
          onRetry={() => void resultQuery.refetch()}
          title="Không tải được kết quả Test đầu vào"
          homeHref="/teacher/placement"
          homeLabel="Về Test đầu vào"
        />
      ) : !result ? (
        <Empty className="border border-dashed border-border bg-surface/60 px-6 py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
              <Target size={22} aria-hidden />
            </EmptyMedia>
            <EmptyTitle className="font-heading text-base font-semibold text-foreground">
              Chưa có kết quả Test đầu vào
            </EmptyTitle>
            <EmptyDescription>
              Học viên chưa nộp bài hoặc kết quả chẩn đoán chưa được tạo cho lượt làm bài này.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" size="sm" asChild>
              <Link href="/teacher/placement">Quay lại danh sách</Link>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="flex flex-col gap-5">
          <Card className="border-border bg-surface">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base font-semibold">
                  Điểm đầu vào theo kỹ năng
                </CardTitle>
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

          <WeakAreasList result={result} showPracticeLinks={false} />
        </div>
      )}
    </div>
  )
}
