"use client"

import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { AcceptedAnswersField } from "../accepted-answers-field"
import type { QuestionGroupType, QuestionItem } from "@/lib/api/types"
import type { MCOption, PoolItem, LabelItem } from "./pool-config-editor"
import {
  POOL_ANSWER_GROUP_TYPES,
  PoolMatchingAnswerField,
} from "./pool-answer-fields"

export interface QuestionItemAnswersProps {
  question: QuestionItem
  groupType: QuestionGroupType
  examReadonly: boolean
  maxSelections: number
  multiSelectUsedElsewhere: Set<string> | null
  mcOptions: MCOption[]
  headingsPool: PoolItem[]
  paragraphLabels: string[]
  featuresPool: PoolItem[]
  endingsPool: PoolItem[]
  optionsPool: PoolItem[]
  labels: LabelItem[]
  onUpdateQuestion: (questionId: string, patch: Partial<QuestionItem>) => void
}

const TEXT_ANSWER_TYPES = new Set<QuestionGroupType>([
  "short_answer",
  "sentence_completion",
  "summary_completion",
  "note_completion",
  "table_completion",
  "flow_chart_completion",
  "form_completion",
])

export function QuestionItemAnswers({
  question: q,
  groupType,
  examReadonly,
  maxSelections,
  multiSelectUsedElsewhere,
  mcOptions,
  headingsPool,
  paragraphLabels,
  featuresPool,
  endingsPool,
  optionsPool,
  labels,
  onUpdateQuestion,
}: QuestionItemAnswersProps) {
  const accepted = q.acceptedAnswers ?? []

  if (groupType === "multiple_choice_single") {
    return (
      <div className="flex flex-col gap-1">
        <Label className="text-[11px] text-muted-foreground">
          Chọn đáp án đúng:
        </Label>
        <div className="flex flex-wrap gap-1.5">
          {mcOptions.map((opt) => {
            const isCorrect = accepted.includes(opt.id)
            return (
              <button
                key={opt.id}
                type="button"
                disabled={examReadonly}
                onClick={() =>
                  onUpdateQuestion(q.id, { acceptedAnswers: [opt.id] })
                }
                className={cn(
                  "flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-all",
                  isCorrect
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-muted/40 text-muted-foreground hover:bg-muted"
                )}
              >
                <span>{opt.id}</span>
                {opt.text && (
                  <span className="max-w-[120px] truncate font-normal">
                    ({opt.text})
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  if (groupType === "multiple_choice_multiple") {
    return (
      <div className="flex flex-col gap-1">
        <Label className="text-[11px] text-muted-foreground">
          {multiSelectUsedElsewhere
            ? "Đáp án đúng của câu này (mỗi câu 1 chữ cái):"
            : `Chọn các đáp án đúng (tối đa ${maxSelections}):`}
        </Label>
        <div className="flex flex-wrap gap-1.5">
          {mcOptions.map((opt) => {
            const isCorrect = accepted.includes(opt.id)
            const usedElsewhere = Boolean(
              multiSelectUsedElsewhere?.has(opt.id) && !isCorrect
            )
            return (
              <button
                key={opt.id}
                type="button"
                disabled={examReadonly || usedElsewhere}
                title={
                  usedElsewhere
                    ? `${opt.id} đã là đáp án của câu khác`
                    : undefined
                }
                onClick={() => {
                  if (multiSelectUsedElsewhere) {
                    onUpdateQuestion(q.id, {
                      acceptedAnswers: isCorrect ? [] : [opt.id],
                    })
                    return
                  }
                  const nextAnswers = isCorrect
                    ? accepted.filter((a: string) => a !== opt.id)
                    : [...accepted, opt.id]
                  onUpdateQuestion(q.id, { acceptedAnswers: nextAnswers })
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-all",
                  isCorrect
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-muted/40 text-muted-foreground hover:bg-muted",
                  usedElsewhere &&
                    "cursor-not-allowed opacity-40 hover:bg-muted/40"
                )}
              >
                <span>{opt.id}</span>
                {opt.text && (
                  <span className="max-w-[120px] truncate font-normal">
                    ({opt.text})
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  if (
    groupType === "true_false_not_given" ||
    groupType === "yes_no_not_given"
  ) {
    const choices =
      groupType === "true_false_not_given"
        ? ["TRUE", "FALSE", "NOT GIVEN"]
        : ["YES", "NO", "NOT GIVEN"]
    return (
      <div className="flex flex-col gap-1">
        <Label className="text-[11px] text-muted-foreground">
          Chọn đáp án đúng:
        </Label>
        <div className="flex gap-2">
          {choices.map((val) => {
            const isCorrect = accepted.includes(val)
            return (
              <button
                key={val}
                type="button"
                disabled={examReadonly}
                onClick={() =>
                  onUpdateQuestion(q.id, { acceptedAnswers: [val] })
                }
                className={cn(
                  "rounded-md border px-3 py-1 text-xs font-bold transition-all",
                  isCorrect
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-muted/40 text-muted-foreground hover:bg-muted"
                )}
              >
                {val}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  if (groupType === "matching_information") {
    return (
      <div className="flex flex-col gap-1">
        <Label className="text-[11px] text-muted-foreground">
          Chọn đoạn văn chứa thông tin:
        </Label>
        <div className="flex flex-wrap gap-1.5">
          {paragraphLabels.map((p) => {
            const isCorrect = accepted.includes(p)
            return (
              <button
                key={p}
                type="button"
                disabled={examReadonly}
                onClick={() =>
                  onUpdateQuestion(q.id, { acceptedAnswers: [p] })
                }
                className={cn(
                  "size-7 rounded-md border font-mono text-xs font-bold transition-all",
                  isCorrect
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-muted/40 text-muted-foreground hover:bg-muted"
                )}
              >
                {p}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  if (POOL_ANSWER_GROUP_TYPES.has(groupType)) {
    return (
      <PoolMatchingAnswerField
        question={q}
        groupType={groupType}
        examReadonly={examReadonly}
        headingsPool={headingsPool}
        featuresPool={featuresPool}
        endingsPool={endingsPool}
        optionsPool={optionsPool}
        labels={labels}
        onUpdateQuestion={onUpdateQuestion}
      />
    )
  }

  if (TEXT_ANSWER_TYPES.has(groupType)) {
    return (
      <div className="flex flex-col gap-1">
        <Label className="text-[11px] text-muted-foreground">
          Đáp án đúng (mỗi dòng là một cách viết được chấp nhận):
        </Label>
        <AcceptedAnswersField
          answers={accepted}
          disabled={examReadonly}
          placeholder="VD: two decades"
          onCommit={(next) =>
            onUpdateQuestion(q.id, { acceptedAnswers: next })
          }
        />
        <p className="text-[10px] text-muted-foreground">
          Phân biệt hoa/thường: “shoe” và “Shoe” là hai đáp án khác nhau. Thêm
          cả hai nếu muốn chấp nhận cả hai.
        </p>
      </div>
    )
  }

  return null
}
