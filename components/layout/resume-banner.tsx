"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { IconClockHour4, IconPlayerPlay } from "@tabler/icons-react"
import { useMyAttemptsQuery } from "@/hooks/use-attempts"
import type { MyAttemptItem } from "@/lib/api/attempts"

function isUnexpiredInProgress(attempt: MyAttemptItem): boolean {
  if (attempt.status !== "in_progress") return false
  const expiresMs = new Date(attempt.expiresAt).getTime()
  return Number.isFinite(expiresMs) && expiresMs > Date.now()
}

export function ResumeBanner() {
  const pathname = usePathname()
  // `/student` overview already renders the dedicated `Đang làm dở` hero card at top of <main>.
  const isStudentSubRoute = pathname.startsWith("/student/")

  const attemptsQuery = useMyAttemptsQuery(
    { status: "in_progress", limit: 10 },
    isStudentSubRoute
  )

  const inProgress = (attemptsQuery.data?.items ?? []).find(isUnexpiredInProgress)

  if (!isStudentSubRoute || !inProgress) return null

  const exam = inProgress.exam as MyAttemptItem["exam"] | null | undefined
  const isPractice =
    inProgress.examKind === "practice" ||
    exam?.kind === "practice" ||
    inProgress.assignmentId == null
  const examTitle = exam?.title?.trim() ? exam.title : "Bài thi"
  const durationMinutes =
    typeof exam?.durationMinutes === "number" && exam.durationMinutes > 0
      ? exam.durationMinutes
      : null

  return (
    <div className="flex items-center justify-between gap-3 border-b border-primary/20 bg-primary/10 px-4 py-2 text-xs sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <IconClockHour4 className="size-4 shrink-0 text-primary" aria-hidden />
        <Badge variant="secondary" className="shrink-0 px-1.5 py-0 text-[11px]">
          {isPractice ? "Luyện tập" : "Bài thi được giao"}
        </Badge>
        <span className="truncate text-foreground">
          Bạn đang làm dở <span className="font-semibold">{examTitle}</span>
        </span>
        {durationMinutes !== null && (
          <span className="hidden font-mono font-semibold tabular-nums text-primary sm:inline">
            · {durationMinutes} phút
          </span>
        )}
      </div>
      <Button size="sm" variant="default" className="h-7 shrink-0 text-xs font-semibold" asChild>
        <Link href={`/exam/${inProgress.id}`}>
          <IconPlayerPlay data-icon="inline-start" aria-hidden />
          Tiếp tục
        </Link>
      </Button>
    </div>
  )
}
