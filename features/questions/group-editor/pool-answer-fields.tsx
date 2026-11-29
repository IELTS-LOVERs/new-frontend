"use client"

import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { QuestionGroupType, QuestionItem } from "@/lib/api/types"
import type { LabelItem, PoolItem } from "./pool-config-editor"

interface PoolSelectAnswerProps {
  questionId: string
  label: string
  emptyLabel: string
  value: string
  disabled: boolean
  options: Array<{ value: string; display: string }>
  onChange: (nextValue: string) => void
}

function PoolSelectAnswer({
  questionId,
  label,
  emptyLabel,
  value,
  disabled,
  options,
  onChange,
}: PoolSelectAnswerProps) {
  return (
    <div className="flex flex-col gap-1">
      <Label
        htmlFor={`q-pool-select-${questionId}`}
        className="text-[11px] text-muted-foreground"
      >
        {label}
      </Label>
      <Select
        value={value || "__none__"}
        disabled={disabled}
        onValueChange={onChange}
      >
        <SelectTrigger
          id={`q-pool-select-${questionId}`}
          size="sm"
          className="w-full text-xs font-medium"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="__none__">{emptyLabel}</SelectItem>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.display}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}

export const POOL_ANSWER_GROUP_TYPES = new Set<QuestionGroupType>([
  "matching_headings",
  "matching_features",
  "matching_sentence_endings",
  "summary_completion_options",
  "map_labelling",
  "diagram_labelling",
])

export interface PoolMatchingAnswerFieldProps {
  question: QuestionItem
  groupType: QuestionGroupType
  examReadonly: boolean
  headingsPool: PoolItem[]
  featuresPool: PoolItem[]
  endingsPool: PoolItem[]
  optionsPool: PoolItem[]
  labels: LabelItem[]
  onUpdateQuestion: (questionId: string, patch: Partial<QuestionItem>) => void
}

export function PoolMatchingAnswerField({
  question: q,
  groupType,
  examReadonly,
  headingsPool,
  featuresPool,
  endingsPool,
  optionsPool,
  labels,
  onUpdateQuestion,
}: PoolMatchingAnswerFieldProps) {
  const accepted = q.acceptedAnswers ?? []
  const handleChange = (value: string) =>
    onUpdateQuestion(q.id, {
      acceptedAnswers: value === "__none__" ? [] : [value],
    })

  if (groupType === "matching_headings") {
    return (
      <PoolSelectAnswer
        questionId={q.id}
        label="Chọn tiêu đề đúng từ danh sách:"
        emptyLabel="-- Chọn tiêu đề --"
        value={accepted[0] || "__none__"}
        disabled={examReadonly}
        options={headingsPool.map((h) => ({
          value: h.id,
          display: `${h.id.toUpperCase()} — ${h.text}`,
        }))}
        onChange={handleChange}
      />
    )
  }

  if (groupType === "matching_features") {
    return (
      <PoolSelectAnswer
        questionId={q.id}
        label="Chọn đối tượng / đặc điểm đúng:"
        emptyLabel="-- Chọn đối tượng --"
        value={accepted[0] || "__none__"}
        disabled={examReadonly}
        options={featuresPool.map((f) => ({
          value: f.id,
          display: `${f.id} — ${f.text}`,
        }))}
        onChange={handleChange}
      />
    )
  }

  if (groupType === "matching_sentence_endings") {
    return (
      <PoolSelectAnswer
        questionId={q.id}
        label="Chọn kết thúc câu đúng:"
        emptyLabel="-- Chọn kết thúc câu --"
        value={accepted[0] || "__none__"}
        disabled={examReadonly}
        options={endingsPool.map((end) => ({
          value: end.id,
          display: `${end.id} — ${end.text}`,
        }))}
        onChange={handleChange}
      />
    )
  }

  if (groupType === "summary_completion_options") {
    return (
      <PoolSelectAnswer
        questionId={q.id}
        label="Chọn đáp án từ ngân hàng từ khóa:"
        emptyLabel="-- Chọn từ ngân hàng từ khóa --"
        value={accepted[0] || "__none__"}
        disabled={examReadonly}
        options={optionsPool.map((opt) => ({
          value: opt.id,
          display: `${opt.id} — ${opt.text}`,
        }))}
        onChange={handleChange}
      />
    )
  }

  if (groupType === "map_labelling" || groupType === "diagram_labelling") {
    return (
      <PoolSelectAnswer
        questionId={q.id}
        label="Chọn nhãn vị trí đúng:"
        emptyLabel="-- Chọn nhãn --"
        value={accepted[0] || "__none__"}
        disabled={examReadonly}
        options={labels.map((l) => ({
          value: l.id,
          display: l.label ? `${l.id} — ${l.label}` : l.id,
        }))}
        onChange={handleChange}
      />
    )
  }

  return null
}
