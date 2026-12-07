"use client"

import Link from "next/link"
import { IconArrowRight } from "@tabler/icons-react"
import { QueryError } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { countMockAttempts, StudentProgressTrend } from "@/features/analytics/components/progress-trend-chart-card"
import type { SkillType, StudentDashboardStats, StudentProgressAnalytics } from "@/lib/api/types"
import { formatBand, SKILL_COLOR_VAR, SKILL_LABEL, SKILL_ORDER } from "@/lib/format"

interface StudentCompactProgressProps {
  progress: StudentProgressAnalytics | undefined
  dashboard?: StudentDashboardStats
  targetBand: number | null | undefined
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}

function resolveSkillSummary(
  skill: SkillType,
  progress: StudentProgressAnalytics,
  dashboard?: StudentDashboardStats
): { value: string; subtitle: string } {
  const rolling = progress.rollingMockBand ?? dashboard?.rollingMockBand

  if (skill === "speaking") {
    const speakingBand =
      rolling?.speaking ??
      (progress.speakingEvaluations?.length
        ? progress.speakingEvaluations[0]?.overallBand
        : null)
    if (speakingBand != null) {
      return { value: formatBand(speakingBand), subtitle: "Band Speaking" }
    }
    const hasSpeakingPractice =
      progress.points.some((p) => p.skills?.includes("speaking")) ||
      (progress.speakingEvaluations?.length ?? dashboard?.speakingEvaluationsCount ?? 0) > 0
    if (hasSpeakingPractice) {
      return { value: "Đã luyện Speaking", subtitle: "Tự luyện Speaking" }
    }
    return { value: "Chưa có điểm", subtitle: "Chưa có đánh giá" }
  }

  const bandValue = rolling?.[skill] ?? progress.latest[skill]
  if (bandValue != null) {
    return { value: formatBand(bandValue), subtitle: "Mock gần nhất" }
  }

  if (skill === "listening" && progress.practiceSummary?.listeningAccuracyPct != null) {
    return {
      value: `${progress.practiceSummary.listeningAccuracyPct}% đúng`,
      subtitle: "Tự luyện",
    }
  }
  if (skill === "reading" && progress.practiceSummary?.readingAccuracyPct != null) {
    return {
      value: `${progress.practiceSummary.readingAccuracyPct}% đúng`,
      subtitle: "Tự luyện",
    }
  }
  if (skill === "writing" && progress.points.some((p) => p.skills?.includes("writing"))) {
    return { value: "Đã luyện", subtitle: "Chờ chấm Writing" }
  }

  return { value: "—", subtitle: "Chưa có dữ liệu" }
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
  const singleSkill =
    rolling && current == null
      ? (["listening", "reading", "writing", "speaking"] as const).filter(
          (skill) => rolling[skill] != null
        )
      : []
  const onlySkill = singleSkill.length === 1 ? singleSkill[0] : undefined
  const singleSkillLabel = onlySkill ? SKILL_LABEL[onlySkill] : undefined

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        <StudentProgressTrend analytics={progress} targetBand={targetBand ?? null} />
      </div>
      <section className="min-w-0 rounded-lg border bg-surface lg:col-span-4">
        <div className="flex items-center justify-between gap-2 border-b p-3.5">
          <h2 className="text-sm font-semibold">Mục tiêu và nhịp tuần</h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/student/progress">
              Chi tiết <IconArrowRight data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
        </div>
        <div className="space-y-3 p-3.5">
          {countMockAttempts(progress) > 0 ? (
            <dl className="grid grid-cols-3 divide-x">
              {[
                {
                  label: "Mốc ban đầu",
                  value:
                    onlySkill && onlySkill !== "speaking"
                      ? progress.baselineBand?.[onlySkill]
                      : baseline,
                },
                { label: singleSkillLabel ?? "Phong độ", value: onlySkill ? rolling?.[onlySkill] : current },
                { label: "Mục tiêu", value: targetBand },
              ].map(({ label, value }) => (
                <div key={label} className="min-w-0 px-2 first:pl-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="text-xl font-semibold tracking-[-0.03em] tabular-nums">
                    {formatBand(value)}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <div className="text-sm text-muted-foreground">
              {targetBand != null && (
                <p className="font-semibold text-foreground tabular-nums">
                  Mục tiêu Band {formatBand(targetBand)}
                </p>
              )}
              {practice?.attemptsCount ? (
                <p className="tabular-nums">
                  {practice.questionsPracticed > 0
                    ? `Đã luyện ${practice.questionsPracticed} câu`
                    : "Đã luyện tập"}
                  {practice.accuracyPct != null ? ` · ${practice.accuracyPct}% đúng` : ""}
                </p>
              ) : (
                <p>Hoàn thành bài Mock đầu tiên để có mốc so sánh.</p>
              )}
            </div>
          )}

          {onlySkill && (
            <p className="text-xs text-muted-foreground">Mới tính trên {singleSkillLabel}.</p>
          )}
          {gap != null && current != null && (
            <Badge variant={gap > 0 ? "warning" : "success"}>
              {gap > 0 ? `Còn ${formatBand(gap)} Band` : "Đã đạt mục tiêu"}
            </Badge>
          )}

          <dl
            data-testid="four-skill-progress-strip"
            aria-label="Tiến độ 4 kỹ năng IELTS"
            className="grid grid-cols-2 gap-2 border-t pt-3"
          >
            {SKILL_ORDER.map((skill) => {
              const summary = resolveSkillSummary(skill, progress, dashboard)
              return (
                <div
                  key={skill}
                  className="min-w-0 rounded-md border border-border/80 bg-bg-subtle/40 px-2.5 py-2"
                >
                  <dt className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <span
                      aria-hidden
                      className="size-2 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: SKILL_COLOR_VAR[skill] }}
                    />
                    <span className="truncate">{SKILL_LABEL[skill]}</span>
                  </dt>
                  <dd className="mt-0.5 truncate text-sm font-semibold tracking-tight text-foreground tabular-nums">
                    {summary.value}
                  </dd>
                </div>
              )
            })}
          </dl>

          {practice && (
            <dl className="grid grid-cols-2 divide-x border-t pt-3">
              <div>
                <dt className="text-xs text-muted-foreground">Chuỗi tự luyện</dt>
                <dd className="font-semibold tabular-nums">{practice.streakDays} ngày</dd>
              </div>
              <div className="pl-3">
                <dt className="text-xs text-muted-foreground">Tự luyện trong 7 ngày qua</dt>
                <dd className="font-semibold tabular-nums">{practice.activeDaysLast7} ngày</dd>
              </div>
            </dl>
          )}
          {daysToExam != null &&
            daysToExam > 0 &&
            gap != null &&
            gap > 0 &&
            practice &&
            practice.activeDaysLast7 < 3 &&
            gap / Math.max(0.5, daysToExam / 30) > 0.5 && (
              <p className="text-xs text-status-warning-foreground">
                Để kịp mốc ngày thi, hãy tăng số ngày luyện trong tuần này.
              </p>
            )}
          {targetBand == null && (
            <Button variant="outline" size="sm" asChild>
              <Link href="/student/profile">Đặt Band mục tiêu</Link>
            </Button>
          )}
        </div>
      </section>
    </div>
  )
}
