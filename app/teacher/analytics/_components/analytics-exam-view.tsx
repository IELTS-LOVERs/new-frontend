"use client"

import { BarChart, SkillBarsChart } from "@/components/shared/charts"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { ExamAnalytics } from "@/lib/api/types"
import { SKILL_LABEL, formatBand } from "@/lib/format"
import { ItemDebrief } from "../../_components/item-debrief"

export interface AnalyticsExamViewProps {
  data: ExamAnalytics
}

export function AnalyticsExamView({ data }: AnalyticsExamViewProps) {
  const topHardestQuestions = data.hardestQuestions.slice(0, 5)
  const hardestQuestion = topHardestQuestions[0]
  const isPractice = data.examKind === "practice"
  const sectionAnswered = data.sectionAccuracy.length
  const practiceAccuracy = sectionAnswered ? Math.round(data.sectionAccuracy.reduce((sum, row) => sum + row.accuracy, 0) / sectionAnswered) : null
  const distribution = isPractice
    ? (data.practiceDistribution ?? []).map((bucket) => ({ label: bucket.bucket, value: bucket.count }))
    : data.bandDistribution.map((bucket) => ({ label: `Band ${bucket.band}`, value: bucket.count }))

  const kpis = [
    {
      id: "attempts",
      label: "Tổng lượt làm",
      value: String(data.attemptCount),
      colorVar: "var(--primary)",
    },
    {
      id: "average",
      label: isPractice ? "Độ chính xác TB" : "Band trung bình",
      value: isPractice ? (practiceAccuracy == null ? "—" : `${practiceAccuracy}%`) : data.attemptCount > 0 && data.averageBand > 0 ? formatBand(data.averageBand) : "—",
      colorVar: "var(--chart-1)",
    },
    {
      id: "hardest",
      label: "Câu khó nhất",
      value: hardestQuestion ? `${hardestQuestion.accuracy}%` : "—",
      colorVar: "var(--chart-3)",
    },
    {
      id: "skills",
      label: "Bỏ trống · Thời gian TB",
      value: `${data.avgBlankRatePct == null ? "—" : `${data.avgBlankRatePct}%`} · ${data.avgDurationSeconds == null ? "—" : `${Math.round(data.avgDurationSeconds / 60)} phút`}`,
      colorVar: "var(--chart-2)",
    },
  ]

  const sectionItems = data.sectionAccuracy.map((s, idx) => ({
    id: `${s.skill}-${idx}`,
    label: s.label,
    hint: SKILL_LABEL[s.skill],
    value: s.accuracy,
    colorVar: `var(--chart-${s.skill === "listening" ? 1 : s.skill === "reading" ? 2 : 3})`,
  }))

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left 8 cols: Welded KPI Header Tabs + Band Distribution Chart */}
        <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)] lg:col-span-8">
          <div className="grid grid-cols-2 divide-x divide-y divide-border border-b border-border sm:grid-cols-4 sm:divide-y-0">
            {kpis.map((kpi) => (
              <div
                key={kpi.id}
                className="flex flex-col gap-1.5 px-4 py-3.5"
              >
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span
                    className="size-2 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: kpi.colorVar }}
                    aria-hidden
                  />
                  <span className="truncate">{kpi.label}</span>
                </span>
                <span
                  data-slot="stat-value"
                  className="font-sans text-[28px] leading-tight font-semibold tracking-[-0.03em] text-foreground tabular-nums"
                >
                  {kpi.value}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 p-4">
            <div className="flex flex-col gap-0.5">
              <h2 className="font-heading text-sm font-semibold text-foreground">
                {isPractice ? "Phân bố độ chính xác" : "Phân bố band điểm"}
              </h2>
              <p className="text-xs text-muted-foreground">
                Số lượt làm theo từng khoảng kết quả
              </p>
            </div>
            {distribution.length === 0 ? (
              <p className="py-12 text-center text-xs text-muted-foreground">
                Chưa có dữ liệu phân bố band điểm.
              </p>
            ) : (
              <div data-slot="exam-band-distribution">
                <BarChart
                  data={distribution}
                  formatter={(v) => String(v)}
                  height={156}
                />
              </div>
            )}
          </div>
        </div>

        {/* Right 4 cols: Section Accuracy SkillBarsChart */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-sm">Tỷ lệ đúng theo từng phần</CardTitle>
            <CardDescription className="text-xs">
              Phần trăm câu trả lời đúng theo phần thi
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sectionItems.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
                Chưa có dữ liệu từng phần thi.
              </p>
            ) : (
              <SkillBarsChart
                items={sectionItems}
                max={100}
                showTargetDelta={false}
                labelWidthClassName="grid-cols-[8rem_1fr_auto] sm:grid-cols-[9.25rem_1fr_auto]"
                formatter={(v) => (v === null ? "—" : `${Math.round(v)}%`)}
              />
            )}
          </CardContent>
        </Card>
      </div>

      <ItemDebrief items={data.allQuestionsAnalysis ?? topHardestQuestions} title={data.allQuestionsAnalysis ? "Phân tích câu hỏi" : "Top 5 câu hỏi sai nhiều nhất"} />
    </div>
  )
}
