"use client"

import { BookCheck, BookMarked, BookStack } from "kubai-icons-react"
import { QueryError } from "@/components/shared/query-states"
import { Skeleton } from "@/components/ui/skeleton"
import type { VocabularyStatsDto } from "@/lib/api/types"
import { cn } from "@/lib/utils"

export interface VocabularyMetricStripProps {
  stats?: VocabularyStatsDto
  isLoading?: boolean
  isError?: boolean
  error?: unknown
  onRetry?: () => void
  className?: string
}

export function VocabularyMetricStrip({
  stats,
  isLoading = false,
  isError = false,
  error,
  onRetry,
  className,
}: VocabularyMetricStripProps) {
  if (isLoading) {
    return (
      <div className={cn("grid grid-cols-1 gap-3 sm:grid-cols-3", className)}>
        <Skeleton className="h-24 rounded-lg" />
        <Skeleton className="h-24 rounded-lg" />
        <Skeleton className="h-24 rounded-lg" />
      </div>
    )
  }

  if (isError) {
    return (
      <QueryError
        error={error}
        fallbackMessage="Không tải được thống kê sổ từ vựng."
        onRetry={onRetry}
      />
    )
  }

  const total = stats?.total ?? 0
  const mastered = stats?.mastered ?? 0
  const dueToday = stats?.dueToday ?? 0
  const streakDays = stats?.streakDays ?? 0

  const tiles = [
    {
      label: "Đã lưu",
      value: total,
      hint: `${stats?.newCount ?? 0} từ mới · ${stats?.learning ?? 0} đang học`,
      icon: (
        <BookStack
          size={20}
          variant="soft"
          color="#1749B8"
          aria-hidden
          className="shrink-0"
        />
      ),
      accent: false,
    },
    {
      label: "Đã thuộc",
      value: mastered,
      hint:
        total > 0
          ? `${Math.round((mastered / total) * 100)}% tổng số từ`
          : "Khoảng ôn ≥ 21 ngày",
      icon: (
        <BookCheck
          size={20}
          variant="soft"
          color="#198100"
          aria-hidden
          className="shrink-0"
        />
      ),
      accent: false,
    },
    {
      label: "Cần ôn hôm nay",
      value: dueToday,
      hint:
        streakDays > 0
          ? `Chuỗi ôn liên tiếp: ${streakDays} ngày`
          : "Ôn mỗi ngày để giữ trí nhớ bền vững",
      icon: (
        <BookMarked
          size={20}
          variant="soft"
          color="#0284C7"
          aria-hidden
          className="shrink-0"
        />
      ),
      accent: dueToday > 0,
    },
  ]

  return (
    <dl
      data-slot="vocabulary-metric-strip"
      className={cn("grid grid-cols-1 gap-3 sm:grid-cols-3", className)}
    >
      {tiles.map((tile) => (
        <div
          key={tile.label}
          className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-surface p-4 shadow-[var(--elevation-card)]"
        >
          <div className="flex items-center justify-between gap-2">
            <dt className="text-xs font-medium text-muted-foreground">
              {tile.label}
            </dt>
            {tile.icon}
          </div>
          <dd
            className={cn(
              "font-sans text-2xl font-semibold tracking-[-0.03em] tabular-nums",
              tile.accent ? "text-primary" : "text-foreground"
            )}
          >
            {tile.value.toLocaleString("vi-VN")}
          </dd>
          <p className="text-xs text-muted-foreground tabular-nums">
            {tile.hint}
          </p>
        </div>
      ))}
    </dl>
  )
}
