import { createClientId } from "@/lib/utils"
import { defaultGroupConfig, defaultGroupInstructions } from "@/lib/format"
import type {
  BankQuestionGroup,
  QuestionGroupConfig,
  QuestionGroupType,
  QuestionItem,
  RichDoc,
  SkillType,
} from "@/lib/api/types"
import type { CreateBankGroupPayload } from "@/lib/api/questions"

export interface EditorGroup {
  id: string
  groupType: QuestionGroupType
  instructions: string
  instructionsDoc?: RichDoc | null
  config: QuestionGroupConfig
  questions: QuestionItem[]
}

export function toEditorGroup(group: BankQuestionGroup): EditorGroup {
  return {
    id: group.id,
    groupType: group.groupType,
    instructions: group.instructions ?? "",
    instructionsDoc: group.instructionsDoc ?? null,
    config: (group.config ?? {}) as QuestionGroupConfig,
    questions: (group.questions ?? []).map((q, index) => ({
      id: q.id,
      questionNumber: index + 1,
      prompt: q.prompt ?? "",
      promptDoc: q.promptDoc ?? null,
      acceptedAnswers: q.acceptedAnswers ?? [],
      points: q.points ?? 1,
      explanation: q.explanation ?? undefined,
      mediaIds: q.mediaIds ?? [],
    })),
  }
}

export function emptyEditorGroup(groupType: QuestionGroupType): EditorGroup {
  const config = defaultGroupConfig(groupType) as QuestionGroupConfig
  const seededCount =
    groupType === "multiple_choice_multiple"
      ? Math.max(2, Number((config as { maxSelections?: number }).maxSelections) || 2)
      : 0
  return {
    id: createClientId("bank"),
    groupType,
    instructions: defaultGroupInstructions(groupType),
    config,
    questions: Array.from({ length: seededCount }, (_, index) => ({
      id: createClientId("bank-q"),
      questionNumber: index + 1,
      prompt: "",
      points: 1,
      acceptedAnswers: [],
    })),
  }
}

export function ensureBankGroupQuestionCount(
  prev: EditorGroup,
  count: number
): EditorGroup {
  const target = Math.max(1, Math.min(10, Math.round(count)))
  if (prev.questions.length === target) return prev
  if (prev.questions.length > target) {
    const dropped = prev.questions.slice(target)
    if (dropped.some((q) => (q.acceptedAnswers ?? []).length > 0)) {
      return prev
    }
    return { ...prev, questions: prev.questions.slice(0, target) }
  }
  const questions = [
    ...prev.questions,
    ...Array.from(
      { length: target - prev.questions.length },
      (_, index) => ({
        id: createClientId("bank-q"),
        questionNumber: prev.questions.length + index + 1,
        prompt: "",
        points: 1,
        acceptedAnswers: [],
      })
    ),
  ]
  if (prev.groupType === "multiple_choice_multiple") {
    const letters = prev.questions.flatMap(
      (question) => question.acceptedAnswers ?? []
    )
    return {
      ...prev,
      questions: questions.map((question, index) => ({
        ...question,
        acceptedAnswers: letters[index] ? [letters[index]] : [],
      })),
    }
  }
  return { ...prev, questions }
}

export function buildBankGroupPayload(
  skill: SkillType,
  part: number,
  group: EditorGroup
): CreateBankGroupPayload {
  const isWritingGroup =
    group.groupType === "writing_task_1" || group.groupType === "writing_task_2"
  return {
    skill,
    part,
    groupType: group.groupType,
    instructions: group.instructions ?? "",
    instructionsDoc: group.instructionsDoc ?? undefined,
    config: group.config ?? {},
    questions: group.questions.map((q) => ({
      prompt: q.prompt ?? "",
      promptDoc: isWritingGroup ? (q.promptDoc ?? undefined) : undefined,
      acceptedAnswers: q.acceptedAnswers ?? [],
      points: q.points ?? 1,
      explanation: q.explanation ?? undefined,
      mediaIds: q.mediaIds ?? [],
    })),
  }
}
