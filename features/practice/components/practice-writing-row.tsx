"use client"

import Link from "next/link"
import { IconCrown, IconLock, IconPlayerPlay } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { PracticeItemMetadata } from "./practice-item-metadata"
import { Button } from "@/components/ui/button"
import {
  getExamPartInfo,
  getPracticeQuestionTypeShortTags,
} from "@/features/practice/lib/practice-card-helpers"
import type { PracticeCatalogItem } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { formatDateShort } from "@/lib/format"

export interface PracticeWritingRowProps {
  item: PracticeCatalogItem
  isPremiumUser: boolean
  onStartPractice: (item: PracticeCatalogItem) => void
  onRequestUpgrade: () => void
  headingLevel?: 3 | 4
}

export function PracticeWritingRow({
  item,
  isPremiumUser,
  onStartPractice,
  onRequestUpgrade,
  headingLevel = 3,
}: PracticeWritingRowProps) {
  const Heading = headingLevel === 4 ? "h4" : "h3"
  const partInfo = getExamPartInfo(item, "writing")
  const taskTags = getPracticeQuestionTypeShortTags(item.questionTypes, 3)
  const collectionLabel = item.curriculum?.collectionName?.trim() || null
  const isLockedPremium = ENABLE_PREMIUM_TIERS && item.isPremium && !isPremiumUser

  return (
    <article
      data-slot="practice-writing-row"
      className="group flex flex-col gap-3 overflow-hidden rounded-lg border border-border bg-surface p-4 shadow-[var(--elevation-card)] transition-all hover:border-border-strong hover:shadow-[var(--elevation-card-hover)] sm:flex-row sm:items-center sm:justify-between"
    >

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="categoryOrange">
            {partInfo.badgeLabel}
          </Badge>
          {collectionLabel && (
            <Badge variant="categoryOrange">
              {collectionLabel}
            </Badge>
          )}
          {ENABLE_PREMIUM_TIERS && item.isPremium && (
            <Badge variant="pending">
              <IconCrown aria-hidden />
              Nâng cao
            </Badge>
          )}
          {item.progress.status === "completed" ? (
            <Badge variant={item.progress.showScore === false || item.progress.writingReviewStatus === "pending" ? "warning" : "success"} withDot>
              {item.progress.showScore === false ? "Chưa công bố điểm" : item.progress.writingReviewStatus === "pending" ? "Chờ chấm Writing" : item.progress.latestWritingBand != null ? `Band ${item.progress.latestWritingBand.toFixed(1)}` : "Đã nộp"}
            </Badge>
          ) : item.progress.status === "in_progress" ? (
            <Badge variant="warning" withDot>
              Đang làm dở
            </Badge>
          ) : null}
        </div>

        <Heading
          className="line-clamp-1 font-serif text-base font-medium leading-snug text-foreground transition-colors group-hover:text-primary"
          title={item.title}
        >
          {item.title}
        </Heading>

        <PracticeItemMetadata item={item} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
          <span>{item.durationMinutes} phút</span>
          {taskTags.length > 0 && <span>· {taskTags.join(" · ")}</span>}
          {item.progress.lastSubmittedAt && (
            <span>· Nộp gần nhất {formatDateShort(item.progress.lastSubmittedAt)}</span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {item.progress.status === "completed" && item.progress.attemptId && (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/student/results/${item.progress.attemptId}`}>
              Xem lại
            </Link>
          </Button>
        )}

        {item.progress.status === "in_progress" ? (
          <Button type="button" size="sm" onClick={() => onStartPractice(item)}>
            <IconPlayerPlay data-icon="inline-start" aria-hidden />
            Tiếp tục
          </Button>
        ) : isLockedPremium ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRequestUpgrade}
          >
            <IconLock data-icon="inline-start" aria-hidden />
            Mở khóa Tài khoản Nâng cao
          </Button>
        ) : (
          <Button type="button" size="sm" onClick={() => onStartPractice(item)}>
            <IconPlayerPlay data-icon="inline-start" aria-hidden />
            {item.progress.status === "completed" ? "Luyện lại" : "Luyện ngay"}
          </Button>
        )}
      </div>
    </article>
  )
}
