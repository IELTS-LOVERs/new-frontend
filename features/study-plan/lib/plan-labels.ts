import type {
  QuestionGroupType,
  SkillType,
  StudyPlanItemDto,
  WritingTaskType,
} from "@/lib/api/types"
import {
  QUESTION_GROUP_TYPE_LABEL,
  SKILL_LABEL,
  WRITING_TASK_TYPE_LABEL,
} from "@/lib/format"

export const STUDY_PLAN_WEEKDAYS: Array<{ value: number; shortLabel: string; label: string }> = [
  { value: 1, shortLabel: "T2", label: "Thứ 2" },
  { value: 2, shortLabel: "T3", label: "Thứ 3" },
  { value: 3, shortLabel: "T4", label: "Thứ 4" },
  { value: 4, shortLabel: "T5", label: "Thứ 5" },
  { value: 5, shortLabel: "T6", label: "Thứ 6" },
  { value: 6, shortLabel: "T7", label: "Thứ 7" },
  { value: 0, shortLabel: "CN", label: "Chủ nhật" },
]

export const STUDY_PLAN_SKILLS: Array<{ value: SkillType; label: string; colorVar: string }> = [
  { value: "listening", label: SKILL_LABEL.listening, colorVar: "var(--chart-listening)" },
  { value: "reading", label: SKILL_LABEL.reading, colorVar: "var(--chart-reading)" },
  { value: "writing", label: SKILL_LABEL.writing, colorVar: "var(--chart-writing)" },
  { value: "speaking", label: SKILL_LABEL.speaking, colorVar: "var(--chart-speaking)" },
]

export function getSkillBadgeVariant(
  skill: SkillType
): "categoryBlue" | "categoryTeal" | "categoryOrange" | "categoryYellow" {
  switch (skill) {
    case "listening":
      return "categoryBlue"
    case "reading":
      return "categoryTeal"
    case "writing":
      return "categoryOrange"
    case "speaking":
      return "categoryYellow"
  }
}

export function formatPlanGroupLabel(item: Pick<StudyPlanItemDto, "skill" | "groupType" | "writingTaskType" | "part">): string {
  if (item.groupType === "full_mock") {
    return "Đề thi thử Mock đầy đủ"
  }
  if (item.writingTaskType) {
    const taskPrefix = item.groupType === "writing_task_1" ? "Task 1" : item.groupType === "writing_task_2" ? "Task 2" : "Writing"
    const typeLabel =
      WRITING_TASK_TYPE_LABEL[item.writingTaskType as WritingTaskType] ?? item.writingTaskType
    return `${taskPrefix} · ${typeLabel}`
  }
  if (item.groupType) {
    return (
      QUESTION_GROUP_TYPE_LABEL[item.groupType as QuestionGroupType] ??
      item.groupType.replace(/_/g, " ")
    )
  }
  if (item.part != null) {
    return `${SKILL_LABEL[item.skill]} · Part ${item.part}`
  }
  return `Trọng tâm ${SKILL_LABEL[item.skill]}`
}

export function formatBandOptionLabel(band: number): string {
  return band.toFixed(1)
}
