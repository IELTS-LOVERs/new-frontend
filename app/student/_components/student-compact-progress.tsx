"use client"

import Link from "next/link"
import { IconArrowRight } from "@tabler/icons-react"
import { QueryError } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { countMockAttempts, StudentProgressTrend } from "@/features/analytics/components/progress-trend-chart-card"
import type { StudentDashboardStats, StudentProgressAnalytics } from "@/lib/api/types"
import { formatBand } from "@/lib/format"

interface StudentCompactProgressProps {
  progress: StudentProgressAnalytics | undefined
  dashboard?: StudentDashboardStats
  targetBand: number | null | undefined
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}

export function StudentCompactProgress({
  progress,
  dashboard,
  targetBand,
  isLoading,
  isError,
  error,
  onRetry,
}: StudentCompactProgressProps) {
  if (isLoading) {
    return (
      <div className="grid gap-4 lg:grid-cols-12">
        <Skeleton className="h-72 rounded-lg lg:col-span-8" />
        <Skeleton className="h-72 rounded-lg lg:col-span-4" />
      </div>
    )
  }

  if (isError) {
    return <QueryError fallbackMessage="Không tải được điểm số tiến độ." error={error} onRetry={onRetry} />
  }

  if (!progress) return null

  const rolling = progress.rollingMockBand ?? dashboard?.rollingMockBand
  const current = rolling ? rolling.overall : progress.latest.overall
  const baseline = progress.baselineBand?.overall ?? dashboard?.baselineBand?.overall
  const practice = dashboard?.practiceStats
  const gap = progress.gapToTarget ?? dashboard?.gapToTarget
  const daysToExam = dashboard?.daysToExam ?? progress.daysToExam
  const singleSkill = rolling && current == null ? (["listening", "reading", "writing"] as const).filter((skill) => rolling[skill] != null) : []
  const onlySkill = singleSkill.length === 1 ? singleSkill[0] : undefined
  const singleSkillLabel = onlySkill ? onlySkill[0].toUpperCase() + onlySkill.slice(1) : undefined

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        <StudentProgressTrend analytics={progress} targetBand={targetBand ?? null} />
      </div>
      <section className="min-w-0 rounded-lg border bg-surface lg:col-span-4">
        <div className="flex items-center justify-between gap-2 border-b p-3.5">
          <h2 className="text-sm font-semibold">Mục tiêu và nhịp tuần</h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/student/progress">Chi tiết <IconArrowRight data-icon="inline-end" aria-hidden /></Link>
          </Button>
        </div>
        <div className="space-y-3 p-3.5">
          {countMockAttempts(progress) > 0 ? (
            <dl className="grid grid-cols-3 divide-x">
              {[
                { label: "Mốc ban đầu", value: onlySkill ? progress.baselineBand?.[onlySkill] : baseline },
                { label: singleSkillLabel ?? "Phong độ", value: onlySkill ? rolling?.[onlySkill] : current },
                { label: "Mục tiêu", value: targetBand },
              ].map(({ label, value }) => (
                <div key={label} className="min-w-0 px-2 first:pl-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-xl font-semibold tracking-[-0.03em] tabular-nums">{formatBand(value)}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <div className="text-sm text-muted-foreground">
              {targetBand != null && <p className="font-semibold text-foreground tabular-nums">Mục tiêu Band {formatBand(targetBand)}</p>}
              {practice?.attemptsCount ? (
                <p className="tabular-nums">{practice.questionsPracticed > 0 ? `Đã luyện ${practice.questionsPracticed} câu` : "Đã luyện Writing"}{practice.accuracyPct != null ? ` · ${practice.accuracyPct}% đúng` : ""}</p>
              ) : <p>Hoàn thành bài Mock đầu tiên để có mốc so sánh.</p>}
            </div>
          )}
          {onlySkill && <p className="text-xs text-muted-foreground">Mới tính trên {singleSkillLabel}.</p>}
          {gap != null && current != null && <Badge variant={gap > 0 ? "warning" : "success"}>{gap > 0 ? `Còn ${formatBand(gap)} Band` : "Đã đạt mục tiêu"}</Badge>}
          {practice && (
            <dl className="grid grid-cols-2 divide-x border-t pt-3">
              <div><dt className="text-xs text-muted-foreground">Chuỗi tự luyện</dt><dd className="font-semibold tabular-nums">{practice.streakDays} ngày</dd></div>
              <div className="pl-3"><dt className="text-xs text-muted-foreground">Tự luyện trong 7 ngày qua</dt><dd className="font-semibold tabular-nums">{practice.activeDaysLast7} ngày</dd></div>
            </dl>
          )}
          {daysToExam != null && daysToExam > 0 && gap != null && gap > 0 && practice && practice.activeDaysLast7 < 3 && gap / Math.max(0.5, daysToExam / 30) > 0.5 && (
            <p className="text-xs text-status-warning-foreground">Để kịp mốc ngày thi, hãy tăng số ngày luyện trong tuần này.</p>
          )}
          {targetBand == null && <Button variant="outline" size="sm" asChild><Link href="/student/profile">Đặt Band mục tiêu</Link></Button>}
        </div>
      </section>
    </div>
  )
}
