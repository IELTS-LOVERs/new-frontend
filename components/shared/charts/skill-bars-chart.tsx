import * as React from "react"
import { cn } from "@/lib/utils"

export interface SkillBarItem {
  id: string
  label: string
  value: number | null
  colorVar: string
  hint?: string
}

export interface SkillBarsChartProps {
  items: SkillBarItem[]
  targetBand?: number | null
  max?: number
  formatter?: (value: number | null) => string
  showTargetDelta?: boolean
  labelWidthClassName?: string
  className?: string
}

export function SkillBarsChart({
  items,
  targetBand,
  max = 9,
  formatter = (v) => (v === null ? "—" : v.toFixed(1)),
  showTargetDelta = true,
  labelWidthClassName,
  className,
}: SkillBarsChartProps) {
  const targetPct =
    targetBand !== null && targetBand !== undefined && max > 0
      ? Math.min(100, Math.max(0, (targetBand / max) * 100))
      : null

  return (
    <div data-slot="skill-bars-chart" className={cn("flex flex-col gap-3", className)}>
      {targetBand !== null && targetBand !== undefined && (
        <div className="flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground">
          <span className="inline-block h-3 w-0.5 bg-foreground/70" aria-hidden />
          <span className="font-sans font-semibold tracking-[-0.03em] tabular-nums">
            Mục tiêu {targetBand.toFixed(1)}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {items.map((item) => {
          const val = item.value
          const pct =
            val === null || val <= 0 || max <= 0
              ? 0
              : Math.min(100, Math.max(2, (val / max) * 100))

          const delta =
            showTargetDelta &&
            val !== null &&
            targetBand !== null &&
            targetBand !== undefined
              ? Number((val - targetBand).toFixed(1))
              : null

          return (
            <div
              key={item.id}
              data-skill-id={item.id}
              className={cn(
                "grid items-center gap-3",
                labelWidthClassName ?? "grid-cols-[6.75rem_1fr_auto] sm:grid-cols-[7.25rem_1fr_auto]"
              )}
            >
              <div className="min-w-0">
                <span className="block truncate text-xs font-medium text-text-secondary">
                  {item.label}
                </span>
                {item.hint && (
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {item.hint}
                  </span>
                )}
              </div>

              <div className="relative h-2.5 w-full overflow-visible rounded-sm bg-bg-subtle">
                <div
                  data-slot="skill-bar-fill"
                  className="h-full rounded-sm transition-[width] duration-300"
                  style={{ width: `${pct}%`, backgroundColor: item.colorVar }}
                />
                {targetPct !== null && (
                  <div
                    data-slot="skill-bar-target"
                    aria-hidden
                    className="pointer-events-none absolute -top-1 -bottom-1 w-px bg-foreground/70"
                    style={{ left: `${targetPct}%` }}
                  />
                )}
              </div>

              <div
                className={cn(
                  "flex items-baseline justify-end gap-1.5",
                  showTargetDelta && targetBand !== null && targetBand !== undefined
                    ? "min-w-[4.5rem]"
                    : "min-w-[2.75rem]"
                )}
              >
                <span className="font-sans text-xs font-semibold tracking-[-0.03em] text-foreground tabular-nums">
                  {formatter(val)}
                </span>
                {delta !== null && (
                  <span
                    className={cn(
                      "font-sans text-[11px] font-semibold tracking-[-0.03em] tabular-nums",
                      delta >= 0 ? "text-[var(--success)]" : "text-[var(--overdue)]"
                    )}
                  >
                    {delta >= 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)}
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
