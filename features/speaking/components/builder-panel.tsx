"use client"

import * as React from "react"
import { IconCheck, IconRotateClockwise, IconSparkles } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  loadSpeakingBuilderDraft,
  saveSpeakingBuilderDraft,
  type SpeakingBuilderDraft,
} from "@/features/exam-engine/lib/idb"
import { SaveWordButton } from "@/features/vocabulary/components/save-word-button"
import type { SpeakingSupport } from "@/lib/api/types"
import { cn } from "@/lib/utils"

const EMPTY_DRAFT: SpeakingBuilderDraft = {
  directAnswer: "",
  reason: "",
  example: "",
  conclusion: "",
  updatedAt: 0,
}

const BUILDER_STEPS: Array<{
  key: keyof Omit<SpeakingBuilderDraft, "updatedAt">
  label: string
  pillClass: string
  placeholder: string
}> = [
  {
    key: "directAnswer",
    label: "Trả lời",
    pillClass: "bg-[var(--cat-blue)] text-[var(--cat-blue-foreground)]",
    placeholder: "Trả lời trực tiếp câu hỏi trong 1 câu ngắn...",
  },
  {
    key: "reason",
    label: "Lý do",
    pillClass: "bg-[var(--cat-teal)] text-[var(--cat-teal-foreground)]",
    placeholder: "Giải thích lý do (Because / Since / The main reason is...)",
  },
  {
    key: "example",
    label: "Ví dụ",
    pillClass: "bg-[var(--cat-blue)] text-[var(--cat-blue-foreground)]",
    placeholder: "Nêu một ví dụ cụ thể hoặc trải nghiệm cá nhân...",
  },
  {
    key: "conclusion",
    label: "Kết luận",
    pillClass: "bg-[var(--cat-teal)] text-[var(--cat-teal-foreground)]",
    placeholder: "Tóm lại cảm nhận hoặc ý chốt (So / Overall...)",
  },
]

export interface BuilderPanelProps {
  attemptId: string
  examId?: string
  questionId: string
  speakingSupport?: SpeakingSupport | null
  className?: string
}

function buildUpdatedDraft(
  base: SpeakingBuilderDraft,
  patch: Partial<Omit<SpeakingBuilderDraft, "updatedAt">>
): SpeakingBuilderDraft {
  return {
    ...base,
    ...patch,
    updatedAt: Date.now(),
  }
}

export function BuilderPanel({
  attemptId,
  examId,
  questionId,
  speakingSupport,
  className,
}: BuilderPanelProps) {
  const [draft, setDraft] = React.useState<SpeakingBuilderDraft>(EMPTY_DRAFT)
  const loadedKeyRef = React.useRef<string | null>(null)
  const editedKeyRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    let active = true
    const targetKey = `${attemptId}:${questionId}`

    void loadSpeakingBuilderDraft(attemptId, questionId).then((saved) => {
      if (!active) return
      const prevKey = loadedKeyRef.current
      loadedKeyRef.current = targetKey
      if (editedKeyRef.current === targetKey) return
      if (saved) {
        setDraft(saved)
      } else if (prevKey && prevKey !== targetKey) {
        setDraft(EMPTY_DRAFT)
      }
    })
    return () => {
      active = false
    }
  }, [attemptId, questionId])

  const updateField = (
    key: keyof Omit<SpeakingBuilderDraft, "updatedAt">,
    value: string
  ) => {
    editedKeyRef.current = `${attemptId}:${questionId}`
    const next = buildUpdatedDraft(draft, { [key]: value })
    setDraft(next)
    void saveSpeakingBuilderDraft(attemptId, questionId, next)
  }

  const handleReset = () => {
    editedKeyRef.current = `${attemptId}:${questionId}`
    const cleared = buildUpdatedDraft(EMPTY_DRAFT, {})
    setDraft(cleared)
    void saveSpeakingBuilderDraft(attemptId, questionId, cleared)
  }

  const completedSteps = BUILDER_STEPS.filter(
    (step) => draft[step.key].trim().length > 0
  ).length

  const assembledAnswer = BUILDER_STEPS.map((s) => draft[s.key].trim())
    .filter(Boolean)
    .join(" ")

  const teacherHints = speakingSupport?.builder ?? null
  const suggestedVocab = speakingSupport?.suggestedVocabulary ?? []

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {/* Progress + Reset Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-foreground">
              Lập dàn ý 4 bước
            </span>
            <Badge
              variant={completedSteps === 4 ? "success" : "secondary"}
              className="font-mono text-[11px] tabular-nums"
            >
              {completedSteps}/4 bước
            </Badge>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <IconRotateClockwise className="size-3.5" aria-hidden />
            <span>↻ Chọn lại</span>
          </Button>
        </div>

        {/* 4 horizontal progress segments */}
        <div className="grid grid-cols-4 gap-1.5" aria-hidden>
          {BUILDER_STEPS.map((step, idx) => {
            const filled = draft[step.key].trim().length > 0
            return (
              <div
                key={step.key}
                className={cn(
                  "h-1.5 rounded-full transition-colors",
                  filled
                    ? "bg-primary"
                    : idx === completedSteps
                      ? "bg-primary/25"
                      : "bg-muted"
                )}
              />
            )
          })}
        </div>
      </div>

      {/* 4 vertical step cards */}
      <div className="flex flex-col gap-3">
        {BUILDER_STEPS.map((step) => {
          const inputId = `builder-${questionId}-${step.key}`
          const hint = teacherHints?.[step.key]
          return (
            <div
              key={step.key}
              className="flex flex-col gap-1.5 rounded-lg border border-border bg-bg-subtle/45 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={inputId}
                  className={cn(
                    "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold",
                    step.pillClass
                  )}
                >
                  {step.label}
                </label>
                {draft[step.key].trim() && (
                  <IconCheck className="size-3.5 text-[var(--success)]" aria-hidden />
                )}
              </div>

              {hint && (
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground">Gợi ý:</span> {hint}
                </p>
              )}

              <Textarea
                id={inputId}
                rows={2}
                value={draft[step.key]}
                onChange={(e) => updateField(step.key, e.target.value)}
                placeholder={step.placeholder}
                className="min-h-14 resize-none rounded-md bg-surface text-xs"
              />
            </div>
          )
        })}
      </div>

      {/* Assembled Answer Preview */}
      {assembledAnswer && (
        <div
          className={cn(
            "flex flex-col gap-2 rounded-lg border p-3 text-xs",
            completedSteps === 4
              ? "border-[var(--status-success)]/40 bg-[var(--status-success-muted)]/35"
              : "border-border bg-surface"
          )}
        >
          {completedSteps === 4 ? (
            <div className="flex items-center gap-1.5 font-medium text-[var(--status-success-foreground)]">
              <IconSparkles className="size-4 shrink-0" aria-hidden />
              <span>
                Câu trả lời đã hoàn chỉnh — đọc thử 1 lần rồi bấm Bắt đầu ghi âm
              </span>
            </div>
          ) : (
            <span className="font-semibold text-foreground">
              Bản ghép tạm ({completedSteps}/4):
            </span>
          )}
          <p className="leading-relaxed text-foreground">{assembledAnswer}</p>
        </div>
      )}

      {/* Suggested Vocabulary with SaveWordButton */}
      {suggestedVocab.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <span className="text-xs font-semibold text-foreground">
            Từ vựng gợi ý
          </span>
          <div className="flex flex-wrap gap-2">
            {suggestedVocab.map((word) => (
              <div
                key={word}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs"
              >
                <span className="font-medium text-foreground">{word}</span>
                <SaveWordButton
                  word={word}
                  size="sm"
                  variant="ghost"
                  checkExists
                  payload={{
                    word,
                    meaningVi: word,
                    source: {
                      type: "speaking_builder",
                      ...(examId ? { examId } : {}),
                      attemptId,
                    },
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
