"use client"

import * as React from "react"
import { QueryError } from "@/components/shared/query-states"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  computeHeatmapGrid,
  formatDateDisplayVi,
  getDayOfWeekNameVi,
  getHeatmapCellClass,
  getHeatmapStatusDotClass,
  getHeatmapStatusLabel,
} from "@/features/practice/lib/practice-heatmap-helpers"
import type { PracticeHeatmapResponse } from "@/lib/api/types"
import { cn } from "@/lib/utils"

interface PracticeHeatmapProps {
  data?: PracticeHeatmapResponse
  isLoading?: boolean
  isError?: boolean
  error?: unknown
  onRetry?: () => void
}

export function PracticeHeatmap({
  data,
  isLoading,
  isError,
  error,
  onRetry,
}: PracticeHeatmapProps) {
  const days = React.useMemo(() => data?.days ?? [], [data?.days])
  const streak = data?.streak ?? { current: 0, longest: 0 }
  const hasAttemptTotals = days.every((day) => day.attemptsCount != null)

  const scrollRef = React.useRef<HTMLDivElement | null>(null)

  const { weeks, monthLabels, totalPractices, activeDays } = React.useMemo(
    () => computeHeatmapGrid(days),
    [days]
  )

  React.useEffect(() => {
    const el = scrollRef.current
    if (!el || isLoading || weeks.length === 0) return
    if (el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth
    }
  }, [isLoading, weeks.length])

  return (
    <section
      data-slot="practice-heatmap"
      className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-[var(--elevation-card)]"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
          Nhịp luyện tập
        </h2>
        <p className="text-xs text-muted-foreground">
          6 tháng gần nhất · Giờ Việt Nam
        </p>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,520px)_1fr] lg:items-start">
        <div className="order-2 min-w-0 lg:order-1">
          {isLoading ? (
            <Skeleton className="h-40 w-full rounded-lg" />
          ) : isError ? (
            <QueryError
              error={error}
              fallbackMessage="Không tải được dữ liệu nhịp luyện tập."
              onRetry={onRetry}
            />
          ) : days.length === 0 ? (
            <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-border bg-bg-subtle/40 text-xs text-muted-foreground">
              Chưa có dữ liệu luyện tập trong giai đoạn này.
            </div>
          ) : (
            <div
              ref={scrollRef}
              className="overflow-x-auto rounded-lg border border-border bg-bg-subtle/35 p-3.5 pb-2.5"
            >
              <div className="inline-block w-max min-w-full">
                <div className="mb-1.5 flex select-none items-center pl-8">
                  <div className="relative h-4 w-full text-[10px] text-muted-foreground tabular-nums">
                    {monthLabels.map((month, idx) => (
                      <span
                        key={idx}
                        className="absolute font-medium text-text-secondary"
                        style={{ left: `${month.weekIndex * 17}px` }}
                      >
                        {month.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-start gap-1.5">
                  <div className="grid w-6 shrink-0 grid-rows-7 gap-[4px] pr-1 text-right text-[10px] text-muted-foreground">
                    <div className="h-[13px] select-none leading-[13px] opacity-0">CN</div>
                    <div className="h-[13px] leading-[13px]">T2</div>
                    <div className="h-[13px] select-none leading-[13px] opacity-0">T3</div>
                    <div className="h-[13px] leading-[13px]">T4</div>
                    <div className="h-[13px] select-none leading-[13px] opacity-0">T5</div>
                    <div className="h-[13px] leading-[13px]">T6</div>
                    <div className="h-[13px] select-none leading-[13px] opacity-0">T7</div>
                  </div>

                  <TooltipProvider delayDuration={100}>
                    <div className="flex gap-[4px]">
                      {weeks.map((week, wIdx) => (
                        <div key={wIdx} className="grid grid-rows-7 gap-[4px]">
                          {week.map((day, dIdx) => {
                            if (!day) {
                              return (
                                <div
                                  key={dIdx}
                                  className="size-[13px] rounded-[2px] bg-transparent"
                                />
                              )
                            }

                            const dayName = getDayOfWeekNameVi(dIdx)
                            const formattedDate = formatDateDisplayVi(day.date)
                            const hasWriting = (day.writing ?? 0) > 0
                            const hasActivity = day.attemptsCount != null
                              ? day.attemptsCount > 0
                              : day.status !== "none" || hasWriting

                            return (
                              <Tooltip key={dIdx}>
                                <TooltipTrigger asChild>
                                  <button
                                    type="button"
                                    aria-label={`${dayName}, ${formattedDate}, ${hasActivity ? getHeatmapStatusLabel(day) : "Chưa luyện tập"}`}
                                    className={cn(
                                      "size-[13px] cursor-pointer rounded-[2px] transition-transform hover:z-20 hover:scale-125",
                                      getHeatmapCellClass(day)
                                    )}
                                  />
                                </TooltipTrigger>
                                <TooltipContent
                                  side="top"
                                  className="flex flex-col gap-1.5 rounded-lg border border-border bg-popover p-2.5 text-xs text-popover-foreground shadow-[var(--elevation-popover)]"
                                >
                                  <div className="flex items-center justify-between gap-3 border-b border-border pb-1 font-semibold text-foreground">
                                    <span>{dayName}</span>
                                    <span className="font-normal text-muted-foreground tabular-nums">
                                      {formattedDate}
                                    </span>
                                  </div>
                                  {hasActivity ? (
                                    <div className="flex flex-col gap-1 text-muted-foreground">
                                      <div className="flex items-center gap-1.5">
                                        <span
                                          className={cn(
                                            "size-2 shrink-0 rounded-[2px]",
                                            getHeatmapStatusDotClass(day)
                                          )}
                                        />
                                        <span className="font-medium text-foreground">
                                          {getHeatmapStatusLabel(day)}
                                        </span>
                                      </div>
                                      {day.attemptsCount != null && <p className="pl-3.5 text-[11px] tabular-nums">{day.attemptsCount} bài đã luyện</p>}
                                      <div className="flex flex-wrap items-center gap-2 pl-3.5 text-[11px] tabular-nums">
                                        {day.listening > 0 && <span>Nghe: {day.listening} bài</span>}
                                        {day.reading > 0 && <span>Đọc: {day.reading} bài</span>}
                                        {hasWriting && <span>Viết: {day.writing} bài</span>}
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="text-[11px] text-muted-foreground">
                                      Chưa có bài luyện tập nào
                                    </div>
                                  )}
                                </TooltipContent>
                              </Tooltip>
                            )
                          })}
                        </div>
                      ))}
                    </div>
                  </TooltipProvider>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="order-1 flex flex-col gap-4 lg:order-2 lg:border-l lg:border-border lg:pl-5">
          <div className="grid grid-cols-2 gap-x-5 gap-y-3">
            <Metric label="Chuỗi hiện tại" value={streak.current} suffix="ngày" />
            <Metric label="Kỷ lục chuỗi" value={streak.longest} suffix="ngày" />
            <Metric
              label="Ngày tích cực"
              value={`${activeDays}/${days.length}`}
              suffix="ngày"
            />
            <Metric label={hasAttemptTotals ? "Tổng bài đã luyện" : "Lượt theo kỹ năng"} value={totalPractices} suffix={hasAttemptTotals ? "bài" : "lượt"} />
          </div>

          <div className="flex flex-wrap items-center gap-3 select-none">
            <LegendSwatch className="border border-border bg-bg-subtle" label="Chưa làm" />
            <LegendSwatch className="bg-[var(--chart-2)]" label="Reading" />
            <LegendSwatch className="bg-[var(--chart-1)]" label="Listening" />
            <LegendSwatch className="bg-[var(--chart-3)]" label="Writing" />
            <LegendSwatch className="bg-[var(--brand-navy)]" label="Listening và Reading" />
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Mỗi ô là một ngày. Chọn ô để xem số lượt theo kỹ năng.
          </p>
        </div>
      </div>
    </section>
  )
}

function Metric({
  label,
  value,
  suffix,
}: {
  label: string
  value: number | string
  suffix: string
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold tracking-tight text-foreground tabular-nums">
        {value}
        <span className="ml-1 text-[11px] font-normal text-muted-foreground">
          {suffix}
        </span>
      </p>
    </div>
  )
}

function LegendSwatch({
  className,
  label,
}: {
  className: string
  label: string
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={cn("inline-block size-3 rounded-[2px]", className)} />
      <span className="text-[11px] text-muted-foreground">{label}</span>
    </div>
  )
}
