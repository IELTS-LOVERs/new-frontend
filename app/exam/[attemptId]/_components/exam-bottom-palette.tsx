"use client"

import * as React from "react"
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { IndexedExamQuestion } from "@/features/exam-engine/lib/exam-flow"
import type { LocalAnswer } from "@/stores/exam-session.store"

export interface ExamBottomPaletteProps {
  allQuestions: IndexedExamQuestion[]
  answers: Record<string, LocalAnswer>
  flagged: Record<string, true>
  answeredCount: number
  totalQuestions: number
  activeSectionIndex: number
  totalSections: number
  activeQuestionId: string | null
  onJumpToQuestion: (questionId: string, sectionIndex: number) => void
  onPrevSection: () => void
  onNextSection: () => void
}

export function ExamBottomPalette({
  allQuestions,
  answers,
  flagged,
  answeredCount,
  totalQuestions,
  activeSectionIndex,
  totalSections,
  activeQuestionId,
  onJumpToQuestion,
  onPrevSection,
  onNextSection,
}: ExamBottomPaletteProps) {
  const paletteRef = React.useRef<HTMLDivElement | null>(null)
  const [paletteEdges, setPaletteEdges] = React.useState({
    left: false,
    right: false,
  })

  // Keep the edge fades of the bottom question palette in sync with its
  // overflow, so long exams show that more question numbers are available.
  React.useEffect(() => {
    const el = paletteRef.current
    if (!el) return
    const update = () => {
      setPaletteEdges({
        left: el.scrollLeft > 1,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
      })
    }
    update()
    el.addEventListener("scroll", update, { passive: true })
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update)
    observer?.observe(el)
    window.addEventListener("resize", update)
    return () => {
      el.removeEventListener("scroll", update)
      observer?.disconnect()
      window.removeEventListener("resize", update)
    }
  }, [allQuestions.length, activeSectionIndex])

  return (
    <footer className="z-30 flex h-[calc(3.5rem+env(safe-area-inset-bottom))] shrink-0 items-center justify-between gap-2 border-t border-border bg-background px-3 pb-[env(safe-area-inset-bottom)] select-none sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="hidden shrink-0 text-xs font-semibold text-muted-foreground sm:inline">
          Tiến độ:{" "}
          <strong className="font-mono text-foreground">
            {answeredCount}/{totalQuestions}
          </strong>{" "}
          câu
        </span>
        <div className="hidden h-4 w-px shrink-0 bg-border sm:block" />
        <div className="relative min-w-0 flex-1">
          <div
            ref={paletteRef}
            className="scrollbar-clean flex min-w-0 items-center gap-1.5 overflow-x-auto py-1"
          >
            {allQuestions.map((q, idx) => {
              const isAnswered = !!answers[q.id]?.value?.trim()
              const isFlag = !!flagged[q.id]
              const isCurrentSec = q.sectionIndex === activeSectionIndex
              const qNum = q.questionNumber ?? idx + 1
              const isActiveQuestion = activeQuestionId === q.id
              return (
                <button
                  key={q.id}
                  onClick={() => onJumpToQuestion(q.id, q.sectionIndex)}
                  aria-current={isActiveQuestion ? "true" : undefined}
                  title={`Câu ${qNum}`}
                  className={cn(
                    "relative flex size-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold transition-all",
                    isAnswered
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card text-foreground hover:bg-muted",
                    isActiveQuestion
                      ? "ring-2 ring-[var(--warning)] ring-offset-2"
                      : isCurrentSec
                        ? "ring-2 ring-primary ring-offset-1"
                        : "opacity-80"
                  )}
                >
                  {qNum}
                  {isFlag && (
                    <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-[var(--warning)] ring-1 ring-background" />
                  )}
                </button>
              )
            })}
          </div>
          {paletteEdges.left && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-background to-transparent"
            />
          )}
          {paletteEdges.right && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-background to-transparent"
            />
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={activeSectionIndex === 0}
          onClick={onPrevSection}
          className="h-10 gap-1 text-xs sm:h-8"
          aria-label="Phần trước"
          title="Phần trước (Phím [)"
        >
          <IconChevronLeft size={14} />
          <span className="hidden sm:inline">Phần trước</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={activeSectionIndex >= totalSections - 1}
          onClick={onNextSection}
          className="h-10 gap-1 text-xs sm:h-8"
          aria-label="Phần tiếp theo"
          title="Phần tiếp theo (Phím ])"
        >
          <span className="hidden sm:inline">Phần tiếp theo</span>
          <IconChevronRight size={14} />
        </Button>
      </div>
    </footer>
  )
}
