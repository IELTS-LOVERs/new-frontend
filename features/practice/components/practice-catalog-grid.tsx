"use client"

import {
  IconBook,
  IconHeadphones,
  IconRefresh,
  IconSparkles,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { PracticeBookSection } from "@/features/practice/lib/practice-grouping"
import type { PracticeSkill } from "@/features/practice/lib/practice-skill"
import type { PracticeCatalogItem } from "@/lib/api/types"
import { PracticeCard } from "./practice-card"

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
  onRequestUpgrade,
  onRetry,
}: PracticeCatalogGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-border bg-card p-3 flex flex-col gap-3"
          >
            <Skeleton className="aspect-[16/10] w-full rounded-xl" />
            <Skeleton className="h-4 w-3/4 rounded-md" />
            <Skeleton className="h-3 w-1/2 rounded-md" />
          </div>
        ))}
      </div>
    )
  }

  if (catalogError) {
    return (
      <Card className="rounded-2xl border border-destructive/30 bg-card p-8 text-center flex flex-col items-center gap-3">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-destructive">
            Không tải được danh mục luyện tập
          </p>
          <p className="text-xs text-muted-foreground">{catalogError}</p>
        </div>
        {onRetry ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="rounded-xl text-xs font-semibold cursor-pointer"
          >
            <IconRefresh data-icon="inline-start" aria-hidden />
            Thử lại
          </Button>
        ) : null}
      </Card>
    )
  }

  if (activeSkill === "writing" && displayItems.length === 0) {
    return (
      <Card className="rounded-2xl border border-border bg-card p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
          <IconSparkles size={22} />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="font-heading text-base font-bold text-foreground">
            Chưa có bài luyện Writing nào
          </h3>
          <p className="text-xs text-muted-foreground">
            Giáo viên chưa xuất bản bài luyện Writing. Trong khi chờ, bạn có thể
            luyện tập <strong>Reading</strong> hoặc <strong>Listening</strong>.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button
            onClick={() => onSelectSkill("reading")}
            size="sm"
            className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold px-4 cursor-pointer"
          >
            <IconBook size={14} className="mr-1.5" />
            Luyện Reading ngay
          </Button>
          <Button
            onClick={() => onSelectSkill("listening")}
            variant="outline"
            size="sm"
            className="rounded-xl text-xs font-semibold px-4 cursor-pointer"
          >
            <IconHeadphones size={14} className="mr-1.5" />
            Luyện Listening ngay
          </Button>
        </div>
      </Card>
    )
  }

  if (displayItems.length === 0) {
    return (
      <Card className="rounded-2xl border border-border bg-card p-12 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground mb-1">
          <IconBook size={22} />
        </div>
        <p className="text-sm font-semibold text-foreground">
          Chưa có bài luyện tập nào trong mục này
        </p>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          Các bài luyện tập do giáo viên tạo và xuất bản sẽ tự động hiển thị tại
          đây.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={onResetFilters}
          className="text-xs rounded-xl mt-2 cursor-pointer"
        >
          Đặt lại bộ lọc
        </Button>
      </Card>
    )
  }

  if (bookSections) {
    return (
      <div className="space-y-7">
        {bookSections.map((section) => (
          <section key={section.group.key} className="space-y-3">
            <div className="flex items-center gap-2 border-b border-border pb-2">
              <h3 className="font-heading text-sm font-bold text-foreground">
                {section.group.key === "other"
                  ? section.group.label
                  : `Nhóm ${section.group.label}`}
              </h3>
              <Badge variant="outline" className="text-[10px] font-medium">
                {section.items.length} bài
              </Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {section.items.map((item) => (
                <PracticeCard
                  key={item.examId}
                  item={item}
                  isPremiumUser={isPremiumUser}
                  onRequestUpgrade={onRequestUpgrade}
                  headingLevel={4}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
      {sortedDisplayItems.map((item) => (
        <PracticeCard
          key={item.examId}
          item={item}
          isPremiumUser={isPremiumUser}
          onRequestUpgrade={onRequestUpgrade}
        />
      ))}
    </div>
  )
}
