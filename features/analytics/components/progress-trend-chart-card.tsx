"use client"

import * as React from "react"
import Link from "next/link"
import {
  AreaTrendChart,
  SkillBarsChart,
  type AreaTrendSeries,
  type SkillBarItem,
} from "@/components/shared/charts"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { IconBook } from "@tabler/icons-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { StudentProgressAnalytics } from "@/lib/api/types"
import { formatBand, formatDateShort } from "@/lib/format"

const bandSkills = ["overall", "listening", "reading", "writing", "speaking"] as const
const labelsBySkill = {
  overall: "Tổng điểm Band",
  listening: "Listening",
  reading: "Reading",
  writing: "Writing",
  speaking: "Speaking",
}
const formatPercent = (value: number) => `${Math.round(value)}%`
const units = [{ id: "band", label: "Band" }, { id: "percent", label: "% đúng" }]

export function countMockAttempts(analytics: StudentProgressAnalytics) {
  return analytics.rollingMockBand?.mockAttemptsCount ??
    analytics.points.filter((point) => point.examKind !== "practice" && point.scoringMode !== "raw").length
}

export function hasPracticeAttempts(analytics: StudentProgressAnalytics) {
  return Boolean(analytics.practiceSummary?.attemptsCount) ||
    analytics.points.some((point) => point.examKind === "practice" || point.scoringMode === "raw")
}

export function StudentProgressTrend({
  analytics,
  targetBand,
  isStudent = true,
  height = 240,
}: {
  analytics: StudentProgressAnalytics
  targetBand: number | null
  isStudent?: boolean
  height?: number
}) {
  const hasPractice = hasPracticeAttempts(analytics)
  const speaking = analytics.speakingEvaluations ?? []
  const mockCount = countMockAttempts(analytics)
  const hasBand = mockCount > 0 || speaking.length > 0
  const [preferredUnit, setPreferredUnit] = React.useState<string | null>(null)
  const unit = hasPractice && (!hasBand || preferredUnit === "percent") ? "percent" : "band"
  const score = analytics.rollingMockBand ?? { ...analytics.latest, speaking: null }
  const seriesData = unit === "percent"
    ? analytics.points.filter((point) => point.examKind === "practice" || point.scoringMode === "raw")
    : analytics.points.filter((point) => point.examKind !== "practice" && point.scoringMode !== "raw")
  const sortedSeriesData = [...seriesData].sort(
    (a, b) => new Date(a.submittedAt ?? 0).getTime() - new Date(b.submittedAt ?? 0).getTime()
  )
  const sortedSpeaking = [...speaking].sort(
    (a, b) => new Date(a.evaluatedAt ?? 0).getTime() - new Date(b.evaluatedAt ?? 0).getTime()
  )
  const mockLabels = sortedSeriesData.map((point) => formatDateShort(point.submittedAt).slice(0, 5))
  const speakingLabels = sortedSpeaking.map((row) => formatDateShort(row.evaluatedAt).slice(0, 5))
  const labels = mockLabels.length > 0 ? mockLabels : speakingLabels
  const activeSkills = bandSkills.filter((skill) => skill !== "speaking" || sortedSpeaking.length > 0)
  const series: AreaTrendSeries[] = unit === "percent" ? [{
    id: "practice",
    label: "Độ chính xác tự luyện",
    kpiValue: analytics.practiceSummary?.accuracyPct != null ? formatPercent(analytics.practiceSummary.accuracyPct) : "—",
    colorVar: "var(--chart-reading)",
    points: sortedSeriesData.map((point) => point.percentage ?? null),
    labels: mockLabels,
    unit: "percent",
  }] : activeSkills.map((skill) => ({
    id: skill,
    label: labelsBySkill[skill],
    kpiValue: formatBand(score[skill]),
    colorVar: `var(--chart-${skill})`,
    points: skill === "speaking"
      ? sortedSpeaking.map((row) => row.overallBand)
      : sortedSeriesData.map((point) => point[skill] ?? null),
    labels: skill === "speaking" ? speakingLabels : mockLabels,
    unit: "band",
  }))
  const bestInitialSeries = series.find((entry) => entry.points.some((point) => point != null))?.id

  if (!hasBand && !hasPractice) {
    return (
      <EmptyState
        icon={IconBook}
        title={isStudent ? "Làm bài đầu tiên để theo dõi tiến độ" : "Học viên chưa có bài làm được công bố điểm"}
        action={isStudent ? <Button size="sm" asChild><Link href="/student/practice">Làm bài đầu tiên</Link></Button> : undefined}
      />
    )
  }

  return (
    <div className="min-w-0 space-y-2">
      <AreaTrendChart
        key={unit}
        series={series}
        labels={labels}
        defaultSeriesId={bestInitialSeries}
        targetValue={unit === "band" ? targetBand ?? undefined : undefined}
        targetLabel={unit === "band" && targetBand != null ? `Mục tiêu ${formatBand(targetBand)}` : undefined}
        min={0}
        max={unit === "percent" ? 100 : 9}
        height={height}
        unitOptions={hasPractice && hasBand ? units : undefined}
        activeUnitId={unit}
        onUnitChange={setPreferredUnit}
        valueFormatter={unit === "percent" ? formatPercent : formatBand}
        emptyMessage={unit === "percent"
          ? "Kết quả Writing được ghi nhận sau khi giáo viên chấm. Tỷ lệ đúng chỉ áp dụng cho Listening và Reading."
          : "Chưa có dữ liệu điểm cho kỹ năng này."}
      />
      {isStudent && mockCount === 0 && hasPractice && (
        <Button variant="ghost" size="sm" asChild>
          <Link href="/student/exams?kind=mock">Làm một đề Mock để ước lượng Band</Link>
        </Button>
      )}
      {isStudent && mockCount === 1 && (
        <p className="px-1 text-xs text-muted-foreground">Hoàn thành thêm một đề Mock để thấy xu hướng phong độ.</p>
      )}
    </div>
  )
}

export function ProgressTrendChartCard({
  analytics,
  targetBand,
  isStudent,
}: {
  analytics: StudentProgressAnalytics
  targetBand: number | null
  isStudent?: boolean
}) {
  const percentSkills = countMockAttempts(analytics) === 0 && hasPracticeAttempts(analytics)
  const score = analytics.rollingMockBand ?? { ...analytics.latest, speaking: null }
  const skillItems: SkillBarItem[] = bandSkills
    .filter((skill) => skill !== "overall")
    .filter((skill) => skill !== "speaking" || Boolean(analytics.speakingEvaluations?.length))
    .filter((skill) => !percentSkills || skill === "listening" || skill === "reading")
    .map((skill) => ({
      id: skill,
      label: labelsBySkill[skill],
      value: percentSkills
        ? (skill === "listening" ? analytics.practiceSummary?.listeningAccuracyPct : analytics.practiceSummary?.readingAccuracyPct) ?? null
        : score[skill] ?? null,
      colorVar: `var(--chart-${skill})`,
    }))

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        <StudentProgressTrend analytics={analytics} targetBand={targetBand} isStudent={isStudent} height={252} />
      </div>
      <Card className="min-w-0 lg:col-span-4">
        <CardHeader>
          <CardTitle>Năng lực theo kỹ năng</CardTitle>
          <CardDescription>{percentSkills ? "Độ chính xác tự luyện" : "Phong độ của tối đa 3 bài Mock gần nhất"}</CardDescription>
        </CardHeader>
        <CardContent>
          <SkillBarsChart
            items={skillItems}
            max={percentSkills ? 100 : 9}
            targetBand={percentSkills ? 80 : targetBand ?? undefined}
            formatter={percentSkills ? (value) => value == null ? "—" : formatPercent(value) : undefined}
          />
        </CardContent>
      </Card>
    </div>
  )
}
