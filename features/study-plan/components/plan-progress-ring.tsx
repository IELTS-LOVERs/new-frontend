"use client"

import { cn } from "@/lib/utils"

interface PlanProgressRingProps {
  completed: number
  target: number
  size?: number
  strokeWidth?: number
  className?: string
}

export function PlanProgressRing({
  completed,
  target,
  size = 88,
  strokeWidth = 8,
  className,
}: PlanProgressRingProps) {
  const safeTarget = Math.max(0, target)
  const safeCompleted = Math.max(0, Math.min(completed, safeTarget || completed))
  const percent = safeTarget > 0 ? Math.min(100, Math.round((safeCompleted / safeTarget) * 100)) : 0
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (percent / 100) * circumference

  return (
    <div
      className={cn("relative flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Tiến độ tuần: ${percent}% (${safeCompleted}/${safeTarget} bài)`}
    >
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--muted)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          className="transition-all duration-300"
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-base font-bold tracking-tight text-foreground tabular-nums">
          {percent}%
        </span>
        <span className="text-[10px] text-muted-foreground tabular-nums">
          {safeCompleted}/{safeTarget}
        </span>
      </div>
    </div>
  )
}
