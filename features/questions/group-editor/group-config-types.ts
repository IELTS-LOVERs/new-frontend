import type {
  CandidateQuestionGroup,
  QuestionGroup,
  QuestionGroupType,
  QuestionItem,
  RichDoc,
} from "@/lib/api/types"

export function toRoman(num: number): string {
  const romanMap: [number, string][] = [
    [10, "x"],
    [9, "ix"],
    [5, "v"],
    [4, "iv"],
    [1, "i"],
  ]
  let result = ""
  for (const [val, sym] of romanMap) {
    while (num >= val) {
      result += sym
      num -= val
    }
  }
  return result
}

export type EditableQuestionGroup =
  | QuestionGroup
  | (Omit<CandidateQuestionGroup, "questions"> & {
      questions: QuestionItem[]
    })

export interface QuestionGroupEditorProps {
  group: EditableQuestionGroup
  examReadonly: boolean
  numbering: Map<string, number>
  onUpdateGroup: (patch: Record<string, unknown>) => void
  onRemoveGroup: () => void
  onAddQuestion: () => void
  onRemoveQuestion: (questionId: string) => void
  onUpdateQuestion: (questionId: string, patch: Partial<QuestionItem>) => void
  /**
   * Optional: create/remove answer boxes so a multi-answer group has exactly
   * one question number per correct letter ("Choose TWO letters" → Q9, Q10).
   */
  onEnsureQuestionCount?: (count: number) => void
  /** Optional: persist this group into the Question Bank. */
  onSaveToBank?: () => void
  savingToBank?: boolean
}

export interface GroupConfig {
  options?: Array<{ id: string; text: string }>
  headingsPool?: Array<{ id: string; text: string }>
  featuresPool?: Array<{ id: string; text: string }>
  endingsPool?: Array<{ id: string; text: string }>
  paragraphLabels?: string[]
  optionsPool?: Array<{ id: string; text: string }>
  labels?: Array<{ id: string; label: string }>
  template?: string
  maxSelections?: number
  allowReuse?: boolean
  allowNumbers?: boolean
  allowChangeAnswer?: boolean
  maxWords?: number
  imageMediaId?: string
  templateDoc?: RichDoc | null
  [key: string]: unknown
}

export const TEMPLATE_COMPLETION_GROUP_TYPES: readonly QuestionGroupType[] = [
  "summary_completion",
  "summary_completion_options",
  "sentence_completion",
  "note_completion",
  "table_completion",
  "form_completion",
  "flow_chart_completion",
]

export function isTemplateCompletionGroupType(
  groupType: QuestionGroupType | string
): boolean {
  return (TEMPLATE_COMPLETION_GROUP_TYPES as readonly string[]).includes(
    groupType
  )
}

export function formatGroupQuestionRange(
  questions: ReadonlyArray<{ id: string; questionNumber: number }>,
  numbering: Map<string, number>
): string {
  const firstQuestion = questions[0]
  const lastQuestion = questions[questions.length - 1]
  const firstQ = firstQuestion
    ? numbering.get(firstQuestion.id) ?? firstQuestion.questionNumber
    : undefined
  const lastQ = lastQuestion
    ? numbering.get(lastQuestion.id) ?? lastQuestion.questionNumber
    : undefined
  if (!firstQ || !lastQ) return "Chưa có câu hỏi"
  return firstQ === lastQ ? `Câu ${firstQ}` : `Câu ${firstQ}–${lastQ}`
}
