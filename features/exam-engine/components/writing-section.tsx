"use client"

import * as React from "react"
import { IconMinus, IconPlus } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { WRITING_TASK_TYPE_LABEL } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  countWords,
  dedupeMediaItems,
  findWritingQuestion,
} from "@/features/exam-engine/lib/exam-flow"
import { RichDocView } from "@/features/rich-text/render"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { MediaImages } from "@/features/exam-engine/components/exam-media"
import { useIsMobile } from "@/hooks/use-mobile"
import { useExamSessionStore } from "@/stores/exam-session.store"
import type { CandidateExam, CandidateSection, WritingTaskType } from "@/lib/api/types"

export const WRITING_TASK1_PARAGRAPH_LABELS = [
  "Introduction",
  "Overview",
  "Body 1",
  "Body 2",
] as const

export const WRITING_TASK2_PARAGRAPH_LABELS = [
  "Introduction",
  "Body 1",
  "Body 2",
  "Conclusion",
] as const

export const WRITING_PARAGRAPH_LABELS = WRITING_TASK1_PARAGRAPH_LABELS

export const WRITING_OPTIONAL_BODY3_LABEL = "Body 3"

export function getWritingParagraphLabels(
  task: "task1" | "task2",
  includeBody3: boolean
): readonly string[] {
  if (task === "task2") {
    return includeBody3
      ? ([
          "Introduction",
          "Body 1",
          "Body 2",
          WRITING_OPTIONAL_BODY3_LABEL,
          "Conclusion",
        ] as const)
      : WRITING_TASK2_PARAGRAPH_LABELS
  }
  return includeBody3
    ? ([...WRITING_TASK1_PARAGRAPH_LABELS, WRITING_OPTIONAL_BODY3_LABEL] as const)
    : WRITING_TASK1_PARAGRAPH_LABELS
}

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

export function splitWritingParagraphsWithBody3(
  text: string
): [string, string, string, string, string] {
  const trimmed = text.replace(/^(?:\r?\n)+|(?:\r?\n)+$/g, "")
  if (!trimmed) return ["", "", "", "", ""]
  const parts = trimmed.split(/(?:\r?\n){2,}/)
  return [
    parts[0] ?? "",
    parts[1] ?? "",
    parts[2] ?? "",
    parts[3] ?? "",
    parts.slice(4).join("\n\n"),
  ]
}

export function serializeWritingParagraphs(
  slots: readonly string[]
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
}: WritingSectionProps) {
  const storeKind = useExamSessionStore((s) => s.exam?.kind)
  const isPractice = (examKind ?? storeKind) === "practice"
  const isMobile = useIsMobile()

  const [editorMode, setEditorMode] = React.useState<"free" | "structured">(
    "free"
  )
  const effectiveEditorMode = isPractice ? editorMode : "free"

  const task1Q = findWritingQuestion(section, "writing_task_1")
  const task2Q = findWritingQuestion(section, "writing_task_2")
  // Single-task Writing practice can contain only Task 1 or only Task 2.
  const effectiveTask: "task1" | "task2" =
    writingTask === "task1" && !task1Q && task2Q
      ? "task2"
      : writingTask === "task2" && !task2Q && task1Q
        ? "task1"
        : writingTask
  const currentQ = effectiveTask === "task1" ? task1Q : task2Q
  const text = currentQ ? (answers[currentQ.id]?.value ?? "") : ""
  const wordCount = countWords(text)
  const minWords = effectiveTask === "task1" ? 150 : 250

  const [body3EnabledByQ, setBody3EnabledByQ] = React.useState<Record<string, boolean>>({})
  const [slotDrafts, setSlotDrafts] = React.useState<
    Record<
      string,
      { slots: string[]; serialized: string }
    >
  >({})

  const currentQId = currentQ?.id
  const hasFiveNaturalParagraphs = React.useMemo(() => {
    const trimmed = text.replace(/^(?:\r?\n)+|(?:\r?\n)+$/g, "")
    if (!trimmed) return false
    return trimmed.split(/(?:\r?\n){2,}/).length >= 5
  }, [text])

  const body3Visible = Boolean(
    currentQId && (body3EnabledByQ[currentQId] ?? hasFiveNaturalParagraphs)
  )

  const cachedDraft = currentQId ? slotDrafts[currentQId] : undefined
  const slots = React.useMemo<string[]>(() => {
    if (cachedDraft && cachedDraft.serialized === text) {
      return body3Visible
        ? [
            cachedDraft.slots[0] ?? "",
            cachedDraft.slots[1] ?? "",
            cachedDraft.slots[2] ?? "",
            cachedDraft.slots[3] ?? "",
            cachedDraft.slots[4] ?? "",
          ]
        : [
            cachedDraft.slots[0] ?? "",
            cachedDraft.slots[1] ?? "",
            cachedDraft.slots[2] ?? "",
            cachedDraft.slots.slice(3).filter(Boolean).join("\n\n"),
          ]
    }
    return body3Visible
      ? splitWritingParagraphsWithBody3(text)
      : splitWritingParagraphs(text)
  }, [cachedDraft, text, body3Visible])

  const visibleSlotLabels = getWritingParagraphLabels(effectiveTask, body3Visible)

  const handleEditorModeChange = (val: string) => {
    if (val !== "free" && val !== "structured") return
    setEditorMode(val)
  }

  const handleSlotChange = (idx: number, val: string) => {
    if (!currentQ) return
    const next = [...slots]
    next[idx] = val
    const serialized = serializeWritingParagraphs(next)
    setSlotDrafts((prev) => ({
      ...prev,
      [currentQ.id]: { slots: next, serialized },
    }))
    onAnswer(currentQ.id, serialized)
  }

  const handleToggleBody3 = () => {
    if (!currentQ) return
    const nextVisible = !body3Visible
    setBody3EnabledByQ((prev) => ({ ...prev, [currentQ.id]: nextVisible }))
    if (nextVisible) {
      const nextSlots =
        effectiveTask === "task2"
          ? [
              slots[0] ?? "",
              slots[1] ?? "",
              slots[2] ?? "",
              "",
              slots[3] ?? "",
            ]
          : [
              slots[0] ?? "",
              slots[1] ?? "",
              slots[2] ?? "",
              slots[3] ?? "",
              "",
            ]
      setSlotDrafts((prev) => ({
        ...prev,
        [currentQ.id]: { slots: nextSlots, serialized: text },
      }))
    } else {
      const merged4 =
        effectiveTask === "task2"
          ? [
              slots[0] ?? "",
              slots[1] ?? "",
              [slots[2], slots[3]].filter((s) => Boolean(s?.trim())).join("\n\n"),
              slots[4] ?? "",
            ]
          : [
              slots[0] ?? "",
              slots[1] ?? "",
              slots[2] ?? "",
              [slots[3], slots[4]].filter((s) => Boolean(s?.trim())).join("\n\n"),
            ]
      const serialized = serializeWritingParagraphs(merged4)
      setSlotDrafts((prev) => ({
        ...prev,
        [currentQ.id]: { slots: merged4, serialized },
      }))
      onAnswer(currentQ.id, serialized)
    }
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

  const subtypeLabel =
    currentQ?.writingTaskType &&
    currentQ.writingTaskType in WRITING_TASK_TYPE_LABEL
      ? WRITING_TASK_TYPE_LABEL[currentQ.writingTaskType as WritingTaskType]
      : null

  const taskImages = React.useMemo(
    () =>
      dedupeMediaItems([
        ...(currentQ?.media ?? []),
        ...(section.media ?? []),
      ]).filter((m) => m.type === "image"),
    [currentQ?.media, section.media]
  )

  const promptPane = (
    <div className="h-full w-full space-y-4 overflow-y-auto bg-card p-4 sm:p-6 md:space-y-5 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap gap-2">
          {task1Q && (
            <button
              type="button"
              onClick={() => onSwitchTask("task1")}
              className={cn(
                "min-h-10 rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors md:min-h-9",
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
                "min-h-10 rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors md:min-h-9",
                effectiveTask === "task2"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "border border-border bg-muted/20 text-muted-foreground hover:text-foreground"
              )}
            >
              Writing Task 2
            </button>
          )}
        </div>

        {subtypeLabel && (
          <Badge variant="outline" className="font-mono text-[11px] font-medium">
            {subtypeLabel}
          </Badge>
        )}
      </div>

      {currentQ && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-heading text-sm font-bold text-foreground sm:text-base">
                {effectiveTask === "task1"
                  ? "Writing Task 1"
                  : "Writing Task 2"}
              </h3>
              <span className="font-mono text-xs text-muted-foreground">
                {effectiveTask === "task1"
                  ? "Nên dành ~20 phút · ≥ 150 từ"
                  : "Nên dành ~40 phút · ≥ 250 từ"}
              </span>
            </div>

            <div className="rounded-md border border-border bg-surface p-3.5 sm:p-4">
              {currentQ.promptDoc ? (
                <RichDocView
                  doc={currentQ.promptDoc}
                  className="text-[15px] leading-relaxed font-semibold text-foreground sm:text-base"
                />
              ) : (
                <p className="text-[15px] leading-relaxed font-semibold whitespace-pre-line text-foreground sm:text-base">
                  <RichText text={currentQ.prompt} />
                </p>
              )}
            </div>

            {currentQ.instructionsDoc ? (
              <RichDocView
                doc={currentQ.instructionsDoc}
                className="text-sm leading-relaxed text-muted-foreground"
              />
            ) : currentQ.content ? (
              <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                <RichText text={currentQ.content} />
              </p>
            ) : null}
          </div>

          <MediaImages
            media={taskImages}
            zoomable
            imageClassName="mx-auto max-h-[320px] w-auto bg-white p-2 object-contain"
          />
        </div>
      )}
    </div>
  )

  const editorPane = (
    <div className="flex h-full w-full flex-col bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/20 px-4 py-2 sm:px-6 sm:py-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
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
              className="min-h-9 px-2.5 text-xs md:min-h-8"
            >
              Viết tự do
            </ToggleGroupItem>
            <ToggleGroupItem
              value="structured"
              className="min-h-9 px-2.5 text-xs md:min-h-8"
            >
              Khung 4 đoạn
            </ToggleGroupItem>
          </ToggleGroup>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3.5 sm:p-6">
        {currentQ ? (
          effectiveEditorMode === "structured" ? (
            <div className="space-y-4">
              {visibleSlotLabels.map((label, idx) => {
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
                      placeholder={`Enter ${label}...`}
                      spellCheck={false}
                      className="min-h-24 w-full resize-y border-border font-serif text-[length:var(--exam-prose-size,1rem)] leading-[1.8] select-text"
                    />
                  </div>
                )
              })}

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleToggleBody3}
                  className="h-8 gap-1.5 text-xs"
                >
                  {body3Visible ? (
                    <>
                      <IconMinus className="size-3.5" aria-hidden />
                      Ẩn Body 3
                    </>
                  ) : (
                    <>
                      <IconPlus className="size-3.5" aria-hidden />
                      Thêm Body 3
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <Textarea
              value={text}
              onChange={(e) => handleFreeTextChange(e.target.value)}
              placeholder={`Bắt đầu gõ bài viết ${effectiveTask === "task1" ? "Task 1" : "Task 2"} của bạn tại đây...`}
              spellCheck={false}
              className="h-full min-h-[200px] w-full resize-none border-0 font-serif text-[length:var(--exam-prose-size,1rem)] leading-[1.8] select-text focus-visible:ring-0"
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
        <ResizablePanelGroup orientation="vertical" className="h-full w-full">
          <ResizablePanel
            defaultSize={42}
            minSize={18}
            className="overflow-hidden bg-card"
          >
            {promptPane}
          </ResizablePanel>

          <ResizableHandle
            withHandle
            aria-label="Kéo để chỉnh tỷ lệ đề bài và bài viết"
            className="cursor-row-resize touch-none bg-muted/90 transition-colors hover:bg-muted active:bg-primary/15 aria-[orientation=horizontal]:h-5 aria-[orientation=horizontal]:border-y aria-[orientation=horizontal]:border-border aria-[orientation=horizontal]:after:h-10 [&>div]:h-1.5 [&>div]:w-12 [&>div]:rounded-full [&>div]:bg-border-strong"
          />

          <ResizablePanel
            defaultSize={58}
            minSize={22}
            className="overflow-hidden bg-background"
          >
            {editorPane}
          </ResizablePanel>
        </ResizablePanelGroup>
      ) : (
        <ResizablePanelGroup orientation="horizontal" className="h-full w-full">
          <ResizablePanel
            defaultSize={50}
            minSize={28}
            className="overflow-hidden border-r border-border bg-card"
          >
            {promptPane}
          </ResizablePanel>

          <ResizableHandle
            withHandle
            aria-label="Kéo để chỉnh tỷ lệ đề bài và bài viết"
            className="w-2 touch-none bg-border/60 transition-colors hover:bg-primary/40 active:bg-primary/60"
          />

          <ResizablePanel
            defaultSize={50}
            minSize={28}
            className="overflow-hidden bg-background"
          >
            {editorPane}
          </ResizablePanel>
        </ResizablePanelGroup>
      )}
    </div>
  )
}
