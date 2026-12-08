"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconCheck,
  IconListTree,
  IconLock,
  IconPlayerPlay,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import type {
  CourseSyllabusChapterItem,
  CourseUnlockMode,
} from "@/lib/api/types/courses"
import { formatVideoTimestamp } from "@/lib/video-embed"
import { cn } from "@/lib/utils"

export interface CourseSyllabusSidebarProps {
  slug: string
  courseTitle: string
  progressPct: number
  completedLessonsCount: number
  totalLessonsCount?: number
  unlockMode: CourseUnlockMode
  chapters: CourseSyllabusChapterItem[]
  currentLessonId: string
  className?: string
}

function SyllabusTreeContent({
  slug,
  courseTitle,
  progressPct,
  completedLessonsCount,
  totalLessonsCount,
  unlockMode,
  chapters,
  currentLessonId,
  onNavigate,
}: CourseSyllabusSidebarProps & { onNavigate?: () => void }) {
  const computedTotal =
    totalLessonsCount ??
    chapters.reduce((sum, ch) => sum + ch.lessons.length, 0)

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex flex-col gap-2.5 border-b border-border p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-heading text-sm font-semibold text-foreground">
              {courseTitle}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {unlockMode === "sequential"
                ? "Chế độ học tuần tự"
                : "Mở tự do các bài học"}
            </p>
          </div>
          <Badge variant="info" className="shrink-0 font-mono tabular-nums">
            {progressPct}%
          </Badge>
        </div>

        <Progress value={progressPct} className="h-2" />

        <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
          <span>Tiến độ hoàn thành</span>
          <span className="font-medium text-foreground">
            {completedLessonsCount}/{computedTotal} bài học
          </span>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="flex flex-col divide-y divide-border">
          {chapters.map((chapter) => (
            <div key={chapter.id} className="flex flex-col">
              <div className="bg-bg-subtle/60 px-4 py-2.5">
                <h3 className="font-heading text-xs font-semibold text-foreground">
                  {chapter.title}
                </h3>
              </div>

              <div className="flex flex-col divide-y divide-border/60">
                {chapter.lessons.map((lesson) => {
                  const isCurrent = lesson.id === currentLessonId

                  if (lesson.isLocked) {
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        disabled
                        aria-label={`${lesson.title} (Bị khóa)`}
                        className="flex w-full items-start gap-2.5 px-4 py-3 text-left opacity-60 cursor-not-allowed"
                      >
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground">
                          <IconLock size={12} aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-muted-foreground">
                            {lesson.title}
                          </p>
                          {lesson.durationSec ? (
                            <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground tabular-nums">
                              {formatVideoTimestamp(lesson.durationSec)}
                            </span>
                          ) : null}
                        </div>
                      </button>
                    )
                  }

                  return (
                    <Link
                      key={lesson.id}
                      href={`/student/courses/${slug}/learn/${lesson.id}`}
                      onClick={() => onNavigate?.()}
                      aria-current={isCurrent ? "page" : undefined}
                      className={cn(
                        "flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-surface-hover",
                        isCurrent && "bg-primary-soft/60"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                          lesson.isCompleted
                            ? "border-[var(--success)] bg-[var(--success-bg)] text-[var(--success)]"
                            : isCurrent
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-surface text-muted-foreground"
                        )}
                      >
                        {lesson.isCompleted ? (
                          <IconCheck size={12} aria-hidden />
                        ) : (
                          <IconPlayerPlay size={11} aria-hidden />
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              "text-xs leading-snug",
                              isCurrent
                                ? "font-semibold text-primary"
                                : "font-medium text-foreground"
                            )}
                          >
                            {lesson.title}
                          </span>
                          {lesson.isFreePreview && (
                            <Badge variant="categoryTeal" className="px-1.5 py-0 text-[10px]">
                              Học thử
                            </Badge>
                          )}
                        </div>
                        {lesson.durationSec ? (
                          <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground tabular-nums">
                            {formatVideoTimestamp(lesson.durationSec)}
                          </span>
                        ) : null}
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}

export function CourseSyllabusSidebar(
  props: CourseSyllabusSidebarProps & { mode?: "mobile" | "desktop" | "both" }
) {
  const mode = props.mode ?? "both"
  const [drawerOpen, setDrawerOpen] = React.useState(false)

  return (
    <>
      {/* Mobile Collapsible Drawer (< lg) */}
      {mode !== "desktop" && (
      <div className="lg:hidden">
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full justify-between gap-2"
            >
              <span className="flex items-center gap-2">
                <IconListTree size={16} className="text-primary" aria-hidden />
                <span>Mục lục khóa học</span>
              </span>
              <Badge variant="info" className="font-mono tabular-nums">
                {props.progressPct}%
              </Badge>
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-80 p-0 sm:max-w-sm">
            <SheetHeader className="sr-only">
              <SheetTitle>Mục lục khóa học</SheetTitle>
              <SheetDescription>
                Danh sách chương và bài học trong khóa
              </SheetDescription>
            </SheetHeader>
            <SyllabusTreeContent
              {...props}
              onNavigate={() => setDrawerOpen(false)}
            />
          </SheetContent>
        </Sheet>
      </div>
      )}

      {/* Desktop Right Column (>= lg) */}
      {mode !== "mobile" && (
      <aside
        aria-label="Mục lục khóa học"
        className={cn(
          "hidden lg:flex lg:flex-col lg:overflow-hidden lg:rounded-xl lg:border lg:border-border lg:bg-surface lg:shadow-[var(--elevation-card)] lg:sticky lg:top-4 lg:max-h-[calc(100vh-7rem)]",
          props.className
        )}
      >
        <SyllabusTreeContent {...props} />
      </aside>
      )}
    </>
  )
}
