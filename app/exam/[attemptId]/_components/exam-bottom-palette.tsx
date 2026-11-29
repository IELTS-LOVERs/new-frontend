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

  return (
    <footer className="z-30 flex h-[calc(3.25rem+env(safe-area-inset-bottom))] shrink-0 items-center justify-between gap-2 border-t border-border bg-surface px-2.5 pb-[env(safe-area-inset-bottom)] select-none sm:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <span className="hidden shrink-0 text-xs font-semibold text-muted-foreground sm:inline">
          Tiến độ:{" "}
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
            className="scrollbar-clean flex min-w-0 items-center gap-1.5 overflow-x-auto py-1"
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
                        className="mx-0.5 h-4 w-px shrink-0 bg-border"
                        aria-hidden
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => onJumpToQuestion(q.id, q.sectionIndex)}
                      aria-current={isActiveQuestion ? "true" : undefined}
                      title={`Câu ${qNum}`}
                      className={cn(
                        "relative flex min-h-11 min-w-9 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold tabular-nums transition-all md:min-h-8 md:size-8",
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
          className="min-h-11 gap-1 rounded-md text-xs md:min-h-8 md:h-8"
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
          className="min-h-11 gap-1 rounded-md text-xs md:min-h-8 md:h-8"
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
