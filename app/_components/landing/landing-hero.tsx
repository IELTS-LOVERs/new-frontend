"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconBook,
  IconChevronRight,
  IconClockHour4,
  IconPencil,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

type SimulatorMode = "reading" | "writing"
type TfngChoice = "TRUE" | "FALSE" | "NOT GIVEN"

interface ReadingQuestionItem {
  number: number
  prompt: string
}

const READING_QUESTIONS: readonly ReadingQuestionItem[] = [
  {
    number: 1,
    prompt: "Humpback whales communicate using structured melodic sequences.",
  },
  {
    number: 2,
    prompt:
      "Humpback whale songs can only be detected within a single coastal bay.",
  },
  {
    number: 3,
    prompt:
      "Female humpback whales produce longer melodic sequences than males during winter.",
  },
  {
    number: 4,
    prompt:
      "Underwater hydrophone arrays have recorded changes in regional song patterns over time.",
  },
  {
    number: 5,
    prompt:
      "Marine biologists agree that commercial shipping noise is the main driver of song evolution.",
  },
]

const INITIAL_READING_ANSWERS: Record<number, TfngChoice | null> = {
  1: "TRUE",
  2: "FALSE",
  3: "NOT GIVEN",
  4: null,
  5: null,
}

const INITIAL_WRITING_DRAFT =
  "Higher education has long balanced theoretical inquiry with vocational readiness. While specialized training accelerates early career entry, foundational academic skills enable graduates to adapt across shifting industries."

function countWords(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

export function LandingHero() {
  const [mode, setMode] = React.useState<SimulatorMode>("reading")
  const [readingAnswers, setReadingAnswers] = React.useState<
    Record<number, TfngChoice | null>
  >(INITIAL_READING_ANSWERS)
  const [activeQuestion, setActiveQuestion] = React.useState<number>(1)
  const [writingDraft, setWritingDraft] = React.useState<string>(
    INITIAL_WRITING_DRAFT
  )

  const currentQuestion =
    READING_QUESTIONS.find((q) => q.number === activeQuestion) ??
    READING_QUESTIONS[0]
  const selectedChoice = readingAnswers[currentQuestion.number] ?? null

  const wordCount = React.useMemo(
    () => countWords(writingDraft),
    [writingDraft]
  )

  return (
    <section
      className="hero border-b border-border bg-background pt-12 pb-14 md:pt-16 md:pb-20 lg:flex lg:min-h-[calc(100svh-3rem)] lg:flex-col lg:justify-center"
      data-enter="on"
    >
      <div className="container mx-auto max-w-6xl px-4 text-center sm:px-6">
        <h1 className="mx-auto mb-4 max-w-3xl font-serif text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.04] font-medium tracking-tight text-balance text-foreground">
          Luyện IELTS thực chất hơn.
        </h1>

        <p className="hero__lead mx-auto mb-7 max-w-[50ch] text-base leading-relaxed text-pretty text-text-secondary">
          Làm quen phòng thi IELTS trên máy tính, luyện từng dạng câu hỏi và
          nhận phản hồi Writing theo bốn tiêu chí.
        </p>

        <div className="btn-row mb-9 flex flex-wrap items-center justify-center gap-2.5 sm:mb-11">
          <Button size="lg" variant="default" asChild>
            <Link href="/student">
              <span>Bắt đầu học</span>
              <IconChevronRight data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/teacher">Dành cho giáo viên</Link>
          </Button>
        </div>

        {/* Interactive Full-Width Framed Split-Pane Exam Simulator (Zero headings inside) */}
        <div
          data-ui="hero-exam-preview"
          className="mx-auto max-w-[1100px] rounded-xl border border-border bg-bg-subtle p-1.5 text-left shadow-[var(--elevation-card)] sm:p-2"
        >
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            {/* Simulator Chrome */}
            <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-3 py-2 sm:px-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  {mode === "reading" ? (
                    <IconBook
                      className="size-4 shrink-0 text-primary"
                      aria-hidden
                    />
                  ) : (
                    <IconPencil
                      className="size-4 shrink-0 text-primary"
                      aria-hidden
                    />
                  )}
                  <span className="text-xs font-semibold text-foreground">
                    Thi thử
                  </span>
                </div>

                <div
                  role="tablist"
                  aria-label="Chế độ xem thử phòng thi"
                  className="inline-flex rounded-md border border-border bg-bg-subtle p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "reading"}
                    onClick={() => setMode("reading")}
                    className={cn(
                      "rounded-sm px-2.5 py-1 text-xs font-medium transition-colors",
                      mode === "reading"
                        ? "bg-primary-soft text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Reading
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "writing"}
                    onClick={() => setMode("writing")}
                    className={cn(
                      "rounded-sm px-2.5 py-1 text-xs font-medium transition-colors",
                      mode === "writing"
                        ? "bg-primary-soft text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Writing
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 font-semibold text-foreground">
                  <IconClockHour4 className="size-3.5" aria-hidden />
                  <span>
                    {mode === "reading" ? "48:32 còn lại" : "38:15 còn lại"}
                  </span>
                </span>
              </div>
            </div>

            {/* Interactive Split-Pane Content */}
            {mode === "reading" ? (
              <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-12 md:divide-x md:divide-y-0">
                <div className="exam-theme-cream flex flex-col gap-3 bg-background p-5 text-foreground sm:p-6 md:col-span-7">
                  <span className="text-xs font-semibold text-primary">
                    Reading · Passage 1
                  </span>
                  <p className="font-serif text-lg leading-snug font-medium text-foreground">
                    The Evolutionary Miracle of Oceanic Mammals
                  </p>
                  <p className="exam-prose text-[15px] leading-[1.75] text-foreground">
                    Cetaceans have long fascinated marine biologists with their
                    acoustic adaptations. Over millions of years,{" "}
                    <mark>
                      humpback whales developed structured melodic sequences
                    </mark>{" "}
                    that travel across entire ocean basins during seasonal
                    migration cycles.
                  </p>
                  <p className="hidden font-serif text-sm leading-relaxed text-text-secondary sm:block">
                    Hydrophone arrays placed along temperate shelves confirm
                    that regional song motifs evolve gradually from one winter
                    breeding season to the next.
                  </p>
                </div>

                <div className="flex flex-col justify-between gap-5 bg-surface p-5 sm:p-6 md:col-span-5">
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <span className="text-xs font-semibold text-primary tabular-nums">
                        Câu {currentQuestion.number} /{" "}
                        {READING_QUESTIONS.length} · True / False / Not Given
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {selectedChoice
                          ? `Đã chọn: ${selectedChoice}`
                          : "Chưa chọn"}
                      </span>
                    </div>

                    <div className="flex flex-col gap-3 border-t border-border pt-3">
                      <p className="text-sm leading-snug font-medium text-foreground">
                        {currentQuestion.number}. {currentQuestion.prompt}
                      </p>
                      <div
                        role="radiogroup"
                        aria-label="Chọn đáp án True, False hoặc Not Given"
                        className="grid grid-cols-3 gap-2 text-xs"
                      >
                        {(["TRUE", "FALSE", "NOT GIVEN"] as const).map(
                          (choice) => {
                            const isSelected = selectedChoice === choice
                            return (
                              <button
                                key={choice}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                onClick={() =>
                                  setReadingAnswers((prev) => ({
                                    ...prev,
                                    [currentQuestion.number]: choice,
                                  }))
                                }
                                className={cn(
                                  "h-9 rounded-md border px-2 font-semibold transition-colors",
                                  isSelected
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border-strong bg-surface text-foreground hover:bg-item-hover"
                                )}
                              >
                                {choice}
                              </button>
                            )
                          }
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs">
                    <div className="flex items-center gap-1.5 tabular-nums">
                      {READING_QUESTIONS.map((item) => {
                        const num = item.number
                        const isAnswered = Boolean(readingAnswers[num])
                        const isCurrent = activeQuestion === num
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setActiveQuestion(num)}
                            aria-label={`Câu ${num}`}
                            className={cn(
                              "flex size-7 items-center justify-center rounded-sm border font-semibold transition-colors",
                              isCurrent
                                ? "border-primary bg-primary text-primary-foreground"
                                : isAnswered
                                  ? "border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success)]"
                                  : "border-border-strong bg-surface text-muted-foreground hover:bg-item-hover"
                            )}
                          >
                            {num}
                          </button>
                        )
                      })}
                    </div>
                    <Link
                      href="/student/exams"
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      <span>Trải nghiệm phòng thi</span>
                      <IconChevronRight className="size-3.5" aria-hidden />
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-12 md:divide-x md:divide-y-0">
                <div className="exam-theme-cream flex flex-col gap-3 bg-background p-5 text-foreground sm:p-6 md:col-span-5">
                  <span className="text-xs font-semibold text-primary">
                    Writing Task 2 · Đề bài
                  </span>
                  <p className="font-serif text-lg leading-snug font-medium text-foreground">
                    Academic Inquiry vs. Vocational Preparation
                  </p>
                  <p className="exam-prose text-[15px] leading-[1.7] text-foreground">
                    Some people believe that universities should focus on
                    providing academic skills rather than preparing students for
                    specific careers. Discuss both views and give your own
                    opinion.
                  </p>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Tối thiểu 250 từ
                  </span>
                </div>

                <div className="flex flex-col justify-between gap-3 bg-surface p-5 sm:p-6 md:col-span-7">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="landing-writing-input"
                      className="text-xs font-semibold text-foreground"
                    >
                      Bài viết của bạn
                    </label>
                    <span
                      data-testid="landing-word-count"
                      className="shrink-0 rounded-md bg-bg-subtle px-2 py-0.5 text-xs font-semibold text-foreground tabular-nums"
                    >
                      {wordCount} / 250 từ
                    </span>
                  </div>

                  <Textarea
                    id="landing-writing-input"
                    value={writingDraft}
                    onChange={(e) => setWritingDraft(e.target.value)}
                    rows={5}
                    className="min-h-[132px] resize-none bg-background text-sm leading-relaxed"
                  />

                  <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                    <Link
                      href="/student/practice"
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      <span>Luyện viết trên kho đề</span>
                      <IconChevronRight className="size-3.5" aria-hidden />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
