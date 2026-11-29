"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { countWords, findWritingQuestion } from "@/features/exam-engine/lib/exam-flow"
import { RichDocView } from "@/features/rich-text/render"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { ExamImage, MediaImages } from "@/features/exam-engine/components/exam-media"
import { useIsMobile } from "@/hooks/use-mobile"
import { useExamSessionStore } from "@/stores/exam-session.store"
import type { CandidateExam, CandidateSection } from "@/lib/api/types"

export const WRITING_PARAGRAPH_LABELS = [
  "Mở bài",
  "Tổng quan / Thân bài 1",
  "Thân bài 2",
  "Kết luận",
] as const

export function splitWritingParagraphs(
  text: string
): [string, string, string, string] {
  const trimmed = text.replace(/^(?:\r?\n)+|(?:\r?\n)+$/g, "")
  if (!trimmed) return ["", "", "", ""]
  const parts = trimmed.split(/(?:\r?\n){2,}/)
  return [
    parts[0] ?? "",
    parts[1] ?? "",
    parts[2] ?? "",
    parts.slice(3).join("\n\n"),
  ]
}

export function serializeWritingParagraphs(
  slots: readonly [string, string, string, string]
): string {
  return slots
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .join("\n\n")
}

export interface WritingSectionProps {
  section: CandidateSection
  answers: Record<string, { value: string; updatedAt: number; dirty: boolean }>
  writingTask: "task1" | "task2"
  onSwitchTask: (t: "task1" | "task2") => void
  onAnswer: (questionId: string, value: string) => void
  examKind?: CandidateExam["kind"]
  mobilePane?: "left" | "right"
  onMobilePaneChange?: (pane: "left" | "right") => void
}

export function WritingSection({
  section,
  answers,
  writingTask,
  onSwitchTask,
  onAnswer,
  examKind,
  mobilePane: controlledMobilePane,
  onMobilePaneChange,
}: WritingSectionProps) {
  const storeKind = useExamSessionStore((s) => s.exam?.kind)
  const isPractice = (examKind ?? storeKind) === "practice"
  const isMobile = useIsMobile()

  const [internalMobilePane, setInternalMobilePane] = React.useState<
    "left" | "right"
  >("left")
  const activeMobilePane = controlledMobilePane ?? internalMobilePane
  const setMobilePane = onMobilePaneChange ?? setInternalMobilePane

  const [editorMode, setEditorMode] = React.useState<"free" | "structured">(
    "free"
  )
  const effectiveEditorMode = isPractice ? editorMode : "free"

  const task1Q = findWritingQuestion(section, "writing_task_1")
  const task2Q = findWritingQuestion(section, "writing_task_2")
  // Đề luyện tập Writing có thể chỉ có Task 1 hoặc chỉ Task 2; mặc định
  // "task1" không được để trống editor khi section thiếu task đó.
  const effectiveTask: "task1" | "task2" =
    writingTask === "task1" && !task1Q && task2Q ? "task2" : writingTask
  const currentQ = effectiveTask === "task1" ? task1Q : task2Q
  const text = currentQ ? (answers[currentQ.id]?.value ?? "") : ""
  const wordCount = countWords(text)
  const minWords = effectiveTask === "task1" ? 150 : 250

  const [slotDrafts, setSlotDrafts] = React.useState<
    Record<
      string,
      { slots: [string, string, string, string]; serialized: string }
    >
  >({})

  const currentQId = currentQ?.id
  const cachedDraft = currentQId ? slotDrafts[currentQId] : undefined
  const slots = React.useMemo<[string, string, string, string]>(() => {
    if (cachedDraft && cachedDraft.serialized === text) {
      return cachedDraft.slots
    }
    return splitWritingParagraphs(text)
  }, [cachedDraft, text])

  const handleEditorModeChange = (val: string) => {
    if (val !== "free" && val !== "structured") return
    setEditorMode(val)
  }

  const handleSlotChange = (idx: number, val: string) => {
    if (!currentQ) return
    const next = [...slots] as [string, string, string, string]
    next[idx] = val
    const serialized = serializeWritingParagraphs(next)
    setSlotDrafts((prev) => ({
      ...prev,
      [currentQ.id]: { slots: next, serialized },
    }))
    onAnswer(currentQ.id, serialized)
  }

  const handleFreeTextChange = (val: string) => {
    if (!currentQ) return
    const existing = slotDrafts[currentQ.id]
    if (existing && val !== existing.serialized) {
      setSlotDrafts((prev) => {
        const copy = { ...prev }
        delete copy[currentQ.id]
        return copy
      })
    }
    onAnswer(currentQ.id, val)
  }

  const promptPane = (
    <div
      className={cn(
        "space-y-4 overflow-y-auto bg-card p-4 sm:p-6 md:h-full md:w-1/2 md:space-y-6 md:p-8",
        isMobile ? "min-h-0 flex-1 w-full" : "h-1/2 w-full"
      )}
    >
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {task1Q && (
          <button
            type="button"
            onClick={() => onSwitchTask("task1")}
            className={cn(
              "min-h-11 rounded-md px-4 py-2 text-xs font-bold transition-colors md:min-h-9",
              effectiveTask === "task1"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "border border-border bg-muted/20 text-muted-foreground hover:text-foreground"
            )}
          >
            Writing Task 1
          </button>
        )}
        {task2Q && (
          <button
            type="button"
            onClick={() => onSwitchTask("task2")}
            className={cn(
              "min-h-11 rounded-md px-4 py-2 text-xs font-bold transition-colors md:min-h-9",
              effectiveTask === "task2"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "border border-border bg-muted/20 text-muted-foreground hover:text-foreground"
            )}
          >
            Writing Task 2
          </button>
        )}
      </div>

      {currentQ && (
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-muted/20 p-4">
            <h3 className="mb-1 font-heading text-sm font-bold text-foreground">
              {effectiveTask === "task1"
                ? "Hướng dẫn Task 1"
                : "Hướng dẫn Task 2"}
            </h3>
            {currentQ.promptDoc ? (
              <RichDocView
                doc={currentQ.promptDoc}
                className="text-xs leading-relaxed font-medium text-muted-foreground"
              />
            ) : (
              <p className="text-xs leading-relaxed font-medium whitespace-pre-line text-muted-foreground">
                <RichText text={currentQ.prompt} />
              </p>
            )}
            {currentQ.content ? (
              <p className="text-xs leading-relaxed font-medium whitespace-pre-line text-muted-foreground">
                <RichText text={currentQ.content} />
              </p>
            ) : null}
          </div>
          {currentQ.media?.map((m) =>
            m.type === "image" ? (
              <ExamImage
                key={m.id}
                src={m.url}
                alt={m.originalName ?? "Hình ảnh đề bài"}
                className="rounded-lg border border-border"
              />
            ) : null
          )}
        </div>
      )}

      <MediaImages media={section.media} />
    </div>
  )

  const editorPane = (
    <div
      className={cn(
        "flex flex-col bg-background md:h-full md:w-1/2",
        isMobile ? "min-h-0 flex-1 w-full" : "h-1/2 w-full"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/20 px-4 py-2.5 sm:px-6 sm:py-3">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <span className="font-mono text-sm font-bold tabular-nums text-foreground">
            {wordCount} từ
          </span>
          <Badge variant="outline" className="font-mono text-[11px] tabular-nums">
            Tối thiểu {minWords} từ
          </Badge>
          {wordCount > 0 && wordCount < minWords && (
            <span className="text-[11px] font-medium tabular-nums text-[var(--warning)]">
              còn thiếu {minWords - wordCount} từ
            </span>
          )}
        </div>

        {isPractice && currentQ && (
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            size="sm"
            value={effectiveEditorMode}
            onValueChange={handleEditorModeChange}
            aria-label="Chế độ viết"
          >
            <ToggleGroupItem
              value="free"
              className="min-h-11 px-2.5 text-xs md:min-h-8"
            >
              Viết tự do
            </ToggleGroupItem>
            <ToggleGroupItem
              value="structured"
              className="min-h-11 px-2.5 text-xs md:min-h-8"
            >
              Khung 4 đoạn
            </ToggleGroupItem>
          </ToggleGroup>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        {currentQ ? (
          effectiveEditorMode === "structured" ? (
            <div className="space-y-4">
              {WRITING_PARAGRAPH_LABELS.map((label, idx) => {
                const slotValue = slots[idx] ?? ""
                const slotWords = countWords(slotValue)
                return (
                  <div
                    key={label}
                    className="space-y-1.5 rounded-lg border border-border bg-card p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`writing-slot-${currentQ.id}-${idx}`}
                        className="text-xs font-semibold text-foreground"
                      >
                        {idx + 1}. {label}
                      </label>
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {slotWords} từ
                      </span>
                    </div>
                    <Textarea
                      id={`writing-slot-${currentQ.id}-${idx}`}
                      value={slotValue}
                      onChange={(e) => handleSlotChange(idx, e.target.value)}
                      placeholder={`Nhập nội dung ${label.toLowerCase()}...`}
                      spellCheck={false}
                      className="min-h-24 w-full resize-y border-border font-serif text-[length:var(--exam-prose-size,1rem)] leading-[1.8] select-text"
                    />
                  </div>
                )
              })}
            </div>
          ) : (
            <Textarea
              value={text}
              onChange={(e) => handleFreeTextChange(e.target.value)}
              placeholder={`Bắt đầu gõ bài viết ${effectiveTask === "task1" ? "Task 1" : "Task 2"} của bạn tại đây...`}
              spellCheck={false}
              className="h-full min-h-[260px] w-full resize-none border-0 font-serif text-[length:var(--exam-prose-size,1rem)] leading-[1.8] select-text focus-visible:ring-0"
            />
          )
        ) : (
          <p className="text-sm text-muted-foreground">
            Không có câu hỏi {writingTask}.
          </p>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {isMobile ? (
        <>
          <div className="sticky top-0 z-20 flex shrink-0 items-center justify-center border-b border-border bg-surface px-3 py-1.5">
            <ToggleGroup
              type="single"
              variant="outline"
              spacing={0}
              value={activeMobilePane}
              onValueChange={(val) => {
                if (val === "left" || val === "right") setMobilePane(val)
              }}
              aria-label="Chuyển khung Writing"
              className="w-full"
            >
              <ToggleGroupItem
                value="left"
                className="min-h-11 flex-1 text-xs font-semibold"
              >
                Đề bài
              </ToggleGroupItem>
              <ToggleGroupItem
                value="right"
                className="min-h-11 flex-1 text-xs font-semibold"
              >
                Bài viết
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          {activeMobilePane === "left" ? promptPane : editorPane}
        </>
      ) : (
        <div className="flex h-full flex-row divide-x divide-border">
          {promptPane}
          {editorPane}
        </div>
      )}
    </div>
  )
}
