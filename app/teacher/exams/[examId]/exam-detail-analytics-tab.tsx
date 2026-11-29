"use client"

import { EmptyState } from "@/components/shared/empty-state"
import { BarChart, SkillBarsChart } from "@/components/shared/charts"
import { StatCard } from "@/components/shared/stat-card"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { IconChecklist } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { SKILL_LABEL, formatBand } from "@/lib/format"
import type { ExamAnalytics } from "@/lib/api/types"

export interface ExamDetailAnalyticsTabProps {
  isLoading: boolean
  analytics?: ExamAnalytics
}

export function ExamDetailAnalyticsTab({
  isLoading,
  analytics,
}: ExamDetailAnalyticsTabProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    )
  }

  if (!analytics || analytics.attemptCount === 0) {
    return (
      <EmptyState
        icon={IconChecklist}
        title="Chưa có dữ liệu thống kê"
        description="Đề này chưa có lượt làm bài nào. Thống kê sẽ xuất hiện sau khi học sinh nộp bài."
      />
    )
  }

  const bestSection =
    analytics.sectionAccuracy.length > 0
      ? analytics.sectionAccuracy.reduce((a, b) => (a.accuracy > b.accuracy ? a : b))
      : null
  const hardestSection =
    analytics.sectionAccuracy.length > 0
      ? analytics.sectionAccuracy.reduce((a, b) => (a.accuracy < b.accuracy ? a : b))
      : null

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Tổng lượt nộp"
          value={analytics.attemptCount}
          hint="Từ tất cả các lớp"
        />
        <StatCard
          label="Điểm trung bình tổng"
          value={formatBand(analytics.averageBand)}
          hint="Phổ điểm bài thi"
          accent
        />
        <StatCard
          label="Tỷ lệ đúng cao nhất"
          value={bestSection ? `${bestSection.accuracy}%` : "—"}
          hint={bestSection ? bestSection.label : "Chưa có"}
          accent
        />
        <StatCard
          label="Phần khó nhất"
          value={hardestSection ? `${hardestSection.accuracy}%` : "—"}
          hint={hardestSection ? hardestSection.label : "Chưa có"}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border-border">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-heading text-sm font-bold">Phân bố điểm thi</CardTitle>
            <CardDescription className="text-xs">
              Số lượng học sinh theo từng dải band điểm
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <BarChart
              data={analytics.bandDistribution.map((b) => ({
                label: String(b.band),
                value: b.count,
              }))}
              formatter={(v) => `${v} hs`}
              height={220}
            />
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-heading text-sm font-bold">
              Tỷ lệ làm đúng theo phần thi
            </CardTitle>
            <CardDescription className="text-xs">
              Độ chính xác trung bình (%) của từng phần thi
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <SkillBarsChart
              max={100}
              showTargetDelta={false}
              formatter={(v) => (v === null ? "—" : `${v}%`)}
              items={analytics.sectionAccuracy.map((s, idx) => ({
                id: `${s.skill}-${idx}`,
                label: s.label,
                value: s.accuracy,
                colorVar: `var(--chart-${s.skill === "listening" ? 1 : s.skill === "reading" ? 2 : 3})`,
              }))}
            />
          </CardContent>
        </Card>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-heading text-sm font-bold text-foreground">
              Top 10 câu khó nhất (Ưu tiên chữa bài)
            </h3>
            <p className="text-xs text-muted-foreground">
              Những câu có tỷ lệ sai cao nhất toàn bộ bài thi kèm đáp án chuẩn để giáo viên chữa
              bài trọng tâm
            </p>
          </div>
          <Badge variant="outline" className="w-fit font-mono text-[11px] tabular-nums">
            {Math.min(10, analytics.hardestQuestions.length)} câu tiêu biểu
          </Badge>
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">#</TableHead>
                <TableHead>Nội dung câu hỏi</TableHead>
                <TableHead className="w-36">Kỹ năng &amp; Phần</TableHead>
                <TableHead className="w-32 text-center">Tỷ lệ sai</TableHead>
                <TableHead className="min-w-44">Đáp án chuẩn</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {analytics.hardestQuestions.slice(0, 10).map((q, i) => {
                const wrongRate = 100 - q.accuracy
                return (
                  <TableRow key={q.questionId}>
                    <TableCell className="text-center font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                      {i + 1}
                    </TableCell>
                    <TableCell className="max-w-md">
                      <div className="line-clamp-2 text-xs font-medium text-foreground">
                        <RichText text={q.prompt} />
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                        ID: {q.questionId}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant="outline" className="w-fit text-[10px] font-normal">
                          {SKILL_LABEL[q.skill]}
                        </Badge>
                        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                          {q.skill === "reading" ? `Passage ${q.part}` : `Part ${q.part}`}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span
                          className={cn(
                            "font-mono text-xs font-bold tabular-nums",
                            wrongRate >= 60
                              ? "text-destructive"
                              : wrongRate >= 45
                                ? "text-foreground"
                                : "text-muted-foreground"
                          )}
                        >
                          {wrongRate}%
                        </span>
                        <div className="h-1.5 w-16 overflow-hidden rounded-sm bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-sm",
                              wrongRate >= 60
                                ? "bg-destructive"
                                : wrongRate >= 45
                                  ? "bg-foreground"
                                  : "bg-primary"
                            )}
                            style={{ width: `${wrongRate}%` }}
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {q.acceptedAnswer ? (
                        <code className="rounded bg-muted px-2 py-1 font-mono text-xs font-semibold text-foreground">
                          {q.acceptedAnswer}
                        </code>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  )
}
