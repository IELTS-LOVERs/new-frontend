"use client"

import Link from "next/link"
import { IconCrown, IconLock, IconPlayerPlay } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import {
  getExamPartInfo,
  getPracticeQuestionTypeTags,
} from "@/features/practice/lib/practice-card-helpers"
import { PracticeCardCover } from "./practice-cover-artwork"
import type { PracticeCatalogItem } from "@/lib/api/types"

export interface PracticeCardProps {
  item: PracticeCatalogItem
  isPremiumUser: boolean
  onRequestUpgrade: () => void
}

export function PracticeCard({
  item,
  isPremiumUser,
  onRequestUpgrade,
}: PracticeCardProps) {
  const isListening = item.skills.includes("listening")
  const isReading = item.skills.includes("reading")
  const primarySkill = isListening ? "listening" : isReading ? "reading" : "writing"
  const partInfo = getExamPartInfo(item, primarySkill)
  const questionTags = getPracticeQuestionTypeTags(item.questionTypes, 3)

  return (
    <div className="group rounded-2xl overflow-hidden border border-border bg-card hover:border-primary/40 transition-colors flex flex-col relative">
      {/* Cover Photo / Deterministic SVG Artwork */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        <PracticeCardCover item={item} skill={primarySkill} />

        {/* Top Overlay Badge: Duration & Question count */}
        <div className="absolute top-2 left-2 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-white text-[10px] font-medium tracking-tight">
          <span>
            {item.durationMinutes} phút · {item.questionCount} câu
          </span>
        </div>

        {ENABLE_PREMIUM_TIERS && item.isPremium && (
          <div className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
            <IconCrown size={11} />
            <span>PRO</span>
          </div>
        )}

        {/* Bottom Overlay Chip: Passage / Part / Full Test */}
        <div className="absolute bottom-2 left-2">
          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-surface/90 dark:bg-card/90 backdrop-blur-xs text-foreground border border-border">
            {partInfo.badgeLabel}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
        <div className="space-y-2">
          {/* Title */}
          <h4
            className="font-heading text-xs font-bold text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors"
            title={item.title}
          >
            {item.curriculum?.collectionName
              ? `[${item.curriculum.collectionName}] - ${item.title}`
              : item.title}
          </h4>

          {/* Question Types List with Subtle Bullet Dots */}
          <div className="space-y-0.5 text-[11px] text-muted-foreground">
            {questionTags.map((qType) => (
              <div key={qType} className="flex items-center gap-1.5 truncate">
                <span className="w-1 h-1 rounded-full bg-muted-foreground/60 shrink-0" />
                <span className="truncate">{qType}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Card Footer Status / Actions */}
        <div className="pt-2 border-t border-border mt-2 flex items-center justify-between">
          {item.progress.status === "completed" ? (
            <div className="flex items-center justify-between w-full">
              <span
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 ring-1 ring-inset ring-black/5 dark:ring-white/10"
                title={
                  (item.questionCount ?? 0) === 0
                    ? "Bài viết — giáo viên chấm và nhận xét"
                    : item.progress.correctCount !== undefined
                      ? `Đúng ${item.progress.correctCount} · Sai ${item.progress.wrongCount ?? 0} · Bỏ trống ${item.progress.blankCount ?? 0}`
                      : undefined
                }
              >
                <span className="size-1.5 rounded-full bg-current" />
                {(item.questionCount ?? 0) === 0
                  ? "Đã nộp"
                  : item.progress.correctCount !== undefined
                    ? `${item.progress.correctCount}/${
                        (item.progress.correctCount ?? 0) +
                        (item.progress.wrongCount ?? 0) +
                        (item.progress.blankCount ?? 0)
                      }`
                    : item.progress.rawScore !== undefined
                      ? `${item.progress.rawScore}/${item.progress.totalPoints ?? item.totalPoints ?? item.questionCount}`
                      : "Đã làm"}
              </span>
              {item.progress.attemptId && (
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px] px-2.5 font-semibold rounded-lg border-border text-foreground hover:bg-muted"
                >
                  <Link href={`/student/results/${item.progress.attemptId}`}>
                    Xem lại
                  </Link>
                </Button>
              )}
            </div>
          ) : item.progress.status === "in_progress" ? (
            <div className="flex items-center justify-between w-full">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-orange-400 ring-1 ring-inset ring-black/5 dark:ring-white/10">
                <span className="size-1.5 rounded-full bg-current" />
                Đang làm dở
              </span>
              <Button
                asChild
                size="sm"
                className="h-7 text-[11px] px-3 font-semibold rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground"
              >
                <Link
                  href={
                    item.progress.attemptId
                      ? `/exam/${item.progress.attemptId}`
                      : `/exam/start/practice/${item.examId}`
                  }
                >
                  Tiếp tục
                </Link>
              </Button>
            </div>
          ) : !ENABLE_PREMIUM_TIERS ? (
            <Button
              asChild
              size="sm"
              className="w-full h-7 text-[11px] font-semibold rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground gap-1 cursor-pointer"
            >
              <Link href={`/exam/start/practice/${item.examId}`}>
                <IconPlayerPlay size={12} />
                <span>Làm bài ngay</span>
              </Link>
            </Button>
          ) : item.isPremium && !isPremiumUser ? (
            <Button
              type="button"
              size="sm"
              onClick={onRequestUpgrade}
              className="w-full h-7 text-[11px] font-semibold rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 gap-1 cursor-pointer"
            >
              <IconLock size={12} />
              <span>Mở khóa Premium</span>
            </Button>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 w-full">
              <Button
                asChild
                size="sm"
                variant="outline"
                className="h-7 px-2 text-[11px] font-semibold rounded-lg border-border hover:bg-muted gap-1"
              >
                <Link href={`/exam/start/practice/${item.examId}?mode=free`}>
                  <IconPlayerPlay size={11} />
                  <span>Luyện FREE</span>
                </Link>
              </Button>
              {isPremiumUser ? (
                <Button
                  asChild
                  size="sm"
                  className="h-7 px-2 text-[11px] font-semibold rounded-lg bg-primary hover:bg-primary-hover text-primary-foreground gap-1"
                >
                  <Link href={`/exam/start/practice/${item.examId}?mode=premium`}>
                    <IconCrown size={11} />
                    <span>Luyện Pro</span>
                  </Link>
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={onRequestUpgrade}
                  className="h-7 px-2 text-[11px] font-semibold rounded-lg bg-amber-500 hover:bg-amber-600 text-white gap-1 cursor-pointer"
                >
                  <IconCrown size={11} />
                  <span>Luyện Pro</span>
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
