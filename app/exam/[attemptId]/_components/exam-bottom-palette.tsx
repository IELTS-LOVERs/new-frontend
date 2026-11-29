"use client"

import * as React from "react"
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import type { IndexedExamQuestion } from "@/features/exam-engine/lib/exam-flow"
import type { LocalAnswer } from "@/stores/exam-session.store"

type PaletteFilter = "all" | "unanswered" | "flagged"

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
  const [filter, setFilter] = React.useState<PaletteFilter>("all")
  const [paletteEdges, setPaletteEdges] = React.useState({
    left: false,
    right: false,
  })

  const filteredQuestions = React.useMemo(() => {
    if (filter === "unanswered") {
      return allQuestions.filter((q) => !answers[q.id]?.value?.trim())
    }
    if (filter === "flagged") {
      return allQuestions.filter((q) => !!flagged[q.id])
    }
    return allQuestions
  }, [allQuestions, answers, flagged, filter])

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
  }, [filteredQuestions.length, activeSectionIndex])

  // Keep the active question visible in the horizontal palette on mobile & desktop.
  React.useEffect(() => {
    if (!activeQuestionId || !paletteRef.current) return
    const activeBtn = paletteRef.current.querySelector<HTMLElement>(
      `[aria-current="true"]`
    )
    activeBtn?.scrollIntoView?.({
      inline: "center",
      block: "nearest",
      behavior: "smooth",
    })
  }, [activeQuestionId])

  return (
    <footer className="z-30 flex h-[calc(2.75rem+env(safe-area-inset-bottom))] shrink-0 items-center justify-between gap-1.5 border-t border-border bg-surface px-2 pb-[env(safe-area-inset-bottom)] select-none sm:h-[calc(3.25rem+env(safe-area-inset-bottom))] sm:gap-2 sm:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
        <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-foreground sm:rounded-none sm:bg-transparent sm:p-0 sm:font-sans sm:text-xs sm:text-muted-foreground">
          <span className="hidden sm:inline">Tiến độ: </span>
          <strong className="font-mono tabular-nums text-foreground">
            {answeredCount}/{totalQuestions}
          </strong>
        </span>

        <ToggleGroup
          type="single"
          variant="outline"
          spacing={0}
          size="sm"
          value={filter}
          onValueChange={(val) => {
            if (val === "all" || val === "unanswered" || val === "flagged") {
              setFilter(val)
            }
          }}
          aria-label="Lọc câu hỏi"
          className="hidden shrink-0 md:flex"
        >
          <ToggleGroupItem value="all" className="h-7 px-2 text-[11px]">
            Tất cả
          </ToggleGroupItem>
          <ToggleGroupItem value="unanswered" className="h-7 px-2 text-[11px]">
            Chưa làm
          </ToggleGroupItem>
          <ToggleGroupItem value="flagged" className="h-7 px-2 text-[11px]">
            Đánh dấu
          </ToggleGroupItem>
        </ToggleGroup>

        <div className="hidden h-4 w-px shrink-0 bg-border sm:block" />
        <div className="relative min-w-0 flex-1">
          <div
            ref={paletteRef}
            className="scrollbar-clean flex min-w-0 items-center gap-1 overflow-x-auto py-1 sm:gap-1.5"
          >
            {filteredQuestions.length === 0 ? (
              <span className="px-2 text-xs text-muted-foreground">
                Không có câu phù hợp
              </span>
            ) : (
              filteredQuestions.map((q, idx) => {
                const prevQ = idx > 0 ? filteredQuestions[idx - 1] : null
                const showSectionSep = prevQ !== null && prevQ.sectionIndex !== q.sectionIndex
                const isAnswered = !!answers[q.id]?.value?.trim()
                const isFlag = !!flagged[q.id]
                const isCurrentSec = q.sectionIndex === activeSectionIndex
                const qNum =
                  q.questionNumber ?? allQuestions.indexOf(q) + 1
                const isActiveQuestion = activeQuestionId === q.id
                return (
                  <React.Fragment key={q.id}>
                    {showSectionSep && (
                      <span
                        data-slot="palette-section-separator"
                        className="mx-0.5 h-3.5 w-px shrink-0 bg-border sm:h-4"
                        aria-hidden
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => onJumpToQuestion(q.id, q.sectionIndex)}
                      aria-current={isActiveQuestion ? "true" : undefined}
                      title={`Câu ${qNum}`}
                      className={cn(
                        "relative flex h-7 min-w-7 shrink-0 items-center justify-center rounded-md px-1.5 font-mono text-[11px] font-bold tabular-nums transition-all sm:size-8 sm:px-0 sm:text-xs",
                        isAnswered
                          ? "bg-primary text-primary-foreground"
                          : isCurrentSec
                            ? "border border-primary/45 bg-card text-foreground hover:bg-muted"
                            : "border border-border bg-card text-foreground hover:bg-muted",
                        isActiveQuestion
                          ? "ring-2 ring-[var(--warning)] ring-offset-1"
                          : !isCurrentSec && "opacity-65"
                      )}
                    >
                      {qNum}
                      {isFlag && (
                        <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-[var(--warning)] ring-1 ring-background sm:-top-1 sm:-right-1 sm:size-2.5" />
                      )}
                    </button>
                  </React.Fragment>
                )
              })
            )}
          </div>
          {paletteEdges.left && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-surface to-transparent"
            />
          )}
          {paletteEdges.right && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-surface to-transparent"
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
          className="size-7 gap-1 rounded-md p-0 text-xs sm:h-8 sm:w-auto sm:px-2.5"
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
          className="size-7 gap-1 rounded-md p-0 text-xs sm:h-8 sm:w-auto sm:px-2.5"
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
