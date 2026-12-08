"use client"

import * as React from "react"
import { IconPlus, IconTrash } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RichTextFormatBar } from "@/features/exam-engine/components/rich-text-format-bar"
import { RICH_EDITOR_ENABLED } from "@/features/rich-text/feature-flag"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import type { QuestionGroupType, QuestionItem } from "@/lib/api/types"
import type { LabelItem, MCOption, PoolItem } from "./pool-config-editor"
import { QuestionItemAnswers } from "./question-item-answers"

export interface QuestionItemListProps {
  questions: QuestionItem[]
  groupType: QuestionGroupType
  numbering: Map<string, number>
  examReadonly: boolean
  richMedia?: Record<string, string>
  maxSelections?: number
  mcOptions: MCOption[]
  headingsPool: PoolItem[]
  paragraphLabels: string[]
  featuresPool: PoolItem[]
  endingsPool: PoolItem[]
  optionsPool: PoolItem[]
  labels: LabelItem[]
  onAddQuestion: () => void
  onRemoveQuestion: (questionId: string) => void
  onUpdateQuestion: (questionId: string, patch: Partial<QuestionItem>) => void
}

export function QuestionItemList({
  questions,
  groupType,
  numbering,
  examReadonly,
  richMedia,
  maxSelections = 2,
  mcOptions,
  headingsPool,
  paragraphLabels,
  featuresPool,
  endingsPool,
  optionsPool,
  labels,
  onAddQuestion,
  onRemoveQuestion,
  onUpdateQuestion,
}: QuestionItemListProps) {
  const isMCMultiple = groupType === "multiple_choice_multiple"
  const isWriting =
    groupType === "writing_task_1" || groupType === "writing_task_2"
  const richEditorEnabled =
    RICH_EDITOR_ENABLED && process.env.NEXT_PUBLIC_RICH_EDITOR !== "false"
  const listContainerRef = React.useRef<HTMLDivElement | null>(null)

  return (
    <div ref={listContainerRef} className="flex flex-col gap-2 pt-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-xs font-bold text-foreground">
          Danh sách câu hỏi trong nhóm ({questions.length})
        </Label>
        <div className="flex flex-wrap items-center gap-2">
          {!isWriting && !examReadonly && (
            <RichTextFormatBar
              containerRef={listContainerRef}
              disabled={examReadonly}
            />
          )}
          {!examReadonly && (
            <Button
              variant="outline"
              size="sm"
              onClick={onAddQuestion}
              className="h-7 gap-1 border-primary/30 text-xs text-primary"
            >
              <IconPlus size={12} /> Thêm câu hỏi
            </Button>
          )}
        </div>
      </div>

      {questions.length > 0 && (
        <div className="divide-y divide-border border-t border-border">
          {questions.map((q) => {
            const qNum = numbering.get(q.id) ?? q.questionNumber
            const multiSelectUsedElsewhere =
              isMCMultiple && questions.length > 1
                ? new Set<string>(
                    questions
                      .filter((other) => other.id !== q.id)
                      .flatMap((other) => other.acceptedAnswers ?? [])
                  )
                : null

            return (
              <div key={q.id} className="flex items-start gap-2.5 py-3 last:pb-1">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 font-mono text-xs font-bold tabular-nums text-primary">
                  {qNum}
                </span>

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  {isWriting && richEditorEnabled ? (
                    <RichTextEditor
                      key={`writing-prompt-${q.id}`}
                      value={q.promptDoc ?? null}
                      legacyText={q.prompt ?? ""}
                      richMedia={richMedia}
                      disabled={examReadonly}
                      minHeight={140}
                      placeholder="Nhập đề bài Writing chi tiết..."
                      ariaLabel="Đề bài Writing"
                      onChange={(doc, plainText) =>
                        onUpdateQuestion(q.id, {
                          promptDoc: doc,
                          prompt: plainText,
                        })
                      }
                    />
                  ) : (
                    <Input
                      value={q.prompt}
                      disabled={examReadonly}
                      onChange={(e) =>
                        onUpdateQuestion(q.id, { prompt: e.target.value })
                      }
                      className="h-8 text-xs font-medium"
                      placeholder="Nội dung câu hỏi / nhận định..."
                    />
                  )}

                  <QuestionItemAnswers
                    question={q}
                    groupType={groupType}
                    examReadonly={examReadonly}
                    maxSelections={maxSelections}
                    multiSelectUsedElsewhere={multiSelectUsedElsewhere}
                    mcOptions={mcOptions}
                    headingsPool={headingsPool}
                    paragraphLabels={paragraphLabels}
                    featuresPool={featuresPool}
                    endingsPool={endingsPool}
                    optionsPool={optionsPool}
                    labels={labels}
                    onUpdateQuestion={onUpdateQuestion}
                  />

                  <div className="flex flex-col gap-1">
                    <Label className="text-[11px] font-medium text-muted-foreground">
                      Giải thích đáp án (tùy chọn)
                    </Label>
                    {richEditorEnabled ? (
                      <RichTextEditor
                        key={`${q.id}-explanation`}
                        value={q.explanationDoc ?? null}
                        legacyText={q.explanation ?? ""}
                        richMedia={richMedia}
                        disabled={examReadonly}
                        compact
                        minHeight={72}
                        placeholder="Giải thích đáp án (tùy chọn)..."
                        ariaLabel={`Giải thích đáp án câu ${qNum}`}
                        onChange={(doc, plainText) =>
                          onUpdateQuestion(q.id, {
                            explanationDoc: doc,
                            explanation: plainText,
                          })
                        }
                      />
                    ) : (
                      <Textarea
                        value={q.explanation ?? ""}
                        disabled={examReadonly}
                        rows={2}
                        aria-label={`Giải thích đáp án câu ${qNum}`}
                        onChange={(e) =>
                          onUpdateQuestion(q.id, {
                            explanation: e.target.value,
                            explanationDoc: null,
                          })
                        }
                        className="resize-y text-xs leading-relaxed text-muted-foreground"
                        placeholder="Giải thích đáp án (tùy chọn)..."
                      />
                    )}
                  </div>
                </div>

                {!examReadonly && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Xóa câu hỏi"
                    onClick={() => onRemoveQuestion(q.id)}
                    className="mt-1 text-muted-foreground hover:text-destructive"
                  >
                    <IconTrash size={13} aria-hidden />
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
