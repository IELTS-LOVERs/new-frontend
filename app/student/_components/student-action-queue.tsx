"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconBook,
  IconCalendar,
  IconChevronRight,
  IconClockHour4,
  IconPlayerPlay,
  IconSchool,
} from "@tabler/icons-react"
import { QueryError } from "@/components/shared/query-states"
import { StatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { MyAssignment } from "@/lib/api/types"
import { deadlineLabel, formatDateShort } from "@/lib/format"

export interface HeroInProgressItem {
  attemptId: string
  title: string
  durationMinutes: number
  isPractice: boolean
  isPlacement?: boolean
  className: string | null
  deadline: string | null
}

interface StudentActionQueueProps {
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  heroInProgress: HeroInProgressItem | null
  nextTodo: MyAssignment | undefined
  hasNoClasses: boolean
  upcoming: MyAssignment[]
  now?: number
  onStartAssignment: (assignment: MyAssignment) => void
  focus?: React.ReactNode
  afterHero?: React.ReactNode
}

function isWithin48Hours(deadline?: string | null, now = 0): boolean {
  if (!deadline) return false
  const ms = new Date(deadline).getTime() - now
  return Number.isFinite(ms) && ms >= 0 && ms <= 48 * 60 * 60 * 1000
}

export function StudentActionQueue({
  isLoading,
  isError,
  error,
  onRetry,
  heroInProgress,
  nextTodo,
  hasNoClasses,
  upcoming,
  now,
  onStartAssignment,
  focus,
  afterHero,
}: StudentActionQueueProps) {
  const [fallbackNow] = React.useState(Date.now)
  const effectiveNow = now ?? fallbackNow

  const prioritizedUpcoming = React.useMemo(() => {
    return [...upcoming]
      .filter((a) => {
        if (a.id === nextTodo?.id && !heroInProgress) return false
        if (a.deadline && new Date(a.deadline).getTime() < effectiveNow && a.submissionStatus !== "in_progress") return false
        if (!heroInProgress) return true
        if (a.attemptId && a.attemptId === heroInProgress.attemptId) return false
        return true
      })
      .sort((a, b) => {
        const aUrgent = isWithin48Hours(a.deadline, effectiveNow) ? 0 : 1
        const bUrgent = isWithin48Hours(b.deadline, effectiveNow) ? 0 : 1
        if (aUrgent !== bUrgent) return aUrgent - bUrgent
        if (!a.deadline) return 1
        if (!b.deadline) return -1
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
      })
      .slice(0, 5)
  }, [upcoming, heroInProgress, nextTodo, effectiveNow])

  return (
    <section aria-label="Đang làm dở và bài tập cần nộp" className="flex flex-col gap-4">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      {isLoading ? (
        <Skeleton className="h-28 w-full rounded-lg" />
      ) : isError ? (
        <QueryError
          fallbackMessage="Không tải được dữ liệu tổng quan."
          error={error}
          onRetry={onRetry}
        />
      ) : heroInProgress ? (
        <Card padding="default">
          <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status="in_progress" label="Đang làm dở" />
                <Badge variant="secondary" className="rounded-md text-[11px]">
                  {heroInProgress.isPlacement
                    ? "Kiểm tra đầu vào"
                    : heroInProgress.isPractice ? "Luyện tập" : "Bài thi được giao"}
                </Badge>
                {heroInProgress.durationMinutes > 0 && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                    <IconClockHour4 className="size-3.5" aria-hidden />
                    {heroInProgress.durationMinutes} phút làm bài
                  </span>
                )}
              </div>
              <h2 className="truncate font-heading text-lg font-semibold tracking-tight text-foreground">
                {heroInProgress.title}
              </h2>
              {!heroInProgress.isPlacement && (
                <p className="text-xs text-muted-foreground tabular-nums">
                {heroInProgress.isPractice
                  ? "Tự luyện tập theo lộ trình cá nhân"
                  : heroInProgress.className
                    ? `Lớp ${heroInProgress.className}`
                    : "Bài tập được giao trực tiếp"}
                {!heroInProgress.isPractice && heroInProgress.deadline
                  ? ` · ${deadlineLabel(heroInProgress.deadline)}`
                  : ""}
                </p>
              )}
            </div>

            <div className="shrink-0">
              <Button variant="default" className="w-full sm:w-auto" asChild>
                <Link href={`/exam/${heroInProgress.attemptId}`}>
                  <IconPlayerPlay data-icon="inline-start" aria-hidden />
                  <span>Tiếp tục làm bài</span>
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : nextTodo ? (
        <Card padding="default">
          <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status="info" label="Việc tiếp theo" />
                {nextTodo.deadline && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                    <IconClockHour4 className="size-3.5" aria-hidden />
                    {deadlineLabel(nextTodo.deadline)}
                  </span>
                )}
              </div>
              <h2 className="truncate font-heading text-lg font-semibold tracking-tight text-foreground">
                {nextTodo.examTitle}
              </h2>
              <p className="text-xs text-muted-foreground tabular-nums">
                {nextTodo.durationMinutes} phút
                {nextTodo.className ? ` · Lớp ${nextTodo.className}` : ""}
              </p>
            </div>

            <div className="shrink-0">
              <Button
                type="button"
                className="w-full sm:w-auto"
                onClick={() => onStartAssignment(nextTodo)}
              >
                <IconPlayerPlay data-icon="inline-start" aria-hidden />
                <span>Bắt đầu</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : hasNoClasses ? (
        <Card padding="default">
          <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="font-heading text-base font-semibold text-foreground sm:text-lg">
                Bạn chưa tham gia lớp học nào
              </h2>
              <p className="text-xs text-muted-foreground">
                Nhập mã lớp do giáo viên cung cấp để nhận bài tập và đề thi.
              </p>
            </div>

            <div className="shrink-0">
              <Button className="w-full sm:w-auto" asChild>
                <Link href="/student/classes">
                  <IconSchool data-icon="inline-start" aria-hidden />
                  <span>Tham gia lớp học</span>
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card padding="default">
          <CardContent className="flex flex-col gap-1">
            <h2 className="font-heading text-base font-semibold text-foreground sm:text-lg">
              Không còn bài tập nào cần làm
            </h2>
            <p className="text-xs text-muted-foreground">
              Bạn đã hoàn thành tất cả bài tập được giao. Bài mới sẽ hiện ở đây.
            </p>
            <Button size="sm" className="mt-2 self-start" asChild>
              <Link href="/student/practice">Luyện thêm một bài</Link>
            </Button>
          </CardContent>
        </Card>
      )}
      {focus}
      </div>
      {afterHero}

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-semibold text-foreground">
              Bài tập sắp đến hạn
            </h2>
            <p className="text-xs text-muted-foreground">
              Đang làm dở và các bài tập cần nộp trong 48 giờ tới
            </p>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/student/exams">
              <span>Xem tất cả</span>
              <IconChevronRight data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <Skeleton className="h-36 w-full rounded-lg" />
        ) : isError ? (
          <QueryError
            fallbackMessage="Không tải được danh sách bài tập sắp đến hạn."
            error={error}
            onRetry={onRetry}
          />
        ) : prioritizedUpcoming.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface p-6 text-center text-xs text-muted-foreground">
            {upcoming.length > 0
              ? "Không còn bài tập nào khác sắp đến hạn."
              : "Giáo viên chưa giao bài nào. Bài mới sẽ hiện ở đây."}
          </div>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
            {prioritizedUpcoming.map((assignment) => {
              const urgent48h = isWithin48Hours(assignment.deadline, effectiveNow)
              return (
                <div
                  key={assignment.id}
                  className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-item-hover sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium text-foreground">
                        {assignment.examTitle}
                      </span>
                      <Badge
                        variant="secondary"
                        className="rounded-md text-[11px] tabular-nums"
                      >
                        {assignment.durationMinutes} phút
                      </Badge>
                      {urgent48h && (
                        <Badge variant="warning" className="rounded-md text-[11px]">
                          Trong 48 giờ
                        </Badge>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {assignment.className ? `Lớp ${assignment.className}` : "Giao trực tiếp"}
                      {" · "}GV: {assignment.teacherName}
                    </p>
                    <div className="flex items-center gap-1 text-xs font-medium text-destructive tabular-nums">
                      <IconCalendar className="size-3.5 shrink-0" aria-hidden />
                      <span>
                        Hạn nộp: {formatDateShort(assignment.deadline)}
                        {assignment.deadline ? ` (${deadlineLabel(assignment.deadline)})` : ""}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {assignment.submissionStatus === "in_progress" && assignment.attemptId ? (
                      <Button size="sm" asChild>
                        <Link href={`/exam/${assignment.attemptId}`}>
                          <IconPlayerPlay data-icon="inline-start" aria-hidden />
                          <span>Tiếp tục làm bài</span>
                        </Link>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onStartAssignment(assignment)}
                      >
                        <IconBook data-icon="inline-start" aria-hidden />
                        <span>Bắt đầu thi</span>
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
