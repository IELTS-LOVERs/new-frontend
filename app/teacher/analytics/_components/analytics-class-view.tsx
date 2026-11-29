"use client"

import Link from "next/link"
import { useState } from "react"
import { IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react"
import { BandBadge } from "@/components/shared/band-badge"
import {
  AreaTrendChart,
  BarChart,
  SkillBarsChart,
  type AreaTrendSeries,
} from "@/components/shared/charts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { ClassAnalytics, ClassRosterStudent, QuestionGroupType } from "@/lib/api/types"
import { formatBand, QUESTION_GROUP_TYPE_LABEL } from "@/lib/format"
import { AnalyticsClassRankingTable } from "./analytics-class-ranking-table"

export interface AnalyticsClassViewProps {
  analytics: ClassAnalytics
  ranking: ClassRosterStudent[]
  onOpenStudent: (student: ClassRosterStudent) => void
}

function computeBandDelta(
  value: number | null | undefined,
  target: number | undefined
): { delta: string | null; deltaTone: "positive" | "negative" | "neutral" } {
  if (
    value === null ||
    value === undefined ||
    Number.isNaN(value) ||
    target === undefined ||
    Number.isNaN(target)
  ) {
    return { delta: null, deltaTone: "neutral" }
  }
  const diff = Number((value - target).toFixed(1))
  if (diff > 0) return { delta: `+${diff.toFixed(1)}`, deltaTone: "positive" }
  if (diff < 0) return { delta: diff.toFixed(1), deltaTone: "negative" }
  return { delta: "0.0", deltaTone: "neutral" }
}

export function AnalyticsClassView({
  analytics,
  ranking,
  onOpenStudent,
}: AnalyticsClassViewProps) {
  const weeks = analytics.weeklySeries ?? []
  const assignments = analytics.assignmentSeries ?? []
  const [mode, setMode] = useState<"assignment" | "week">("assignment")
  const [unit, setUnit] = useState<"band" | "percent">("band")
  const [quadrant, setQuadrant] = useState<string | null>(null)
  const useWeeks = assignments.length === 0 || mode === "week"
  const labels = useWeeks ? weeks.map((row) => row.label) : assignments.map((row) => row.label)
  const target = analytics.targetBand ?? undefined
  const quadrants = analytics.studentQuadrants ?? []
  const quadrantMap = new Map(quadrants.map((row) => [row.studentId, row]))
  const roster = ranking
    .filter((row) => !quadrant || quadrantMap.get(row.id)?.quadrant === quadrant)
    .map((row) => ({ ...row, overall: quadrantMap.get(row.id)?.rollingBand ?? row.overall }))
  const trendSeries: AreaTrendSeries[] = unit === "percent"
    ? [{
      id: "practice", label: "Độ chính xác Practice", colorVar: "var(--chart-2)", unit: "percent",
      points: useWeeks ? weeks.map((row) => row.practiceAccuracyPct) : assignments.map((row) => row.meanPracticePct),
      kpiValue: "—",
    }, ...(!useWeeks ? [{
      id: "submitted", label: "Tỷ lệ nộp", colorVar: "var(--chart-1)", unit: "percent" as const,
      points: assignments.map((row) => row.submissionRatePct), kpiValue: "—",
    }] : [])]
    : [{
      id: "overall", label: "Band tổng TB", colorVar: "var(--primary)", unit: "band",
      points: useWeeks ? weeks.map((row) => row.mockMeanBand) : assignments.map((row) => row.meanBand),
      kpiValue: "—",
    }, ...(useWeeks ? [] : [
      { id: "listening", label: "Listening", colorVar: "var(--chart-1)", points: assignments.map((row) => row.listeningMean), kpiValue: "—" },
      { id: "reading", label: "Reading", colorVar: "var(--chart-2)", points: assignments.map((row) => row.readingMean), kpiValue: "—" },
      { id: "writing", label: "Writing", colorVar: "var(--chart-3)", points: assignments.map((row) => row.writingMean), kpiValue: "—" },
    ]), ...(useWeeks && weeks.some((row) => row.speakingMeanBand != null) ? [{
      id: "speaking", label: "Speaking", colorVar: "var(--chart-4)", points: weeks.map((row) => row.speakingMeanBand), kpiValue: "—",
    }] : [])]
  const series = trendSeries.map((row) => {
    const value = [...row.points].reverse().find((point) => point != null)
    return {
      ...row,
      kpiValue: value == null ? "—" : unit === "percent" ? `${Math.round(value)}%` : formatBand(value),
      ...(unit === "band" ? computeBandDelta(value, target) : {}),
    }
  })
  const groups = [
    ["exceeding", "Đạt mục tiêu · Nộp đều"],
    ["potential_discipline", "Đạt mục tiêu · Cần nộp đều"],
    ["needs_methodology", "Dưới mục tiêu · Nộp đều"],
    ["high_risk", "Dưới mục tiêu · Cần hỗ trợ"],
  ] as const

  const skillItems = [
    {
      id: "listening",
      label: "Listening",
      value: analytics.average.listening ?? null,
      colorVar: "var(--chart-1)",
    },
    {
      id: "reading",
      label: "Reading",
      value: analytics.average.reading ?? null,
      colorVar: "var(--chart-2)",
    },
    {
      id: "writing",
      label: "Writing",
      value: analytics.average.writing ?? null,
      colorVar: "var(--chart-3)",
    },
    {
      id: "overall",
      label: "Band tổng TB",
      value: analytics.average.overall ?? null,
      colorVar: "var(--primary)",
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      {/* Row 1: 8 cols AreaTrendChart (Welded KPI Header Tabs) + 4 cols SkillBarsChart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {assignments.length > 0 && weeks.length > 0 && (
            <div aria-label="Khoảng thời gian" className="mb-2 flex gap-1">
              <Button size="sm" variant={mode === "assignment" ? "outline" : "ghost"} aria-pressed={mode === "assignment"} onClick={() => setMode("assignment")}>Theo bài giao</Button>
              <Button size="sm" variant={mode === "week" ? "outline" : "ghost"} aria-pressed={mode === "week"} onClick={() => setMode("week")}>Theo tuần</Button>
            </div>
          )}
          <AreaTrendChart
            key={`${mode}-${unit}`}
            series={series}
            labels={labels}
            targetValue={unit === "band" ? target : undefined}
            targetLabel={unit === "band" && target != null ? `Mục tiêu lớp ${formatBand(target)}` : undefined}
            min={0}
            max={unit === "percent" ? 100 : 9}
            unitOptions={[{ id: "band", label: "Band" }, { id: "percent", label: "%" }]}
            activeUnitId={unit}
            onUnitChange={(value) => { if (value === "band" || value === "percent") setUnit(value) }}
            valueFormatter={(value) => unit === "percent" ? `${Math.round(value)}%` : formatBand(value)}
            height={232}
            emptyMessage="Chưa có điểm bài thi của học sinh trong lớp."
            emptyAction={
              <Button variant="default" size="sm" asChild className="font-medium">
                <Link href="/teacher/assignments?action=assign">
                  Giao đề thi cho lớp này →
                </Link>
              </Button>
            }
          />
        </div>

        <Card className="lg:col-span-4 lg:self-start">
          <CardHeader>
            <CardTitle className="text-sm">So sánh kỹ năng</CardTitle>
            <CardDescription className="text-xs">{analytics.className}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <SkillBarsChart
              items={skillItems}
              targetBand={target ?? null}
              max={9}
            />
            <div className="flex items-center gap-2 rounded-md border border-border bg-bg-subtle/60 px-3 py-2 text-xs">
              {analytics.needSupport.length > 0 ? (
                <>
                  <IconAlertTriangle
                    size={18}

                    className="shrink-0 text-status-warning-foreground"
                    aria-hidden
                  />
                  <span className="text-foreground tabular-nums">
                    <strong className="font-sans font-semibold tracking-[-0.03em] tabular-nums">
                      {analytics.needSupport.length}
                    </strong>{" "}
                    học sinh cần hỗ trợ thêm
                  </span>
                </>
              ) : (
                <>
                  <IconCircleCheck
                    size={18}

                    className="shrink-0 text-status-success-foreground"
                    aria-hidden
                  />
                  <span className="text-muted-foreground">
                    Chưa có học sinh nào dưới mục tiêu
                  </span>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {(analytics.bandHistogram?.length ?? 0) > 0 && (
          <section className="min-w-0 rounded-lg border p-4">
            <h2 className="mb-3 text-sm font-semibold">Phổ điểm Mock</h2>
            <BarChart height={138} formatter={String} data={analytics.bandHistogram!.map((bucket) => ({ label: bucket.bucket, value: bucket.count }))} />
          </section>
        )}
        {analytics.writingCriteriaAverage && (
          <section className="min-w-0 rounded-lg border p-4">
            <h2 className="mb-3 text-sm font-semibold">Tiêu chí Writing</h2>
            <SkillBarsChart max={9} showTargetDelta={false} items={[
              { id: "ta", label: "TA/TR", value: analytics.writingCriteriaAverage.taOrTr, colorVar: "var(--chart-1)" },
              { id: "cc", label: "CC", value: analytics.writingCriteriaAverage.cc, colorVar: "var(--chart-2)" },
              { id: "lr", label: "LR", value: analytics.writingCriteriaAverage.lr, colorVar: "var(--chart-3)" },
              { id: "gra", label: "GRA", value: analytics.writingCriteriaAverage.gra, colorVar: "var(--chart-4)" },
            ]} />
          </section>
        )}
      </div>

      {(analytics.groupTypeBottlenecks?.length ?? 0) > 0 && (
        <section className="min-w-0">
          <h2 className="border-b pb-2 text-sm font-semibold">Dạng câu hỏi cần luyện</h2>
          <ul className="divide-y">
            {analytics.groupTypeBottlenecks!.slice(0, 5).map((row) => (
              <li key={`${row.skill}-${row.groupType}`} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>{QUESTION_GROUP_TYPE_LABEL[row.groupType as QuestionGroupType] ?? row.groupType}</span>
                <Badge variant={row.accuracyPct < 60 ? "destructive" : "categoryGray"}>{row.accuracyPct}% đúng · {row.totalQuestions} câu</Badge>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Row 2: Conditional Actionable Need Support Strip */}
      {analytics.needSupport.length > 0 && (
        <section
          data-slot="analytics-need-support"
          aria-label="Học sinh cần hỗ trợ"
          className="flex flex-col gap-2.5 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)]/50 px-4 py-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <IconAlertTriangle
                size={18}

                className="shrink-0 text-status-warning-foreground"
                aria-hidden
              />
              <h2 className="text-sm font-semibold text-foreground">
                Học sinh cần hỗ trợ
              </h2>
              <Badge
                variant="warning"
                className="font-sans text-[11px] font-semibold tracking-[-0.03em] tabular-nums"
              >
                {analytics.needSupport.length}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Điểm trung bình thấp hơn mục tiêu lớp
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 border-t border-[var(--warning-border)]/60 pt-2.5 md:grid-cols-2 md:gap-x-4">
            {analytics.needSupport.map((s) => {
              const rosterStudent: ClassRosterStudent = ranking.find(
                (r) => r.id === s.studentId
              ) ?? {
                id: s.studentId,
                fullName: s.fullName,
                email: "",
                targetBand: null,
                attemptsCount: 0,
                overall: s.overall ?? null,
              }
              return (
                <div
                  key={s.studentId}
                  className="flex items-center justify-between gap-2 rounded-md border border-transparent bg-surface/65 px-2.5 py-1.5 transition-colors hover:border-[var(--warning-border)]/70 hover:bg-surface"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="truncate text-sm font-medium text-foreground">
                      {s.fullName}
                    </span>
                    <BandBadge value={s.overall} size="sm" className="shrink-0" />
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => onOpenStudent(rosterStudent)}
                    >
                      Xem nhanh
                    </Button>
                    <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-xs">
                      <Link href={`/teacher/students/${s.studentId}/progress`}>
                        Xem tiến độ
                      </Link>
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Row 3: Flat Student Ranking Table */}
      {quadrants.length > 0 && (
        <section className="space-y-2" aria-label="Phân nhóm học viên">
          <h2 className="text-sm font-semibold">Phong độ và tỷ lệ nộp đúng hạn</h2>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {groups.map(([id, label]) => (
              <Button key={id} type="button" size="sm" variant={quadrant === id ? "secondary" : "outline"} aria-pressed={quadrant === id}
                className="h-auto min-h-9 justify-between whitespace-normal text-start"
                onClick={() => setQuadrant(quadrant === id ? null : id)}>
                {label}
                <span className="tabular-nums">{quadrants.filter((row) => row.quadrant === id).length}</span>
              </Button>
            ))}
          </div>
        </section>
      )}
      <AnalyticsClassRankingTable ranking={roster} onOpenStudent={onOpenStudent} />
    </div>
  )
}
