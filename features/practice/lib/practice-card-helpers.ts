import { QUESTION_GROUP_TYPE_LABEL, WRITING_TASK_TYPE_LABEL } from "@/lib/format"
import type { PracticeCatalogItem, QuestionGroupType, WritingTaskType } from "@/lib/api/types"
import type { PracticeSkill } from "./practice-skill"

export interface ExamPartInfo {
  parts: number[]
  isMultiPart: boolean
  isFull: boolean
  badgeLabel: string
}

export function getExamPartInfo(
  item: PracticeCatalogItem,
  skill: PracticeSkill
): ExamPartInfo {
  if (skill === "writing") {
    const tasks = Array.from(
      new Set(
        (item.sections ?? []).filter((s) => s.skill === "writing").map((s) => s.part)
      )
    ).sort((a, b) => a - b)
    const isFull = tasks.length > 1
    return {
      parts: tasks,
      isMultiPart: isFull,
      isFull,
      badgeLabel:
        tasks.length === 0
          ? "Luyện tập Writing"
          : isFull
            ? "Đề Writing đầy đủ (Task 1 + 2)"
            : `Task ${tasks[0]}`,
    }
  }

  const skillSections = (item.sections ?? []).filter((s) => s.skill === skill)
  const partsFromSections = skillSections.map((s) => s.part)
  const allParts = Array.from(
    new Set([
      ...(item.curriculum?.part ? [item.curriculum.part] : []),
      ...(item.parts ?? []),
      ...partsFromSections,
    ])
  ).sort((a, b) => a - b)

  // Title fallback if part not specified in metadata
  if (allParts.length === 0) {
    const t = item.title.toLowerCase()
    if (skill === "reading") {
      if (t.includes("passage 1") || t.includes("part 1")) allParts.push(1)
      else if (t.includes("passage 2") || t.includes("part 2")) allParts.push(2)
      else if (t.includes("passage 3") || t.includes("part 3")) allParts.push(3)
    } else if (skill === "listening") {
      if (t.includes("part 1") || t.includes("section 1")) allParts.push(1)
      else if (t.includes("part 2") || t.includes("section 2")) allParts.push(2)
      else if (t.includes("part 3") || t.includes("section 3")) allParts.push(3)
      else if (t.includes("part 4") || t.includes("section 4")) allParts.push(4)
    } else if (skill === "speaking") {
      if (t.includes("part 1")) allParts.push(1)
      else if (t.includes("part 2")) allParts.push(2)
      else if (t.includes("part 3")) allParts.push(3)
    }
  }

  const isMultiPart = allParts.length > 1
  const isFull =
    (skill === "reading" && allParts.length >= 3) ||
    (skill === "listening" && allParts.length >= 4) ||
    (skill === "speaking" && allParts.length >= 3)

  let badgeLabel = ""
  if (isFull) {
    badgeLabel =
      skill === "reading"
        ? "Đề đầy đủ (3 Passage)"
        : skill === "speaking"
          ? "Đề đầy đủ (3 Part)"
          : "Đề đầy đủ (4 Part)"
  } else if (isMultiPart) {
    const prefix = skill === "reading" ? "Passage" : "Part"
    badgeLabel = `${prefix} ${allParts.join(", ")}`
  } else if (allParts.length === 1) {
    const prefix = skill === "reading" ? "Passage" : "Part"
    badgeLabel = `${prefix} ${allParts[0]}`
  } else {
    badgeLabel =
      skill === "reading"
        ? "Luyện tập Reading"
        : skill === "speaking"
          ? "Luyện tập Speaking"
          : "Luyện tập Listening"
  }

  return {
    parts: allParts,
    isMultiPart,
    isFull,
    badgeLabel,
  }
}

export function formatPracticeQuestionTypeLabel(type: string): string {
  const writingLabel = WRITING_TASK_TYPE_LABEL[type as WritingTaskType]
  if (writingLabel) return writingLabel
  const known = QUESTION_GROUP_TYPE_LABEL[type as QuestionGroupType]
  if (known) return known
  return type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

export function getPracticeQuestionTypeTags(
  questionTypes?: readonly string[],
  limit = 3
): string[] {
  if (!questionTypes || questionTypes.length === 0 || limit <= 0) {
    return []
  }

  const seen = new Set<string>()
  const tags: string[] = []

  for (const rawType of questionTypes) {
    const label = formatPracticeQuestionTypeLabel(rawType)
    if (!seen.has(label)) {
      seen.add(label)
      tags.push(label)
      if (tags.length >= limit) break
    }
  }

  return tags
}

const SHORT_QUESTION_TYPE_LABELS: Partial<Record<QuestionGroupType, string>> = {
  true_false_not_given: "TFNG",
  yes_no_not_given: "YNNG",
  multiple_choice_single: "MCQ",
  multiple_choice_multiple: "MCQ (nhiều)",
  matching_headings: "Matching Headings",
  matching_information: "Matching Info",
  matching_features: "Matching Features",
  matching_sentence_endings: "Sentence Endings",
  sentence_completion: "Gap Filling",
  note_completion: "Note Completion",
  table_completion: "Table Completion",
  summary_completion: "Summary Completion",
  summary_completion_options: "Summary (từ cho sẵn)",
  form_completion: "Form Completion",
  flow_chart_completion: "Flow-chart",
  map_labelling: "Map Labelling",
  diagram_labelling: "Diagram Labelling",
  short_answer: "Short Answer",
  writing_task_1: "Task 1",
  writing_task_2: "Task 2",
  speaking_part_1: "Part 1",
  speaking_part_2: "Part 2",
  speaking_part_3: "Part 3",
}

const SHORT_WRITING_SUBTYPE_LABELS: Record<WritingTaskType, string> = {
  dynamic: "Dynamic",
  static: "Static",
  maps: "Maps",
  process: "Process",
  rare: "Rare",
  opinion: "Opinion",
  discussion: "Discussion",
  two_part_questions: "Two-part",
}

export function formatPracticeQuestionTypeShortLabel(type: string): string {
  const writingShort = SHORT_WRITING_SUBTYPE_LABELS[type as WritingTaskType]
  if (writingShort) return writingShort
  const short = SHORT_QUESTION_TYPE_LABELS[type as QuestionGroupType]
  if (short) return short
  return formatPracticeQuestionTypeLabel(type)
}

export function getPracticeQuestionTypeShortTags(
  questionTypes?: readonly string[],
  limit = 4
): string[] {
  if (!questionTypes || questionTypes.length === 0 || limit <= 0) {
    return []
  }

  const seen = new Set<string>()
  const tags: string[] = []

  for (const rawType of questionTypes) {
    const label = formatPracticeQuestionTypeShortLabel(rawType)
    if (!seen.has(label)) {
      seen.add(label)
      tags.push(label)
      if (tags.length >= limit) break
    }
  }

  return tags
}
