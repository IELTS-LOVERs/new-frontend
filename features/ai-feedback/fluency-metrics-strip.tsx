"use client"

import { AudioLines, Gauge, Pause } from "kubai-icons-react"
import type { FluencyMetrics } from "@/lib/api/types"
import { cn } from "@/lib/utils"

export interface FluencyMetricsStripProps {
  metrics: FluencyMetrics
  className?: string
}

export function FluencyMetricsStrip({ metrics, className }: FluencyMetricsStripProps) {
  const wpmOptimal = metrics.wpm >= 110 && metrics.wpm <= 160

  const tiles = [
    {
      label: "Tốc độ nói (WPM)",
      value: `${metrics.wpm}`,
      unit: "từ/phút",
      hint: wpmOptimal
        ? "Trong vùng tự nhiên (110–160)"
        : "Mốc tham khảo: 110–160 từ/phút",
      icon: (
        <Gauge
          size={20}
          variant="soft"
          color="#1749B8"
          aria-hidden
          className="shrink-0"
        />
      ),
    },
    {
      label: "Ngắt nghỉ dài (≥ 2s)",
      value: `${metrics.longPauses.length}`,
      unit: "lần",
      hint:
        metrics.longPauses.length === 0
          ? "Mạch nói liên tục tốt"
          : "Cố gắng giảm khoảng lặng ≥ 2 giây",
      icon: (
        <Pause
          size={20}
          variant="soft"
          color="#9A6700"
          aria-hidden
          className="shrink-0"
        />
      ),
    },
    {
      label: "Từ đệm / phút",
      value: metrics.fillersPerMinute.toFixed(1),
      unit: `(${metrics.fillers.total} lần)`,
      hint:
        metrics.fillers.total === 0
          ? "Không ghi nhận từ đệm (um/uh)"
          : "Hạn chế lặp lại từ đệm khi suy nghĩ",
      icon: (
        <AudioLines
          size={20}
          variant="soft"
          color="#0F766E"
          aria-hidden
          className="shrink-0"
        />
      ),
    },
  ]

  return (
    <dl
      data-slot="fluency-metrics-strip"
      className={cn("grid grid-cols-1 gap-3 sm:grid-cols-3", className)}
    >
      {tiles.map((tile) => (
        <div
          key={tile.label}
          className="flex flex-col justify-between gap-1.5 rounded-lg border border-border bg-surface p-3.5 shadow-[var(--elevation-card)]"
        >
          <div className="flex items-center justify-between gap-2">
            <dt className="text-xs font-medium text-muted-foreground">
              {tile.label}
            </dt>
            {tile.icon}
          </div>
          <dd className="flex items-baseline gap-1.5 font-sans text-2xl font-semibold tracking-[-0.03em] text-foreground tabular-nums">
            <span>{tile.value}</span>
            <span className="text-xs font-normal text-muted-foreground">
              {tile.unit}
            </span>
          </dd>
          <p className="text-[11px] text-muted-foreground tabular-nums">
            {tile.hint}
          </p>
        </div>
      ))}
    </dl>
  )
}
