"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconArrowLeft,
  IconCircleCheck,
  IconCloudUpload,
  IconCrown,
  IconEye,
  IconEyeOff,
  IconPlus,
  IconRefresh,
} from "@tabler/icons-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Flashcard } from "@/features/vocabulary/components/flashcard"
import { ReviewRatingBar } from "@/features/vocabulary/components/review-rating-bar"
import { ReviewSessionSummary } from "@/features/vocabulary/components/review-session-summary"
import { useReviewSession } from "@/features/vocabulary/hooks/use-review-session"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import type { SrsRatingQuality } from "@/lib/api/types"

export default function VocabularyReviewPage() {
  const session = useReviewSession({ initialLimit: 20 })
  const [flipped, setFlipped] = React.useState(false)
  const [hideImage, setHideImage] = React.useState(false)

  const handleRate = async (quality: SrsRatingQuality) => {
    setFlipped(false)
    await session.rate(quality)
  }

  const progressPct =
    session.totalCards > 0
      ? Math.round((session.completedCount / session.totalCards) * 100)
      : 0

  const isPremiumError =
    session.error instanceof ApiError &&
    session.error.code === "PREMIUM_REQUIRED"

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-surface text-foreground">
      {/* Top Bar */}
      <header className="sticky top-0 z-10 border-b border-border bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/student/vocabulary">
              <IconArrowLeft size={15} aria-hidden />
              <span>Sổ từ vựng</span>
            </Link>
          </Button>

          {session.totalCards > 0 && !session.isFinished && (
            <div className="flex flex-1 items-center justify-center gap-2.5 max-w-xs">
              <Progress value={progressPct} className="h-2 flex-1" />
              <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                {session.completedCount}/{session.totalCards}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            {session.pendingOfflineCount > 0 && (
              <Badge variant="warning" className="gap-1 tabular-nums">
                <IconCloudUpload size={13} aria-hidden />
                <span>Chờ đồng bộ ({session.pendingOfflineCount})</span>
              </Badge>
            )}
            {!session.isLoading &&
              !session.error &&
              !session.isEmptyQueue &&
              !session.isFinished &&
              Boolean(session.currentItem) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-pressed={hideImage}
                  onClick={() => setHideImage((v) => !v)}
                >
                  {hideImage ? (
                    <>
                      <IconEye size={13} aria-hidden />
                      <span>Hiện ảnh</span>
                    </>
                  ) : (
                    <>
                      <IconEyeOff size={13} aria-hidden />
                      <span>Ẩn ảnh</span>
                    </>
                  )}
                </Button>
              )}
          </div>
        </div>
      </header>

      {/* Main Session Area */}
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-6 px-4 py-8 sm:px-6">
        {session.isLoading ? (
          <div className="w-full space-y-4">
            <Skeleton className="h-[340px] w-full rounded-xl" />
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <Skeleton className="h-14 rounded-md" />
              <Skeleton className="h-14 rounded-md" />
              <Skeleton className="h-14 rounded-md" />
              <Skeleton className="h-14 rounded-md" />
            </div>
          </div>
        ) : isPremiumError ? (
          <Alert className="max-w-md border-[var(--pending-border)] bg-[var(--pending-bg)]">
            <IconCrown className="text-[var(--pending)]" aria-hidden />
            <AlertTitle>Tính năng dành cho Tài khoản Nâng cao</AlertTitle>
            <AlertDescription className="mt-2 flex flex-col gap-3 text-xs text-text-secondary">
              <span>
                Phiên ôn tập Flashcard SM-2 yêu cầu Tài khoản Nâng cao. Bạn vẫn
                có thể xem lại danh sách từ trong Sổ từ vựng.
              </span>
              <Button size="sm" variant="outline" asChild className="w-fit">
                <Link href="/student/vocabulary">Về Sổ từ vựng</Link>
              </Button>
            </AlertDescription>
          </Alert>
        ) : session.error ? (
          <Alert variant="destructive" className="max-w-md">
            <AlertTitle>Không tải được hàng đợi ôn tập</AlertTitle>
            <AlertDescription className="mt-2 flex flex-col gap-3 text-xs">
              <span>
                {formatApiError(
                  session.error,
                  "Không thể tải thẻ ôn tập. Vui lòng thử lại."
                )}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void session.reload()}
                className="w-fit"
              >
                <IconRefresh size={14} aria-hidden />
                <span>Thử lại</span>
              </Button>
            </AlertDescription>
          </Alert>
        ) : session.isEmptyQueue ? (
          <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-xl border border-border bg-surface p-8 text-center shadow-[var(--elevation-card)]">
            <div className="flex size-12 items-center justify-center rounded-xl bg-status-success-muted text-status-success-foreground">
              <IconCircleCheck size={28} aria-hidden />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-heading text-lg font-bold text-foreground">
                Hôm nay bạn đã ôn xong
              </h1>
              <p className="text-sm text-muted-foreground">
                Không còn thẻ nào đến hạn ôn tập lúc này. Hãy lưu thêm từ mới từ
                các bài luyện nhé.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {session.newRemaining > 0 && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void session.loadMoreNew(10)}
                >
                  <IconPlus size={15} aria-hidden />
                  <span>Ôn thêm 10 thẻ mới</span>
                </Button>
              )}
              <Button variant="outline" size="sm" asChild>
                <Link href="/student/vocabulary">Về Sổ từ vựng</Link>
              </Button>
            </div>
          </div>
        ) : session.isFinished ? (
          <ReviewSessionSummary
            summary={session.summary}
            newRemaining={session.newRemaining}
            isLoadingMore={session.isLoading}
            onLoadMoreNew={() => {
              setFlipped(false)
              void session.loadMoreNew(10)
            }}
          />
        ) : session.currentItem ? (
          <div className="flex w-full flex-col gap-5">
            <Flashcard
              item={session.currentItem}
              flipped={flipped}
              hideImage={hideImage}
              onToggleFlip={() => setFlipped((f) => !f)}
            />

            {!flipped ? (
              <div className="flex justify-center">
                <Button
                  type="button"
                  size="lg"
                  onClick={() => setFlipped(true)}
                  className="min-w-[200px]"
                >
                  Xem nghĩa (Space)
                </Button>
              </div>
            ) : (
              <ReviewRatingBar
                item={session.currentItem}
                isPending={session.isRating}
                onRate={(q) => void handleRate(q)}
              />
            )}
          </div>
        ) : null}
      </main>
    </div>
  )
}
