"use client"

import * as React from "react"
import { IconAlertTriangle } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { QuestionGroupEditor } from "@/features/questions/question-group-editor"
import type {
  ExamImportWarning,
  QuestionGroupType,
  QuestionItem,
  SkillType,
} from "@/lib/api/types"
import {
  QUESTION_GROUP_CATEGORIES,
  QUESTION_GROUP_TYPE_LABEL,
  SKILL_LABEL,
  defaultGroupConfig,
} from "@/lib/format"
import { cn, createClientId } from "@/lib/utils"
import type {
  EditableImportGroup,
  EditableImportQuestion,
} from "../lib/draft-adapter"
import { IMPORT_SKILL_BADGE_VARIANT, getWarningCodeMeta } from "../lib/import-warnings"

export interface ImportGroupCardProps {
  sectionIndex: number
  groupIndex: number
  skill: SkillType
  part?: number
  group: EditableImportGroup
  numbering: Map<string, number>
  warnings: readonly ExamImportWarning[]
  isHighlighted?: boolean
  onUpdateGroup: (
    groupIndex: number,
    updater: (prev: EditableImportGroup) => EditableImportGroup
  ) => void
  onRemoveGroup: (groupIndex: number) => void
}

const COMPLETION_GROUP_TYPES = new Set<QuestionGroupType>([
  "sentence_completion",
  "note_completion",
  "table_completion",
  "summary_completion",
  "summary_completion_options",
  "form_completion",
  "flow_chart_completion",
])

const LABELLING_GROUP_TYPES = new Set<QuestionGroupType>([
  "map_labelling",
  "diagram_labelling",
])

const MC_GROUP_TYPES = new Set<QuestionGroupType>([
  "multiple_choice_single",
  "multiple_choice_multiple",
])

export function getAllowedGroupTypes(
  skill: SkillType,
  part?: number
): QuestionGroupType[] {
  if (skill === "speaking") {
    if (part === 1 || part === 2 || part === 3) {
      return [`speaking_part_${part}` as QuestionGroupType]
    }
    return ["speaking_part_1", "speaking_part_2", "speaking_part_3"]
  }
  if (skill === "writing") {
    return ["writing_task_1", "writing_task_2"]
  }
  return QUESTION_GROUP_CATEGORIES.flatMap((c) => c.types).filter(
    (t) => !t.startsWith("speaking_part_") && !t.startsWith("writing_task_")
  )
}

export function buildConfigForGroupTypeSwitch(
  prevType: QuestionGroupType,
  nextType: QuestionGroupType,
  prevConfig: Record<string, unknown> | undefined
): Record<string, unknown> {
  const nextConfig: Record<string, unknown> = { ...defaultGroupConfig(nextType) }
  if (!prevConfig) return nextConfig

  const bothCompletion =
    COMPLETION_GROUP_TYPES.has(prevType) && COMPLETION_GROUP_TYPES.has(nextType)
  const bothWordLimit =
    (COMPLETION_GROUP_TYPES.has(prevType) || prevType === "short_answer") &&
    (COMPLETION_GROUP_TYPES.has(nextType) || nextType === "short_answer")

  if (bothCompletion) {
    for (const key of ["template", "templateDoc", "allowChangeAnswer"] as const) {
      if (prevConfig[key] !== undefined) nextConfig[key] = prevConfig[key]
    }
    if (nextType === "summary_completion_options" && prevConfig.optionsPool !== undefined) {
      nextConfig.optionsPool = prevConfig.optionsPool
    }
  }

  if (bothWordLimit) {
    for (const key of ["maxWords", "allowNumbers", "wordLimitText"] as const) {
      if (prevConfig[key] !== undefined) nextConfig[key] = prevConfig[key]
    }
  }

  if (MC_GROUP_TYPES.has(prevType) && MC_GROUP_TYPES.has(nextType)) {
    if (Array.isArray(prevConfig.options)) {
      nextConfig.options = prevConfig.options
    }
    if (nextType === "multiple_choice_multiple" && prevConfig.maxSelections !== undefined) {
      nextConfig.maxSelections = prevConfig.maxSelections
    }
  }

  if (LABELLING_GROUP_TYPES.has(prevType) && LABELLING_GROUP_TYPES.has(nextType)) {
    if (prevConfig.labels !== undefined) nextConfig.labels = prevConfig.labels
  }

  if (
    !nextType.startsWith("writing_task_") &&
    !nextType.startsWith("speaking_part_") &&
    prevConfig.imageMediaId !== undefined
  ) {
    nextConfig.imageMediaId = prevConfig.imageMediaId
  }

  if (prevType.startsWith("writing_task_") && nextType.startsWith("writing_task_")) {
    for (const key of [
      "sampleAnswer",
      "sampleAnswerDoc",
      "sampleAnswerImageMediaId",
      "sampleVisibility",
      "bandDescriptors",
    ] as const) {
      if (prevConfig[key] !== undefined) nextConfig[key] = prevConfig[key]
    }
  }

  return nextConfig
}

export function ImportGroupCard({
  sectionIndex,
  groupIndex,
  skill,
  part,
  group,
  numbering,
  warnings,
  isHighlighted = false,
  onUpdateGroup,
  onRemoveGroup,
}: ImportGroupCardProps) {
  const allowedTypes = React.useMemo(
    () => getAllowedGroupTypes(skill, part),
    [skill, part]
  )
  const typeOptions = React.useMemo(() => {
    if (allowedTypes.includes(group.groupType)) return allowedTypes
    return [group.groupType, ...allowedTypes]
  }, [allowedTypes, group.groupType])

  const handleGroupTypeChange = (nextType: string) => {
    const typed = nextType as QuestionGroupType
    if (typed === group.groupType) return
    onUpdateGroup(groupIndex, (prev) => ({
      ...prev,
      groupType: typed,
      config: buildConfigForGroupTypeSwitch(prev.groupType, typed, prev.config),
    }))
  }

  const handlePatchGroup = React.useCallback(
    (patch: Record<string, unknown>) => {
      onUpdateGroup(groupIndex, (prev) => ({
        ...prev,
        ...(patch as Partial<EditableImportGroup>),
      }))
    },
    [groupIndex, onUpdateGroup]
  )

  const handleAddQuestion = React.useCallback(() => {
    onUpdateGroup(groupIndex, (prev) => {
      const lastNumber =
        prev.questions[prev.questions.length - 1]?.questionNumber ?? 0
      const newQ: EditableImportQuestion = {
        id: createClientId("imp-q"),
        questionNumber: lastNumber + 1,
        prompt: "",
        acceptedAnswers: [],
        points: 1,
        explanation: "",
        explanationDoc: null,
      }
      return {
        ...prev,
        questions: [...prev.questions, newQ],
      }
    })
  }, [groupIndex, onUpdateGroup])

  const handleRemoveQuestion = React.useCallback(
    (questionId: string) => {
      onUpdateGroup(groupIndex, (prev) => ({
        ...prev,
        questions: prev.questions.filter((q) => q.id !== questionId),
      }))
    },
    [groupIndex, onUpdateGroup]
  )

  const handleUpdateQuestion = React.useCallback(
    (questionId: string, patch: Partial<QuestionItem>) => {
      onUpdateGroup(groupIndex, (prev) => ({
        ...prev,
        questions: prev.questions.map((q) =>
          q.id === questionId
            ? {
                ...q,
                ...patch,
                acceptedAnswers:
                  patch.acceptedAnswers ?? q.acceptedAnswers,
                explanation:
                  patch.explanation !== undefined
                    ? (patch.explanation ?? "")
                    : q.explanation,
              }
            : q
        ),
      }))
    },
    [groupIndex, onUpdateGroup]
  )

  const handleEnsureQuestionCount = React.useCallback(
    (count: number) => {
      const target = Math.max(1, Math.min(10, Math.round(count)))
      onUpdateGroup(groupIndex, (prev) => {
        if (prev.questions.length === target) return prev
        if (prev.questions.length > target) {
          return {
            ...prev,
            questions: prev.questions.slice(0, target),
          }
        }
        const added: EditableImportQuestion[] = []
        let nextNum =
          prev.questions[prev.questions.length - 1]?.questionNumber ?? 0
        for (let i = prev.questions.length; i < target; i += 1) {
          nextNum += 1
          added.push({
            id: createClientId("imp-q"),
            questionNumber: nextNum,
            prompt: "",
            acceptedAnswers: [],
            points: 1,
            explanation: "",
            explanationDoc: null,
          })
        }
        return {
          ...prev,
          questions: [...prev.questions, ...added],
        }
      })
    },
    [groupIndex, onUpdateGroup]
  )

  return (
    <section
      id={`import-group-${sectionIndex}-${groupIndex}`}
      tabIndex={-1}
      aria-label={`Nhóm ${groupIndex + 1}`}
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-surface p-3.5 transition-all outline-none",
        isHighlighted
          ? "border-primary ring-2 ring-ring/25"
          : "border-border"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={IMPORT_SKILL_BADGE_VARIANT[skill]} className="text-[11px] font-semibold">
            {SKILL_LABEL[skill]}
          </Badge>
          <span className="text-xs font-semibold text-foreground">
            Nhóm {groupIndex + 1}
          </span>
          {warnings.length > 0 && (
            <Badge variant="warning" className="text-[11px] tabular-nums">
              <IconAlertTriangle size={12} aria-hidden />
              {warnings.length} cảnh báo
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Label
            htmlFor={`group-type-${sectionIndex}-${groupIndex}`}
            className="text-xs text-muted-foreground"
          >
            Dạng câu hỏi
          </Label>
          <Select value={group.groupType} onValueChange={handleGroupTypeChange}>
            <SelectTrigger
              id={`group-type-${sectionIndex}-${groupIndex}`}
              aria-label={`Chọn dạng câu hỏi nhóm ${groupIndex + 1}`}
              size="sm"
              className="w-56 text-xs"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {typeOptions.map((type) => (
                  <SelectItem key={type} value={type}>
                    {QUESTION_GROUP_TYPE_LABEL[type] ?? type}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="flex flex-col gap-1 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)]/50 px-3 py-2">
          {warnings.map((w, idx) => {
            const meta = getWarningCodeMeta(w.code)
            return (
              <div key={`${w.path}-${idx}`} className="flex items-center gap-2 text-xs">
                <Badge variant={meta.variant} className="px-1.5 py-0 text-[10px]">
                  {meta.label}
                </Badge>
                <span className="text-foreground">{w.message}</span>
              </div>
            )
          })}
        </div>
      )}

      <QuestionGroupEditor
        group={group}
        examReadonly={false}
        numbering={numbering}
        onUpdateGroup={handlePatchGroup}
        onRemoveGroup={() => onRemoveGroup(groupIndex)}
        onAddQuestion={handleAddQuestion}
        onRemoveQuestion={handleRemoveQuestion}
        onUpdateQuestion={handleUpdateQuestion}
        onEnsureQuestionCount={handleEnsureQuestionCount}
      />
    </section>
  )
}
