"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ExamLobbyBody } from "@/features/exam-engine/components/exam-lobby-body"
import { usePracticeLobby } from "@/features/exam-engine/hooks/use-exam-lobby"
import {
  IconAlertTriangle,
  IconChevronLeft,
  IconRefresh,
} from "@tabler/icons-react"

function PracticeLobbyFallback() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="flex w-full max-w-3xl flex-col gap-5">
        <Skeleton className="h-8 w-64 rounded-md" />
        <Skeleton className="h-96 w-full rounded-lg" />
      </div>
    </div>
  )
}

export default function PracticeLobbyPage() {
  return (
    <React.Suspense fallback={<PracticeLobbyFallback />}>
      <PracticeLobbyInner />
    </React.Suspense>
  )
}

function PracticeLobbyInner() {
  const params = useParams<{ examId: string }>()
  const searchParams = useSearchParams()
  const rawMode = searchParams.get("mode")
  const initialPracticeMode =
    rawMode === "free" || rawMode === "premium" ? rawMode : undefined

  const lobby = usePracticeLobby({
    examId: params.examId,
    initialPracticeMode,
  })

  if (lobby.isLoading) {
    return <PracticeLobbyFallback />
  }

  if (lobby.errorMessage || !lobby.exam || !lobby.sectionSummary) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
        <Card className="w-full max-w-md border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 text-center">
            <IconAlertTriangle className="size-8 text-destructive" aria-hidden />
            <h1 className="font-heading text-base font-semibold text-foreground">
              Không thể mở bài luyện tập
            </h1>
            <p className="text-xs text-muted-foreground">
              {lobby.errorMessage ?? "Không có dữ liệu bài thi."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Button variant="default" size="sm" onClick={lobby.retryLoad}>
                <IconRefresh data-icon="inline-start" aria-hidden />
                <span>Thử lại</span>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href="/student/practice">Về danh mục luyện tập</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-12 max-w-4xl items-center justify-between px-4 sm:px-6">
          <BrandLogo size="sm" href="/student" />
          <Button variant="ghost" size="sm" asChild>
            <Link href="/student/practice">
              <IconChevronLeft data-icon="inline-start" aria-hidden />
              <span>Quay lại luyện tập</span>
            </Link>
          </Button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
        <Card padding="none" className="w-full max-w-3xl overflow-hidden">
          <ExamLobbyBody
            variant="page"
            mode="practice"
            exam={lobby.exam}
            sectionSummary={lobby.sectionSummary}
            soundCheck={lobby.soundCheck}
            isPending={lobby.isPending}
            onStart={() => void lobby.handleStart()}
            backHref="/student/practice"
            backLabel="Để sau"
            practiceState={{
              practiceMode: lobby.practiceMode,
              onPracticeModeChange: (mode) => {
                lobby.clearPremiumBlocked()
                lobby.setPracticeMode(mode)
              },
              timerMode: lobby.timerMode,
              onTimerModeChange: lobby.setTimerMode,
              customDurationMinutes: lobby.customDurationMinutes,
              onCustomDurationMinutesChange: lobby.setCustomDurationMinutes,
              premiumBlockedMessage: lobby.premiumBlockedMessage,
              onSwitchToFree: () => {
                lobby.clearPremiumBlocked()
                lobby.setPracticeMode("free")
              },
              activePracticeAttempt: lobby.activePracticeAttempt,
              conflictingAssignmentAttempt: lobby.conflictingAssignmentAttempt,
            }}
          />
        </Card>
      </main>
    </div>
  )
}
