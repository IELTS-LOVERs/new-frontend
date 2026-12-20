"use client"

import * as React from "react"
import { IconAlertTriangle, IconMinus, IconPlus, IconShieldLock } from "@tabler/icons-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { countWords } from "@/features/exam-engine/lib/exam-flow"
import {
  getWritingParagraphLabels,
  serializeWritingParagraphs,
  splitWritingParagraphs,
  splitWritingParagraphsWithBody3,
} from "@/features/exam-engine/lib/writing-paragraphs"
import type { ActiveEditorRegistration } from "@/features/exam-engine/hooks/use-insert-at-cursor"
import type { WritingOutlineDto } from "@/lib/api/types"
import { OutlineHintStrip, type OutlineHintItem } from "./outline-hint-strip"
import { WritingTimerChip } from "./writing-timer-chip"

export const GRAMMARLY_SUPPRESSION_PROPS = {
  spellCheck: false,
  autoCorrect: "off",
  autoCapitalize: "off",
  autoComplete: "off",
  "data-gramm": "false",
  "data-gramm_editor": "false",
  "data-enable-grammarly": "false",
  "data-lt-active": "false",
} as const

function buildSlotOutlineHints(
  task: "task1" | "task2",
  label: string,
  outline?: WritingOutlineDto | null
): OutlineHintItem[] {
  if (!outline) return []
  if (task === "task1") {
    const t1 = outline.task1
    if (!t1) return []
    if (label === "Introduction") {
      return t1.diagramAbout ? [{ tag: "Đề bài", text: t1.diagramAbout }] : []
    }
    if (label === "Overview") {
      return t1.overview ? [{ tag: "Tổng quan", text: t1.overview }] : []
    }
    const bodyIdx =
      label === "Body 1" ? 0 : label === "Body 2" ? 1 : label === "Body 3" ? 2 : -1
    if (bodyIdx >= 0) {
      const grp = t1.bodyGroups?.[bodyIdx]
      if (!grp) return []
      const items: OutlineHintItem[] = []
      if (grp.label?.trim()) items.push({ tag: "Nhóm", text: grp.label })
      if (grp.details?.trim()) items.push({ tag: "Số liệu", text: grp.details })
      return items
    }
    return []
  }

  const t2 = outline.task2
  if (!t2) return []
  if (label === "Introduction" || label === "Conclusion") {
    return t2.position ? [{ tag: "Position", text: t2.position }] : []
  }
  const bodyIdx =
    label === "Body 1" ? 0 : label === "Body 2" ? 1 : label === "Body 3" ? 2 : -1
  if (bodyIdx >= 0) {
    const para = t2.paragraphs?.[bodyIdx]
    if (!para) return []
    const items: OutlineHintItem[] = []
    if (para.point?.trim()) items.push({ tag: "P", text: para.point })
    if (para.explanation?.trim()) items.push({ tag: "E", text: para.explanation })
    if (para.example?.trim()) items.push({ tag: "E", text: para.example })
    if (para.link?.trim()) items.push({ tag: "L", text: para.link })
    return items
  }
  return []
}

export interface WritingEditorPaneProps {
  questionId: string | null | undefined
  task: "task1" | "task2"
  value: string
  onChange: (nextValue: string) => void
  editorMode: "free" | "structured"
  onEditorModeChange: (mode: "free" | "structured") => void
  outline?: WritingOutlineDto | null
  activeWritingSeconds: number
  timeLimitMinutes?: number
  remainingLimitSeconds?: number | null
  blockClipboard?: boolean
  editorContainerRef?: React.RefObject<HTMLDivElement | null>
  onKeystroke?: () => void
  onRegisterActiveEditor?: (reg: ActiveEditorRegistration | null) => void
  onRecordSelection?: (el: HTMLTextAreaElement) => void
}

export function WritingEditorPane({
  questionId,
  task,
  value,
  onChange,
  editorMode,
  onEditorModeChange,
  outline,
  activeWritingSeconds,
  timeLimitMinutes,
  remainingLimitSeconds,
  blockClipboard = true,
  editorContainerRef,
  onKeystroke,
  onRegisterActiveEditor,
  onRecordSelection,
}: WritingEditorPaneProps) {
  const wordCount = countWords(value)
  const minWords = task === "task1" ? 150 : 250

  const [body3EnabledByQ, setBody3EnabledByQ] = React.useState<Record<string, boolean>>({})
  const [slotDrafts, setSlotDrafts] = React.useState<
    Record<string, { slots: string[]; serialized: string }>
  >({})

  const hasFiveNaturalParagraphs = React.useMemo(() => {
    const trimmed = value.replace(/^(?:\r?\n)+|(?:\r?\n)+$/g, "")
    if (!trimmed) return false
    return trimmed.split(/(?:\r?\n){2,}/).length >= 5
  }, [value])

  const outlineHasBody3 = Boolean(
    task === "task2"
      ? (outline?.task2?.paragraphs?.length ?? 0) >= 3
      : (outline?.task1?.bodyGroups?.length ?? 0) >= 3
  )

  const body3Visible = Boolean(
    questionId &&
      (body3EnabledByQ[questionId] ?? (hasFiveNaturalParagraphs || outlineHasBody3))
  )

  const cachedDraft = questionId ? slotDrafts[questionId] : undefined
  const slots = React.useMemo<string[]>(() => {
    if (cachedDraft && cachedDraft.serialized === value) {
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
      ? splitWritingParagraphsWithBody3(value)
      : splitWritingParagraphs(value)
  }, [cachedDraft, value, body3Visible])

  const visibleSlotLabels = getWritingParagraphLabels(task, body3Visible)
  const freeTextareaRef = React.useRef<HTMLTextAreaElement | null>(null)
  const slotRefs = React.useRef<Record<number, HTMLTextAreaElement | null>>({})

  const handleSlotChange = (idx: number, nextSlotValue: string) => {
    if (!questionId) return
    const next = [...slots]
    next[idx] = nextSlotValue
    const serialized = serializeWritingParagraphs(next)
    setSlotDrafts((prev) => ({
      ...prev,
      [questionId]: { slots: next, serialized },
    }))
    onChange(serialized)
  }

  const handleToggleBody3 = () => {
    if (!questionId) return
    const nextVisible = !body3Visible
    setBody3EnabledByQ((prev) => ({ ...prev, [questionId]: nextVisible }))
    if (nextVisible) {
      const nextSlots =
        task === "task2"
          ? [slots[0] ?? "", slots[1] ?? "", slots[2] ?? "", "", slots[3] ?? ""]
          : [slots[0] ?? "", slots[1] ?? "", slots[2] ?? "", slots[3] ?? "", ""]
      setSlotDrafts((prev) => ({
        ...prev,
        [questionId]: { slots: nextSlots, serialized: value },
      }))
    } else {
      const merged4 =
        task === "task2"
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
        [questionId]: { slots: merged4, serialized },
      }))
      onChange(serialized)
    }
  }

  const handleFreeTextChange = (nextText: string) => {
    if (!questionId) return
    const existing = slotDrafts[questionId]
    if (existing && nextText !== existing.serialized) {
      setSlotDrafts((prev) => {
        const copy = { ...prev }
        delete copy[questionId]
        return copy
      })
    }
    onChange(nextText)
  }

  const handlersRef = React.useRef({ handleFreeTextChange, handleSlotChange })
  React.useLayoutEffect(() => {
    handlersRef.current = { handleFreeTextChange, handleSlotChange }
  })

  // Register default editor target so Collocations "Chèn" works even before manual focus
  React.useEffect(() => {
    if (!onRegisterActiveEditor || !questionId) return
    if (editorMode === "free" && freeTextareaRef.current) {
      onRegisterActiveEditor({
        element: freeTextareaRef.current,
        onChange: (nextVal) => handlersRef.current.handleFreeTextChange(nextVal),
      })
    } else if (editorMode === "structured" && slotRefs.current[0]) {
      onRegisterActiveEditor({
        element: slotRefs.current[0],
        onChange: (nextVal) => handlersRef.current.handleSlotChange(0, nextVal),
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorMode, questionId])

  const limitExpired =
    typeof timeLimitMinutes === "number" &&
    typeof remainingLimitSeconds === "number" &&
    remainingLimitSeconds <= 0

  return (
    <div
      ref={editorContainerRef}
      className="writing-studio-editor flex h-full w-full flex-col bg-background"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/20 px-4 py-2 sm:px-5 sm:py-2.5">
        <div className="flex flex-wrap items-center gap-2">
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

        <div className="flex flex-wrap items-center gap-2">
          <WritingTimerChip
            activeWritingSeconds={activeWritingSeconds}
            timeLimitMinutes={timeLimitMinutes}
            remainingLimitSeconds={remainingLimitSeconds}
          />

          {questionId && (
            <ToggleGroup
              type="single"
              variant="outline"
              spacing={0}
              size="sm"
              value={editorMode}
              onValueChange={(val) => {
                if (val === "free" || val === "structured") {
                  onEditorModeChange(val)
                }
              }}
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
                title="Viết theo cấu trúc"
                className="min-h-9 px-2.5 text-xs md:min-h-8"
              >
                Khung 4 đoạn
              </ToggleGroupItem>
            </ToggleGroup>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-bg-subtle px-4 py-1.5 text-[11px] text-muted-foreground sm:px-5">
        <span className="flex items-center gap-1.5">
          <IconShieldLock className="size-3.5 text-primary" aria-hidden />
          <span>
            Không dùng tiện ích sửa lỗi
            {blockClipboard ? " · Đã bật chặn sao chép / dán" : ""}
          </span>
        </span>
      </div>

      {limitExpired && (
        <div className="px-4 pt-3 sm:px-5">
          <Alert className="border-[var(--warning-border)] bg-[var(--warning-bg)] py-2">
            <IconAlertTriangle className="size-4 text-[var(--warning)]" aria-hidden />
            <AlertDescription className="text-xs font-medium text-foreground">
              Đã hết thời gian khuyến nghị ({timeLimitMinutes} phút). Bạn vẫn có thể tiếp tục hoàn thiện và nộp bài.
            </AlertDescription>
          </Alert>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto p-3.5 sm:p-5">
        {questionId ? (
          editorMode === "structured" ? (
            <div className="space-y-4">
              {visibleSlotLabels.map((label, idx) => {
                const slotValue = slots[idx] ?? ""
                const slotWords = countWords(slotValue)
                const hintItems = buildSlotOutlineHints(task, label, outline)

                return (
                  <div
                    key={label}
                    className="space-y-2 rounded-lg border border-border bg-card p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`writing-slot-${questionId}-${idx}`}
                        className="text-xs font-semibold text-foreground"
                      >
                        {idx + 1}. {label}
                      </label>
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {slotWords} từ
                      </span>
                    </div>

                    <OutlineHintStrip items={hintItems} />

                    <Textarea
                      ref={(el) => {
                        slotRefs.current[idx] = el
                      }}
                      id={`writing-slot-${questionId}-${idx}`}
                      value={slotValue}
                      onFocus={(e) => {
                        onRegisterActiveEditor?.({
                          element: e.currentTarget,
                          onChange: (nextVal) => handlersRef.current.handleSlotChange(idx, nextVal),
                        })
                        onRecordSelection?.(e.currentTarget)
                      }}
                      onSelect={(e) => onRecordSelection?.(e.currentTarget)}
                      onKeyDown={() => onKeystroke?.()}
                      onChange={(e) => handleSlotChange(idx, e.target.value)}
                      placeholder={`Nhập phần ${label} tại đây...`}
                      {...GRAMMARLY_SUPPRESSION_PROPS}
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
              ref={freeTextareaRef}
              value={value}
              onFocus={(e) => {
                onRegisterActiveEditor?.({
                  element: e.currentTarget,
                  onChange: (nextVal) => handlersRef.current.handleFreeTextChange(nextVal),
                })
                onRecordSelection?.(e.currentTarget)
              }}
              onSelect={(e) => onRecordSelection?.(e.currentTarget)}
              onKeyDown={() => onKeystroke?.()}
              onChange={(e) => handleFreeTextChange(e.target.value)}
              placeholder={`Bắt đầu gõ bài viết ${task === "task1" ? "Task 1" : "Task 2"} của bạn tại đây...`}
              {...GRAMMARLY_SUPPRESSION_PROPS}
              className="h-full min-h-[220px] w-full resize-none border-0 font-serif text-[length:var(--exam-prose-size,1rem)] leading-[1.8] select-text focus-visible:ring-0"
            />
          )
        ) : (
          <p className="text-sm text-muted-foreground">
            Không có câu hỏi {task === "task1" ? "Task 1" : "Task 2"}.
          </p>
        )}
      </div>
    </div>
  )
}
