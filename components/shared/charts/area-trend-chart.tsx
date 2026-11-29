"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export interface AreaTrendSeries {
  id: string
  label: string
  kpiValue: string | number
  delta?: string | null
  deltaTone?: "positive" | "negative" | "neutral"
  colorVar: string
  points: Array<number | null>
  labels?: string[]
  unit?: "band" | "percent"
}

export interface AreaTrendUnitOption {
  id: string
  label: string
}

export interface AreaTrendChartProps {
  series: AreaTrendSeries[]
  labels: string[]
  activeSeriesId?: string
  defaultSeriesId?: string
  onActiveSeriesChange?: (seriesId: string) => void
  targetValue?: number
  targetLabel?: string
  min?: number
  max?: number
  height?: number
  maxXTicks?: number
  valueFormatter?: (value: number, series: AreaTrendSeries) => string
  unitOptions?: AreaTrendUnitOption[]
  activeUnitId?: string
  onUnitChange?: (unitId: string) => void
  emptyMessage?: string
  emptyAction?: React.ReactNode
  className?: string
}

interface CoordPoint {
  index: number
  x: number
  y: number
  value: number
}

function buildMonotoneSegmentPaths(
  pts: CoordPoint[],
  baselineY: number
): { strokePath: string; areaPath: string } {
  if (pts.length === 0) {
    return { strokePath: "", areaPath: "" }
  }
  if (pts.length === 1) {
    const p = pts[0]
    return { strokePath: `M ${p.x.toFixed(2)} ${p.y.toFixed(2)}`, areaPath: "" }
  }
  if (pts.length === 2) {
    const [p0, p1] = pts
    const strokePath = `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`
    const areaPath = `${strokePath} L ${p1.x.toFixed(2)} ${baselineY.toFixed(2)} L ${p0.x.toFixed(2)} ${baselineY.toFixed(2)} Z`
    return { strokePath, areaPath }
  }

  const n = pts.length
  const dx: number[] = []
  const slopes: number[] = []

  for (let i = 0; i < n - 1; i++) {
    const h = Math.max(1e-6, pts[i + 1].x - pts[i].x)
    dx.push(h)
    slopes.push((pts[i + 1].y - pts[i].y) / h)
  }

  // Fritsch-Carlson / Steffen monotone tangents (zero overshoot)
  const tangents: number[] = new Array(n).fill(0)
  tangents[0] = slopes[0]
  tangents[n - 1] = slopes[n - 2]

  for (let i = 1; i < n - 1; i++) {
    const sPrev = slopes[i - 1]
    const sNext = slopes[i]
    if (sPrev * sNext <= 0) {
      tangents[i] = 0
    } else {
      const w1 = 2 * dx[i] + dx[i - 1]
      const w2 = dx[i] + 2 * dx[i - 1]
      tangents[i] = (w1 + w2) / (w1 / sPrev + w2 / sNext)
    }
  }

  const commands: string[] = [`M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`]
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[i]
    const p1 = pts[i + 1]
    const h = dx[i] / 3
    const cx1 = p0.x + h
    const cy1 = p0.y + tangents[i] * h
    const cx2 = p1.x - h
    const cy2 = p1.y - tangents[i + 1] * h
    commands.push(
      `C ${cx1.toFixed(2)} ${cy1.toFixed(2)}, ${cx2.toFixed(2)} ${cy2.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`
    )
  }

  const strokePath = commands.join(" ")
  const areaPath = `${strokePath} L ${pts[n - 1].x.toFixed(2)} ${baselineY.toFixed(2)} L ${pts[0].x.toFixed(2)} ${baselineY.toFixed(2)} Z`
  return { strokePath, areaPath }
}

function getVisibleTickIndices(total: number, maxTicks: number): number[] {
  if (total <= 0) return []
  const cap = Math.max(2, maxTicks)
  if (total <= cap) return Array.from({ length: total }, (_, i) => i)

  const step = Math.ceil((total - 1) / (cap - 1))
  const indices: number[] = []
  for (let i = 0; i < total - 1; i += step) {
    indices.push(i)
  }
  if (indices[indices.length - 1] !== total - 1) {
    // Drop penultimate tick if it crowds the final tick
    if (indices.length > 1 && total - 1 - indices[indices.length - 1] < Math.max(1, Math.floor(step / 2))) {
      indices.pop()
    }
    indices.push(total - 1)
  }
  return indices
}

export function AreaTrendChart({
  series,
  labels,
  activeSeriesId,
  defaultSeriesId,
  onActiveSeriesChange,
  targetValue,
  targetLabel,
  min = 4,
  max = 9,
  height: requestedHeight = 260,
  maxXTicks = 6,
  valueFormatter,
  unitOptions,
  activeUnitId,
  onUnitChange,
  emptyMessage = "Chưa có dữ liệu xu hướng.",
  emptyAction,
  className,
}: AreaTrendChartProps) {
  const rawId = React.useId()
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, "")
  const gradientId = `area-trend-grad-${safeId}`
  const ghostGradientId = `area-trend-ghost-grad-${safeId}`

  const [internalSeriesId, setInternalSeriesId] = React.useState<string>(
    defaultSeriesId ?? series[0]?.id ?? ""
  )
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null)

  const resolvedSeriesId = activeSeriesId ?? internalSeriesId
  const activeSeries =
    series.find((s) => s.id === resolvedSeriesId) ?? series[0] ?? null
  const activeLabels = React.useMemo(
    () => activeSeries?.labels ?? labels,
    [activeSeries, labels]
  )

  const handleSelectSeries = (id: string) => {
    setHoveredIndex(null)
    if (activeSeriesId === undefined) {
      setInternalSeriesId(id)
    }
    onActiveSeriesChange?.(id)
  }

  const canvasRef = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(680)

  React.useEffect(() => {
    if (!canvasRef.current || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width) setWidth(Math.round(entry.contentRect.width))
    })
    observer.observe(canvasRef.current)
    return () => observer.disconnect()
  }, [])

  const compact = width < 420
  const height = compact ? Math.min(requestedHeight, 200) : requestedHeight
  const axisFontSize = compact ? 12 : 11
  const padLeft = compact ? 42 : 36
  const padRight = 18
  const padTop = 18
  const padBottom = 26
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom
  const baselineY = padTop + innerH

  const range = Math.max(1e-6, max - min)
  const count = activeLabels.length
  const xAt = (i: number) =>
    count <= 1 ? padLeft + innerW / 2 : padLeft + (i / (count - 1)) * innerW
  const yAt = (v: number) => {
    const clamped = Math.min(max, Math.max(min, v))
    return padTop + innerH - ((clamped - min) / range) * innerH
  }

  const yTicks = React.useMemo(() => {
    const steps = 4
    return Array.from({ length: steps + 1 }, (_, i) => min + (range / steps) * i)
  }, [min, range])

  const longestLabel = Math.max(0, ...activeLabels.map((label) => label.length))
  const tickCapacity = Math.floor(innerW / Math.max(44, longestLabel * axisFontSize * 0.58 + 12))
  const visibleXTicks = getVisibleTickIndices(count, Math.min(maxXTicks, compact ? 3 : tickCapacity, tickCapacity))
  const maxTickChars = Math.max(5, Math.floor((innerW / 2 - 12) / (axisFontSize * 0.58)))

  const segments = React.useMemo(() => {
    if (!activeSeries) return []
    const runs: CoordPoint[][] = []
    let current: CoordPoint[] = []

    activeLabels.forEach((_label, i) => {
      const val = activeSeries.points[i]
      if (val === null || val === undefined || Number.isNaN(val)) {
        if (current.length > 0) runs.push(current)
        current = []
      } else {
        current.push({ index: i, x: xAt(i), y: yAt(val), value: val })
      }
    })
    if (current.length > 0) runs.push(current)

    return runs.map((pts) => ({
      pts,
      ...buildMonotoneSegmentPaths(pts, baselineY),
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSeries, activeLabels, min, max, height, width])

  const hasData =
    activeSeries !== null &&
    activeLabels.length > 0 &&
    activeLabels.some((_, i) => {
      const v = activeSeries.points[i]
      return v !== null && v !== undefined && !Number.isNaN(v)
    })

  const effectiveHoveredIndex =
    hasData && hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < count
      ? hoveredIndex
      : null

  const lastSegment = segments[segments.length - 1]
  const terminalPoint =
    lastSegment && lastSegment.pts.length > 0
      ? lastSegment.pts[lastSegment.pts.length - 1]
      : null

  const emptyIsPercent = activeSeries?.unit === "percent"
  const emptyMin = min
  const emptyMax = max
  const emptyRange = range
  const emptyYTicks = yTicks
  const emptyYAt = (v: number) => {
    const clamped = Math.min(emptyMax, Math.max(emptyMin, v))
    return padTop + innerH - ((clamped - emptyMin) / emptyRange) * innerH
  }
  const formatDefaultTargetLabel = (val: number) =>
    activeSeries?.unit === "percent"
      ? `Mục tiêu ${Math.round(val)}%`
      : `Mục tiêu ${val.toFixed(1)}`
  const emptyTargetValue =
    targetValue !== undefined && targetValue >= emptyMin && targetValue <= emptyMax
      ? targetValue
      : emptyIsPercent
        ? undefined
        : 7.0
  const emptyTargetText =
    emptyTargetValue !== undefined
      ? targetLabel ?? formatDefaultTargetLabel(emptyTargetValue)
      : undefined
  const resolvedTargetText =
    targetValue !== undefined && targetValue >= min && targetValue <= max
      ? targetLabel ?? formatDefaultTargetLabel(targetValue)
      : undefined
  const placeTargetLeft = React.useMemo(() => {
    if (!activeSeries || targetValue === undefined) return false
    const valid = activeLabels
      .map((_, i) => activeSeries.points[i])
      .filter((v): v is number => v !== null && v !== undefined && !Number.isNaN(v))
    if (valid.length < 2) return false
    const leftDist = Math.min(Math.abs(valid[0] - targetValue), Math.abs(valid[1] - targetValue))
    const rightDist = Math.min(
      Math.abs(valid[valid.length - 1] - targetValue),
      Math.abs(valid[valid.length - 2] - targetValue)
    )
    return leftDist > rightDist + 0.15
  }, [activeSeries, activeLabels, targetValue])
  const ghostSampleValues = React.useMemo(() => {
    const ratios = [0.16, 0.28, 0.34, 0.48, 0.54, 0.68]
    return ratios.map((r, i) => ({
      index: i,
      x: padLeft + (i / (ratios.length - 1)) * innerW,
      y: padTop + innerH - r * innerH,
      value: emptyMin + emptyRange * r,
    }))
  }, [emptyMin, emptyRange, padLeft, padTop, innerW, innerH])
  const ghostPaths = React.useMemo(
    () => buildMonotoneSegmentPaths(ghostSampleValues, baselineY),
    [ghostSampleValues, baselineY]
  )

  const formatPointValue = (val: number, s: AreaTrendSeries | null) => {
    if (valueFormatter && s) return valueFormatter(val, s)
    if (s?.unit === "percent") return `${Math.round(val)}%`
    return val.toFixed(1)
  }

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!hasData || count === 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    if (rect.width <= 0) return
    const svgX = ((e.clientX - rect.left) / rect.width) * width
    const ratio = (svgX - padLeft) / Math.max(1, innerW)
    const idx = Math.min(count - 1, Math.max(0, Math.round(ratio * Math.max(1, count - 1))))
    setHoveredIndex(idx)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasData || count === 0) return
    if (e.key === "ArrowRight") {
      e.preventDefault()
      setHoveredIndex((prev) =>
        prev === null ? 0 : Math.min(count - 1, prev + 1)
      )
    } else if (e.key === "ArrowLeft") {
      e.preventDefault()
      setHoveredIndex((prev) =>
        prev === null ? count - 1 : Math.max(0, prev - 1)
      )
    } else if (e.key === "Home") {
      e.preventDefault()
      setHoveredIndex(0)
    } else if (e.key === "End") {
      e.preventDefault()
      setHoveredIndex(count - 1)
    } else if (e.key === "Escape") {
      setHoveredIndex(null)
    }
  }

  const activePointValue =
    effectiveHoveredIndex !== null && activeSeries
      ? activeSeries.points[effectiveHoveredIndex] ?? null
      : null

  const rawTooltipLeftPct =
    effectiveHoveredIndex !== null && count > 1
      ? ((padLeft + (effectiveHoveredIndex / (count - 1)) * innerW) / width) * 100
      : 50
  const tooltipLeftPct = Math.min(96, Math.max(4, rawTooltipLeftPct))

  return (
    <div
      data-slot="area-trend-chart"
      className={cn(
        "overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]",
        className
      )}
    >
      {/* Welded KPI Header Tabs */}
      {series.length > 0 && (
        <div className="flex flex-col border-b border-border bg-surface sm:flex-row sm:items-stretch">
          <div
            role="tablist"
            aria-label="Chọn chỉ số biểu đồ"
            className="grid min-w-0 flex-1 grid-cols-2 divide-x divide-y divide-border md:flex md:divide-y-0 [&>*:last-child:nth-child(odd)]:col-span-2 md:[&>*:last-child:nth-child(odd)]:col-span-1"
          >
            {series.map((s) => {
              const isActive = activeSeries?.id === s.id
              const deltaVariant =
                s.deltaTone === "positive"
                  ? "success"
                  : s.deltaTone === "negative"
                    ? "warning"
                    : "neutral"

              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-series-id={s.id}
                  onClick={() => handleSelectSeries(s.id)}
                  className={cn(
                    "relative flex min-w-0 flex-1 flex-col items-start gap-1.5 px-4 py-3.5 text-left transition-colors duration-150 outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    isActive ? "bg-surface" : "bg-bg-subtle/35 hover:bg-item-hover/70"
                  )}
                >
                  <span className="flex max-w-full items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <span
                      className="size-2 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: s.colorVar }}
                      aria-hidden
                    />
                    <span className="truncate">{s.label}</span>
                  </span>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span
                      data-slot="stat-value"
                      className="font-sans text-[28px] leading-tight font-semibold tracking-[-0.03em] text-foreground tabular-nums"
                    >
                      {s.kpiValue}
                    </span>
                    {s.delta && (
                      <Badge
                        variant={deltaVariant}
                        className="px-1.5 py-0.5 font-sans text-[11px] font-semibold tracking-[-0.02em] leading-none tabular-nums"
                      >
                        {s.delta}
                      </Badge>
                    )}
                  </div>
                  <span
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left transition-[transform,opacity] duration-200 ease-out",
                      isActive ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
                    )}
                    style={{ backgroundColor: s.colorVar }}
                  />
                </button>
              )
            })}
          </div>

          {unitOptions && unitOptions.length > 0 && (
            <div className="flex items-center justify-end border-t border-border px-3 py-2 sm:border-t-0 sm:border-l">
              <div
                role="group"
                aria-label="Đơn vị hiển thị"
                className="inline-flex rounded-md bg-bg-subtle p-0.5"
              >
                {unitOptions.map((opt) => {
                  const selected = opt.id === activeUnitId
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onUnitChange?.(opt.id)}
                      className={cn(
                        "rounded-[5px] px-2.5 py-1 text-xs font-medium transition-colors",
                        selected
                          ? "bg-surface text-foreground shadow-2xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Chart Canvas */}
      <div
        ref={canvasRef}
        tabIndex={hasData ? 0 : undefined}
        role={hasData && activeSeries ? "img" : undefined}
        aria-label={
          hasData && activeSeries
            ? `Biểu đồ xu hướng ${activeSeries.label}`
            : undefined
        }
        onKeyDown={handleKeyDown}
        onBlur={() => setHoveredIndex(null)}
        className="relative p-3 outline-hidden sm:p-4 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        {!hasData || !activeSeries ? (
          <div
            data-slot="area-trend-empty"
            className="relative w-full overflow-hidden"
            style={{ height }}
          >
            <svg
              data-slot="area-trend-empty-ghost"
              viewBox={`0 0 ${width} ${height}`}
              width="100%"
              height={height}
              aria-hidden="true"
              preserveAspectRatio="none"
              className="block select-none"
            >
              <defs>
                <linearGradient id={ghostGradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={activeSeries?.colorVar ?? "var(--primary)"}
                    stopOpacity="0.07"
                  />
                  <stop
                    offset="100%"
                    stopColor={activeSeries?.colorVar ?? "var(--primary)"}
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>

              {emptyYTicks.map((v) => (
                <g key={v}>
                  <line
                    x1={padLeft}
                    x2={width - padRight}
                    y1={emptyYAt(v)}
                    y2={emptyYAt(v)}
                    stroke="var(--border)"
                    strokeOpacity={v === emptyMin ? 0.9 : 0.65}
                    strokeWidth={1}
                    strokeDasharray={v === emptyMin ? undefined : "2 3"}
                    vectorEffect="non-scaling-stroke"
                  />
                  <text
                    x={padLeft - 8}
                    y={emptyYAt(v) + 3}
                    textAnchor="end"
                    fontSize={axisFontSize}
                    fill="var(--text-muted)"
                    className="font-sans font-medium tabular-nums"
                  >
                    {formatPointValue(v, activeSeries)}
                  </text>
                </g>
              ))}

              {ghostPaths.areaPath && (
                <path d={ghostPaths.areaPath} fill={`url(#${ghostGradientId})`} />
              )}
              {ghostPaths.strokePath && (
                <path
                  d={ghostPaths.strokePath}
                  fill="none"
                  stroke={activeSeries?.colorVar ?? "var(--primary)"}
                  strokeOpacity={0.22}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              )}

              {emptyTargetValue !== undefined && emptyTargetText && (() => {
                const ty = emptyYAt(emptyTargetValue)
                const pillW = Math.max(64, emptyTargetText.length * 5.6 + 14)
                const pillH = 16
                const pillY = ty - pillH - 3 >= 2 ? ty - pillH - 3 : ty + 4
                return (
                  <g data-slot="area-trend-empty-target-badge">
                    <line
                      x1={padLeft}
                      x2={width - padRight}
                      y1={ty}
                      y2={ty}
                      stroke="var(--brand-accent)"
                      strokeOpacity={0.65}
                      strokeWidth={1.25}
                      strokeDasharray="5 4"
                      vectorEffect="non-scaling-stroke"
                    />
                    <rect
                      x={width - padRight - pillW}
                      y={pillY}
                      width={pillW}
                      height={pillH}
                      rx={4}
                      fill="var(--bg-surface)"
                      fillOpacity={0.94}
                      stroke="var(--brand-accent)"
                      strokeOpacity={0.18}
                      strokeWidth={1}
                      vectorEffect="non-scaling-stroke"
                    />
                    <text
                      x={width - padRight - 7}
                      y={pillY + 11.5}
                      textAnchor="end"
                      fontSize={10}
                      fill="var(--brand-accent)"
                      fillOpacity={0.9}
                      className="font-sans font-medium tabular-nums"
                    >
                      {emptyTargetText}
                    </text>
                  </g>
                )
              })()}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center">
              <div className="flex max-w-md flex-col items-center gap-2.5 rounded-lg border border-border/80 bg-surface/92 px-4 py-3 shadow-2xs backdrop-blur-[2px]">
                <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                  {emptyMessage}
                </p>
                {emptyAction && (
                  <div className="flex items-center justify-center">{emptyAction}</div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="relative w-full">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              width="100%"
              height={height}
              preserveAspectRatio="none"
              className="block w-full overflow-visible select-none"
              onPointerMove={handlePointerMove}
              onPointerLeave={() => setHoveredIndex(null)}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={activeSeries.colorVar} stopOpacity="0.16" />
                  <stop offset="100%" stopColor={activeSeries.colorVar} stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Horizontal gridlines + Y labels */}
              {yTicks.map((v) => (
                <g key={v}>
                  <line
                    x1={padLeft}
                    x2={width - padRight}
                    y1={yAt(v)}
                    y2={yAt(v)}
                    stroke="var(--border)"
                    strokeOpacity={v === min ? 0.9 : 0.7}
                    strokeWidth={1}
                    strokeDasharray={v === min ? undefined : "2 3"}
                    vectorEffect="non-scaling-stroke"
                  />
                  <text
                    x={padLeft - 8}
                    y={yAt(v) + 3}
                    textAnchor="end"
                    fontSize={axisFontSize}
                    fill="var(--text-muted)"
                    className="font-sans font-medium tabular-nums"
                  >
                    {formatPointValue(v, activeSeries)}
                  </text>
                </g>
              ))}

              {/* Target dashed line */}
              {targetValue !== undefined && targetValue >= min && targetValue <= max && (
                <line
                  x1={padLeft}
                  x2={width - padRight}
                  y1={yAt(targetValue)}
                  y2={yAt(targetValue)}
                  stroke="var(--brand-accent)"
                  strokeWidth={1.25}
                  strokeDasharray="5 4"
                  vectorEffect="non-scaling-stroke"
                />
              )}

              {/* Gradient fill + Monotone cubic curve */}
              {segments.map((seg, idx) => {
                const isIsolatedSinglePoint =
                  seg.pts.length === 1 && idx < segments.length - 1
                return (
                  <g key={idx}>
                    {seg.areaPath && (
                      <path
                        data-slot="area-trend-fill"
                        d={seg.areaPath}
                        fill={`url(#${gradientId})`}
                      />
                    )}
                    {seg.pts.length >= 2 ? (
                      <path
                        data-slot="area-trend-path"
                        d={seg.strokePath}
                        fill="none"
                        stroke={activeSeries.colorVar}
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    ) : (
                      isIsolatedSinglePoint && (
                        <circle
                          cx={seg.pts[0].x}
                          cy={seg.pts[0].y}
                          r={3.5}
                          fill={activeSeries.colorVar}
                        />
                      )
                    )}
                  </g>
                )
              })}

              {terminalPoint && (
                <g data-slot="area-trend-terminal-dot">
                  <circle
                    cx={terminalPoint.x}
                    cy={terminalPoint.y}
                    r={7}
                    fill={activeSeries.colorVar}
                    fillOpacity={0.16}
                  />
                  <circle
                    cx={terminalPoint.x}
                    cy={terminalPoint.y}
                    r={3.5}
                    fill={activeSeries.colorVar}
                    stroke="var(--bg-surface)"
                    strokeWidth={1.5}
                  />
                </g>
              )}

              {/* Target label pill rendered above curve with surface backdrop */}
              {targetValue !== undefined &&
                resolvedTargetText &&
                (() => {
                  const ty = yAt(targetValue)
                  const pillW = Math.max(64, resolvedTargetText.length * 5.6 + 14)
                  const pillH = 16
                  const pillX = placeTargetLeft ? padLeft + 6 : width - padRight - pillW
                  const pillY = ty - pillH - 3 >= 2 ? ty - pillH - 3 : ty + 4
                  return (
                    <g data-slot="area-trend-target-badge">
                      <rect
                        x={pillX}
                        y={pillY}
                        width={pillW}
                        height={pillH}
                        rx={4}
                        fill="var(--bg-surface)"
                        fillOpacity={0.94}
                        stroke="var(--brand-accent)"
                        strokeOpacity={0.22}
                        strokeWidth={1}
                        vectorEffect="non-scaling-stroke"
                      />
                      <text
                        x={placeTargetLeft ? pillX + 7 : pillX + pillW - 7}
                        y={pillY + 11.5}
                        textAnchor={placeTargetLeft ? "start" : "end"}
                        fontSize={10}
                        fill="var(--brand-accent)"
                        className="font-sans font-medium tabular-nums"
                      >
                        {resolvedTargetText}
                      </text>
                    </g>
                  )
                })()}

              {/* Smart X-axis ticks (<= maxXTicks) */}
              {visibleXTicks.map((idx) => (
                <text
                  key={idx}
                  data-slot="area-trend-xtick"
                  x={xAt(idx)}
                  y={height - 6}
                  textAnchor={
                    idx === 0
                      ? "start"
                      : idx === count - 1
                        ? "end"
                        : "middle"
                  }
                  fontSize={axisFontSize}
                  fill="var(--text-muted)"
                  className="font-sans font-medium tabular-nums"
                >
                  {activeLabels[idx].length > maxTickChars ? `${activeLabels[idx].slice(0, maxTickChars - 1)}…` : activeLabels[idx]}
                </text>
              ))}

              {/* Interactive 1px Crosshair + Active Point Ring */}
              {effectiveHoveredIndex !== null && (
                <g data-slot="area-trend-crosshair">
                  <line
                    x1={xAt(effectiveHoveredIndex)}
                    x2={xAt(effectiveHoveredIndex)}
                    y1={padTop}
                    y2={baselineY}
                    stroke="var(--border-strong)"
                    strokeOpacity={0.75}
                    strokeWidth={1}
                    strokeDasharray="3 3"
                    vectorEffect="non-scaling-stroke"
                  />
                  {activePointValue !== null && (
                    <circle
                      cx={xAt(effectiveHoveredIndex)}
                      cy={yAt(activePointValue)}
                      r={4.5}
                      fill="var(--bg-surface)"
                      stroke={activeSeries.colorVar}
                      strokeWidth={2.5}
                    />
                  )}
                </g>
              )}
            </svg>

            {/* Floating Tooltip Card */}
            {effectiveHoveredIndex !== null && (
              <div
                data-slot="area-trend-tooltip"
                role="status"
                className={cn(
                  "pointer-events-none absolute top-2 z-10 max-w-[min(16rem,95%)] rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-[var(--elevation-popover)]",
                  compact ? "-translate-x-1/2" : tooltipLeftPct > 55 ? "-translate-x-[calc(100%+10px)]" : "translate-x-[10px]"
                )}
                style={{ left: `${compact ? 50 : tooltipLeftPct}%` }}
              >
                <div className="font-sans text-[11px] font-medium text-muted-foreground tabular-nums">
                  {activeLabels[effectiveHoveredIndex]}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span
                    className="size-2 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: activeSeries.colorVar }}
                  />
                  <span className="text-muted-foreground">{activeSeries.label}:</span>
                  <span className="font-sans font-semibold tracking-[-0.03em] text-foreground tabular-nums">
                    {activePointValue !== null
                      ? formatPointValue(activePointValue, activeSeries)
                      : "—"}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
