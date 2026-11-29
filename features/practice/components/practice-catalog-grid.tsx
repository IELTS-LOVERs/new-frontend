"use client"

import {
  IconAlertTriangle,
  IconBook,
  IconHeadphones,
  IconRefresh,
  IconSparkles,
} from "@tabler/icons-react"
import { EmptyState } from "@/components/shared/empty-state"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { PracticeBookSection } from "@/features/practice/lib/practice-grouping"
import type { PracticeSkill } from "@/features/practice/lib/practice-skill"
import type { PracticeCatalogItem } from "@/lib/api/types"
import { PracticeCard } from "./practice-card"
import { PracticeWritingRow } from "./practice-writing-row"

export interface PracticeCatalogGridProps {
  activeSkill: PracticeSkill
  isLoading: boolean
  catalogError: string | null
  displayItems: PracticeCatalogItem[]
  bookSections: Array<PracticeBookSection<PracticeCatalogItem>> | null
  sortedDisplayItems: PracticeCatalogItem[]
  isPremiumUser: boolean
  onSelectSkill: (skill: PracticeSkill) => void
  onResetFilters: () => void
  onStartPractice?: (item: PracticeCatalogItem) => void
  onRequestUpgrade: () => void
  onRetry?: () => void
}

export function PracticeCatalogGrid({
  activeSkill,
  isLoading,
  catalogError,
  displayItems,
  bookSections,
  sortedDisplayItems,
  isPremiumUser,
  onSelectSkill,
  onResetFilters,
  onStartPractice = () => {},
  onRequestUpgrade,
  onRetry,
}: PracticeCatalogGridProps) {
  if (isLoading) {
    if (activeSkill === "writing") {
      return (
        <div className="flex flex-col gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4"
            >
              <Skeleton className="h-4 w-32 rounded-md" />
              <Skeleton className="h-5 w-2/3 rounded-md" />
              <Skeleton className="h-3 w-40 rounded-md" />
            </div>
          ))}
        </div>
      )
    }

    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4"
          >
            <Skeleton className="h-5 w-24 rounded-md" />
            <Skeleton className="h-5 w-4/5 rounded-md" />
            <Skeleton className="h-4 w-2/3 rounded-md" />
            <Skeleton className="mt-2 h-8 w-full rounded-md" />
          </div>
        ))}
      </div>
    )
  }

  if (catalogError) {
    return (
      <Alert variant="destructive">
        <IconAlertTriangle aria-hidden />
        <AlertTitle>Không tải được danh mục luyện tập</AlertTitle>
        <AlertDescription className="flex flex-col gap-3">
          <span>{catalogError}</span>
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="w-fit"
            >
              <IconRefresh data-icon="inline-start" aria-hidden />
              Thử lại
            </Button>
          )}
        </AlertDescription>
      </Alert>
    )
  }

  if (activeSkill === "writing" && displayItems.length === 0) {
    return (
      <EmptyState
        icon={IconSparkles}
        title="Chưa có bài luyện Writing nào"
        description="Giáo viên chưa xuất bản bài luyện Writing phù hợp. Bạn có thể luyện tập Reading hoặc Listening trong lúc chờ."
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button type="button" size="sm" onClick={() => onSelectSkill("reading")}>
              <IconBook data-icon="inline-start" aria-hidden />
              Luyện Reading ngay
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onSelectSkill("listening")}
            >
              <IconHeadphones data-icon="inline-start" aria-hidden />
              Luyện Listening ngay
            </Button>
          </div>
        }
      />
    )
  }

  if (displayItems.length === 0) {
    return (
      <EmptyState
        icon={IconBook}
        title="Chưa có bài luyện tập nào phù hợp"
        description="Thử xóa bớt điều kiện lọc hoặc đổi từ khóa tìm kiếm để xem thêm bài luyện."
        action={
          <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
            Đặt lại bộ lọc
          </Button>
        }
      />
    )
  }

  if (activeSkill === "writing") {
    return (
      <div className="flex flex-col gap-3">
        {sortedDisplayItems.map((item) => (
          <PracticeWritingRow
            key={item.examId}
            item={item}
            isPremiumUser={isPremiumUser}
            onStartPractice={onStartPractice}
            onRequestUpgrade={onRequestUpgrade}
          />
        ))}
      </div>
    )
  }

  if (bookSections) {
    return (
      <div className="flex flex-col gap-7">
        {bookSections.map((section) => (
          <section key={section.group.key} className="flex flex-col gap-3">
            <div className="flex items-center gap-2 border-b border-border pb-2">
              <h2 className="font-heading text-sm font-semibold text-foreground">
                {section.group.key === "other"
                  ? section.group.label
                  : `Nhóm ${section.group.label}`}
              </h2>
              <Badge variant="outline" className="font-mono text-[11px] tabular-nums">
                {section.items.length} bài
              </Badge>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {section.items.map((item) => (
                <PracticeCard
                  key={item.examId}
                  item={item}
                  isPremiumUser={isPremiumUser}
                  onStartPractice={onStartPractice}
                  onRequestUpgrade={onRequestUpgrade}
                  headingLevel={3}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {sortedDisplayItems.map((item) => (
        <PracticeCard
          key={item.examId}
          item={item}
          isPremiumUser={isPremiumUser}
          onStartPractice={onStartPractice}
          onRequestUpgrade={onRequestUpgrade}
          headingLevel={3}
        />
      ))}
    </div>
  )
}
