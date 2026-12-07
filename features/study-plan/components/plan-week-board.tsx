"use client"

import * as React from "react"
import Link from "next/link"
import { IconArrowRight, IconClockHour4 } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { PlanProgressRing } from "@/features/study-plan/components/plan-progress-ring"
import { formatPlanGroupLabel, getSkillBadgeVariant } from "@/features/study-plan/lib/plan-labels"
import type { StudyPlanDto, StudyPlanItemProgressDto } from "@/lib/api/types"
import { SKILL_LABEL } from "@/lib/format"
import { cn } from "@/lib/utils"

interface PlanWeekBoardProps {
  plan: StudyPlanDto
  currentWeekIndex: number | null
  progress: StudyPlanItemProgressDto[]
}

export function PlanWeekBoard({
  plan,
  currentWeekIndex,
  progress,
}: PlanWeekBoardProps) {
  const [manualSelection, setManualSelection] = React.useState<{
    planId: string
    weekIndex: number
  } | null>(null)

  const selectedWeekIndex =
    manualSelection && manualSelection.planId === plan.id
      ? manualSelection.weekIndex
      : (currentWeekIndex ?? plan.weeks[0]?.index ?? 1)

  const progressMap = React.useMemo(() => {
    const map = new Map<string, number>()
    for (const p of progress) {
      map.set(p.itemId, p.completedCount)
    }
    return map
  }, [progress])

  const activeWeek =
    plan.weeks.find((w) => w.index === selectedWeekIndex) ?? plan.weeks[0] ?? null

  if (!activeWeek) {
    return null
  }

  let weekCompleted = 0
  let weekTarget = 0
  for (const item of activeWeek.items) {
    const done = progressMap.get(item.id) ?? item.completedCountSnapshot ?? 0
    weekCompleted += Math.min(done, item.targetCount)
    weekTarget += item.targetCount
  }

  return (
    <div className="space-y-4">
      <div
        className="flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Chọn tuần trong lộ trình"
      >
        {plan.weeks.map((week) => {
          const isSelected = week.index === activeWeek.index
          const isCurrent = week.index === currentWeekIndex
          return (
            <button
              key={week.index}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() =>
                setManualSelection({ planId: plan.id, weekIndex: week.index })
              }
              className={cn(
                "flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                isSelected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-text-secondary hover:bg-item-hover hover:text-foreground"
              )}
            >
              <span>{week.label}</span>
              {isCurrent && (
                <span
                  className={cn(
                    "rounded px-1 py-0 text-[10px]",
                    isSelected
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-primary-soft text-primary"
                  )}
                >
                  Hiện tại
                </span>
              )}
            </button>
          )
        })}
      </div>

      <Card className="border-border bg-surface">
        <CardHeader className="flex flex-col gap-4 border-b border-border/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="font-heading text-lg font-semibold">
                {activeWeek.label}
              </CardTitle>
              {activeWeek.index === currentWeekIndex && (
                <Badge variant="categoryBlue">Tuần hiện tại</Badge>
              )}
            </div>
            <CardDescription className="tabular-nums">
              Từ {activeWeek.startDate} đến {activeWeek.endDate} · Đối chiếu tự động từ bài làm thật của bạn
            </CardDescription>
          </div>
          <PlanProgressRing completed={weekCompleted} target={weekTarget} />
        </CardHeader>

        <CardContent className="pt-4">
          <ul className="divide-y divide-border rounded-lg border border-border">
            {activeWeek.items.map((item) => {
              const completedCount =
                progressMap.get(item.id) ?? item.completedCountSnapshot ?? 0
              const pct =
                item.targetCount > 0
                  ? Math.min(100, Math.round((completedCount / item.targetCount) * 100))
                  : 0
              const isFullMock = item.groupType === "full_mock"
              const hasFewerExams =
                !isFullMock && item.suggestedExamIds.length < item.targetCount

              return (
                <li
                  key={item.id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={getSkillBadgeVariant(item.skill)}>
                        {SKILL_LABEL[item.skill]}
                      </Badge>
                      <span className="text-sm font-semibold text-foreground">
                        {formatPlanGroupLabel(item)}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                        <IconClockHour4 className="size-3.5" aria-hidden />
                        {item.minutesEach} phút/bài
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-text-secondary">{item.reason}</p>

                    <div className="flex max-w-sm items-center gap-3">
                      <Progress value={pct} className="h-1.5 flex-1" />
                      <span className="text-xs font-semibold text-foreground tabular-nums">
                        {completedCount} / {item.targetCount}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
                    {isFullMock ? (
                      <Badge variant="pending">Nhờ giáo viên giao bài Mock</Badge>
                    ) : (
                      <>
                        {item.suggestedExamIds.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.suggestedExamIds.map((examId, idx) => (
                              <Button key={examId} size="sm" variant="outline" asChild>
                                <Link href={`/exam/start/practice/${examId}`}>
                                  <span>
                                    {item.suggestedExamIds.length > 1
                                      ? `Bắt đầu đề ${idx + 1}`
                                      : "Bắt đầu"}
                                  </span>
                                  <IconArrowRight data-icon="inline-end" aria-hidden />
                                </Link>
                              </Button>
                            ))}
                          </div>
                        )}
                        {hasFewerExams && (
                          <span className="text-[11px] text-muted-foreground">
                            Đang cập nhật thêm đề
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
