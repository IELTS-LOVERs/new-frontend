"use client"

import * as React from "react"
import Link from "next/link"
import { IconCrown, IconHistory, IconLock, IconPlayerPlay } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  getExamPartInfo,
  getPracticeQuestionTypeShortTags,
} from "@/features/practice/lib/practice-card-helpers"
import { resolveCustomBannerUrl } from "@/features/practice/lib/practice-cover"
import type { PracticeCatalogItem } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { cn } from "@/lib/utils"
import { PracticeItemMetadata } from "./practice-item-metadata"

export interface PracticeCardProps {
  item: PracticeCatalogItem
  isPremiumUser: boolean
  onStartPractice: (item: PracticeCatalogItem) => void
  onRequestUpgrade: () => void
  onOpenHistory?: (item: PracticeCatalogItem) => void
  headingLevel?: 3 | 4
}

export function PracticeCard({
  item,
  isPremiumUser,
  onStartPractice,
  onRequestUpgrade,
  onOpenHistory,
  headingLevel = 3,
}: PracticeCardProps) {
  const Heading = headingLevel === 4 ? "h4" : "h3"
  const isListening = item.skills.includes("listening")
  const isWriting =
    item.skills.includes("writing") &&
    !isListening &&
    !item.skills.includes("reading")
  const isSpeaking =
    item.skills.includes("speaking") &&
    !isListening &&
    !isWriting &&
    !item.skills.includes("reading")
  const primarySkill = isSpeaking
    ? "speaking"
    : isWriting
      ? "writing"
      : isListening
        ? "listening"
        : "reading"
  const badgeVariant = isSpeaking
    ? "categoryYellow"
    : isWriting
      ? "categoryOrange"
      : isListening
        ? "categoryBlue"
        : "categoryTeal"
  const partInfo = getExamPartInfo(item, primarySkill)
  const previewQuestions = isSpeaking ? (item.previewQuestions ?? []).slice(0, 3) : []
  const questionTags =
    previewQuestions.length > 0
      ? []
      : getPracticeQuestionTypeShortTags(item.questionTypes, 3)

  const customBannerUrl = resolveCustomBannerUrl(item.bannerUrl)
  const [failedBannerUrl, setFailedBannerUrl] = React.useState<string | null>(
    null
  )
  const hasBannerImage = Boolean(
    customBannerUrl && failedBannerUrl !== customBannerUrl
  )

  const collectionLabel = item.curriculum?.collectionName?.trim() || null
  const isLockedPremium = ENABLE_PREMIUM_TIERS && item.isPremium && !isPremiumUser
  const durationLabel = isSpeaking
    ? `${item.durationMinutes} phút`
    : isWriting
      ? `${item.durationMinutes} phút · ${Math.max(1, item.questionCount || (item.sections?.length ?? 1))} bài viết`
      : `${item.durationMinutes} phút · ${item.questionCount} câu`

  return (
    <article
      data-slot="practice-card"
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--elevation-card)] transition-all hover:border-border-strong hover:shadow-[var(--elevation-card-hover)]"
    >
      {/* 16:10 banner when bannerUrl exists; otherwise clean typographic header */}
      {hasBannerImage ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-bg-subtle">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={customBannerUrl!}
            alt={item.title}
            onError={() => setFailedBannerUrl(customBannerUrl)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
          <div className="absolute top-2.5 left-2.5 rounded-md bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm tabular-nums">
            {durationLabel}
          </div>
          <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5">
            <Badge variant={badgeVariant}>
              {partInfo.badgeLabel}
            </Badge>
          </div>
          {ENABLE_PREMIUM_TIERS && item.isPremium && (
            <div className="absolute top-2.5 right-2.5">
              <Badge variant="pending">
                <IconCrown aria-hidden />
                Nâng cao
              </Badge>
            </div>
          )}
        </div>
      ) : (
        <header
          data-slot="practice-editorial-cover"
          className="px-4 pt-3.5 pb-1"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Badge variant={badgeVariant}>
                {partInfo.badgeLabel}
              </Badge>
              {collectionLabel && (
                <span
                  className="truncate text-[11px] font-medium text-muted-foreground"
                  title={collectionLabel}
                >
                  {collectionLabel}
                </span>
              )}
            </div>
            <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
              {durationLabel}
            </span>
          </div>
          {ENABLE_PREMIUM_TIERS && item.isPremium && (
            <div className="mt-1.5">
              <Badge variant="pending">
                <IconCrown aria-hidden />
                Nâng cao
              </Badge>
            </div>
          )}
          <Heading
            className="mt-2 line-clamp-2 font-serif text-[15px] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary"
            title={item.title}
          >
            {item.title}
          </Heading>
        </header>
      )}

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between gap-2.5 px-4 pt-1.5 pb-3.5">
        <div className="flex flex-col gap-2">
          {hasBannerImage && (
            <div className="flex flex-col gap-0.5 pt-1">
              {collectionLabel && (
                <span className="truncate text-[11px] font-medium text-muted-foreground">
                  {collectionLabel}
                </span>
              )}
              <Heading
                className="line-clamp-2 font-serif text-[15px] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary"
                title={item.title}
              >
                {item.title}
              </Heading>
            </div>
          )}

          {previewQuestions.length > 0 && (
            <ul className="flex flex-col gap-1 text-xs text-text-secondary">
              {previewQuestions.map((qText, idx) => (
                <li key={`preview-${idx}`} className="flex items-start gap-1.5">
                  <span
                    aria-hidden
                    className="mt-1.5 size-1 shrink-0 rounded-full bg-muted-foreground/60"
                  />
                  <span className="line-clamp-2 leading-snug">{qText}</span>
                </li>
              ))}
            </ul>
          )}

          {questionTags.length > 0 && (
            <ul className="flex flex-col gap-0.5 text-xs text-text-secondary">
              {questionTags.map((tag) => (
                <li key={tag} className="flex items-center gap-1.5 truncate">
                  <span
                    aria-hidden
                    className="size-1 shrink-0 rounded-full bg-muted-foreground/50"
                  />
                  <span className="truncate">{tag}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <PracticeItemMetadata item={item} />
      </div>

      {/* Card Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-surface px-4 py-2.5">
        {item.progress.status === "completed" ? (
          <>
            {isWriting && item.progress.showScore !== false ? (
              <Badge
                variant={
                  item.progress.writingReviewStatus === "graded" &&
                  item.progress.latestWritingBand != null
                    ? "success"
                    : "pending"
                }
                withDot
                className="tabular-nums"
              >
                {item.progress.writingReviewStatus === "graded" &&
                item.progress.latestWritingBand != null
                  ? `Band ${item.progress.latestWritingBand.toFixed(1)}`
                  : "Chờ chấm"}
              </Badge>
            ) : (
              <Badge
                variant={item.progress.showScore === false ? "warning" : "success"}
                withDot
                className="tabular-nums"
                title={
                  item.progress.showScore !== false && item.progress.correctCount !== undefined
                    ? `Đúng ${item.progress.correctCount} · Sai ${item.progress.wrongCount ?? 0} · Bỏ trống ${item.progress.blankCount ?? 0}`
                    : undefined
                }
              >
                {item.progress.showScore === false
                  ? "Chưa công bố điểm"
                  : item.progress.correctCount !== undefined
                  ? `${item.progress.correctCount}/${
                      (item.progress.correctCount ?? 0) +
                      (item.progress.wrongCount ?? 0) +
                      (item.progress.blankCount ?? 0)
                    }`
                  : item.progress.rawScore !== undefined
                    ? `${item.progress.rawScore}/${
                        item.progress.totalPoints ??
                        item.totalPoints ??
                        item.questionCount
                      }`
                    : "Đã hoàn thành"}
              </Badge>
            )}
            <div className="flex items-center gap-1.5">
              {onOpenHistory && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onOpenHistory(item)}
                  aria-label="Lịch sử"
                >
                  <IconHistory data-icon="inline-start" aria-hidden />
                  <span>Lịch sử</span>
                </Button>
              )}
              {item.progress.attemptId && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/student/results/${item.progress.attemptId}`}>
                    Xem lại
                  </Link>
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  isLockedPremium ? onRequestUpgrade() : onStartPractice(item)
                }
              >
                Luyện lại
              </Button>
            </div>
          </>
        ) : item.progress.status === "in_progress" ? (
          <>
            <Badge variant="warning" withDot>
              Đang làm dở
            </Badge>
            <div className="flex items-center gap-1.5">
              {onOpenHistory && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onOpenHistory(item)}
                  aria-label="Lịch sử"
                >
                  <IconHistory data-icon="inline-start" aria-hidden />
                  <span>Lịch sử</span>
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={() => onStartPractice(item)}
              >
                <IconPlayerPlay data-icon="inline-start" aria-hidden />
                Tiếp tục
              </Button>
            </div>
          </>
        ) : isLockedPremium ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRequestUpgrade}
            className="w-full"
          >
            <IconLock data-icon="inline-start" aria-hidden />
            Mở khóa Tài khoản Nâng cao
          </Button>
        ) : (
          <div className="flex w-full items-center gap-1.5">
            {onOpenHistory && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenHistory(item)}
                aria-label="Lịch sử"
              >
                <IconHistory data-icon="inline-start" aria-hidden />
                <span>Lịch sử</span>
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => onStartPractice(item)}
              className={cn("flex-1")}
            >
              <IconPlayerPlay data-icon="inline-start" aria-hidden />
              Luyện ngay
            </Button>
          </div>
        )}
      </footer>
    </article>
  )
}
