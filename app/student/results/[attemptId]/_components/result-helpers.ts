import { isAttemptScoreHidden, isRawAttemptScoring } from "@/lib/score-format"
import type {
  AttemptResult,
  AttemptResultDetail,
  CandidateExam,
  SkillType,
} from "@/lib/api/types"

export const TABS: Array<{ id: SkillType; label: string }> = [
  { id: "listening", label: "Listening" },
  { id: "reading", label: "Reading" },
  { id: "writing", label: "Writing" },
]

export const FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "wrong", label: "Sai" },
  { value: "correct", label: "Đúng" },
  { value: "blank", label: "Bỏ trống" },
] as const

export type FilterValue = (typeof FILTERS)[number]["value"]

export interface ResultQuestionRow {
  questionId: string
  order: number
  prompt: string
  groupType?: string
  groupInstructions?: string
  detail?: AttemptResultDetail
}

export interface ResultMetrics {
  hasScores: boolean
  isScoreHidden: boolean
  isWritingGraded: boolean
  hasWritingSection: boolean
  examTitle: string
  durationMinutes: number | undefined
  isExpired: boolean
  isPractice: boolean
  backHref: string
  backLabel: string
  canRetake: boolean
  retakeHref: string
  retakeCountLabel: string
  isRawDisplay: boolean
  rawTotal: number
  correctCount: number
  wrongCount: number
  blankCount: number
  countTotal: number
  isObjectiveEmpty: boolean
}

export function buildRowsBySkill(
  result: AttemptResult,
  exam: CandidateExam | undefined
): Record<SkillType, ResultQuestionRow[]> {
  const detailByQuestionId = new Map<string, AttemptResultDetail>()
  result.details.forEach((d) => detailByQuestionId.set(d.questionId, d))

  const rowsBySkill: Record<SkillType, ResultQuestionRow[]> = {
    listening: [],
    reading: [],
    writing: [],
  }

  if (exam) {
    // Numbering is canonical per skill (see backend normalizeExamSectionNumbering),
    // so a mixed practice (e.g. Reading + Writing) keeps 1..N inside each skill.
    const skillOrder: Record<SkillType, number> = {
      listening: 0,
      reading: 0,
      writing: 0,
    }
    exam.sections.forEach((sec) => {
      const skill = sec.skill as SkillType

      ;(sec.questionGroups ?? []).forEach((g) => {
        g.questions.forEach((q) => {
          skillOrder[skill] = (skillOrder[skill] ?? 0) + 1
          rowsBySkill[skill]?.push({
            questionId: q.id,
            order: q.questionNumber ?? skillOrder[skill],
            // The snapshot holds the prompt the candidate actually saw; fall back
            // to the live exam only for legacy attempts without a snapshot.
            prompt: detailByQuestionId.get(q.id)?.prompt || q.prompt,
            groupType: g.groupType,
            groupInstructions: g.instructions,
            detail: detailByQuestionId.get(q.id),
          })
        })
      })
    })
  }

  // Fallback: nếu exam không có (chưa tải được) → dựng rows trực tiếp từ details
  if (!exam && result.details.length > 0) {
    result.details.forEach((d, idx) => {
      const isWriting =
        d.skill === "writing" || d.groupType?.startsWith("writing_")
      const targetSkill: SkillType = isWriting
        ? "writing"
        : d.skill === "reading"
          ? "reading"
          : "listening"
      rowsBySkill[targetSkill].push({
        questionId: d.questionId,
        order: d.questionNumber ?? idx + 1,
        prompt: d.prompt || d.questionId,
        groupType: d.groupType,
        detail: d,
      })
    })
  }

  return rowsBySkill
}

function isBlankAnswer(answer: string | null | undefined): boolean {
  return !answer || answer.trim() === ""
}

function matchesResultFilter(
  row: ResultQuestionRow,
  filter: FilterValue
): boolean {
  const d = row.detail
  switch (filter) {
    case "all":
      return true
    case "correct":
      return Boolean(d?.isCorrect)
    case "wrong":
      return Boolean(d && !d.isCorrect && !isBlankAnswer(d.studentAnswer))
    case "blank":
      return !d || isBlankAnswer(d.studentAnswer)
  }
}

export function applyResultFilter(
  rows: ResultQuestionRow[],
  filter: string
): ResultQuestionRow[] {
  switch (filter) {
    case "all":
      return rows
    case "correct":
    case "wrong":
    case "blank":
      return rows.filter((r) => matchesResultFilter(r, filter))
    default:
      return rows
  }
}

export function countRowsForFilter(
  rows: ResultQuestionRow[],
  filter: FilterValue
): number {
  if (filter === "all") return rows.length
  return rows.filter((r) => matchesResultFilter(r, filter)).length
}

export function computeResultMetrics(
  result: AttemptResult,
  exam: CandidateExam | undefined
): ResultMetrics {
  const hasScores = Object.keys(result.scores ?? {}).length > 0
  const isScoreHidden = isAttemptScoreHidden(result)
  const isWritingGraded = Boolean(result.writingReview)
  const hasWritingSection =
    Boolean(exam?.sections?.some((s) => s.skill === "writing")) ||
    Boolean(result.writingReview) ||
    (result.details?.some(
      (d) => d.skill === "writing" || d.groupType?.startsWith("writing")
    ) ??
      false)
  const examTitle = exam?.title ?? result.examTitle ?? "Bài thi"
  const durationMinutes = exam?.durationMinutes ?? result.examDurationMinutes
  const isExpired = result.status === "expired"

  const isPractice =
    result.examKind === "practice" || exam?.kind === "practice"
  const backHref = isPractice ? "/student/practice" : "/student/exams"
  const backLabel = isPractice ? "Quay lại luyện tập" : "Quay lại đề thi"

  const canRetake = Boolean(result.canRetake)
  const retakeHref = result.assignmentId
    ? `/exam/start/${result.assignmentId}`
    : result.examId
      ? `/exam/start/practice/${result.examId}`
      : backHref
  const retakeCountLabel =
    typeof result.maxAttempts === "number" && result.maxAttempts > 0
      ? ` (${result.attemptsUsed ?? 1}/${result.maxAttempts})`
      : ""

  const isRawDisplay = isRawAttemptScoring({
    examKind: result.examKind,
    scoringMode: result.scoreMode,
    exam,
  })
  const rawTotal = result.totalPoints ?? result.questionCount ?? 0
  const fallbackCorrect = isScoreHidden
    ? 0
    : result.details.filter(
        (d) => !d.groupType?.startsWith("writing") && d.isCorrect
      ).length
  const fallbackBlank = isScoreHidden
    ? 0
    : result.details.filter(
        (d) =>
          !d.groupType?.startsWith("writing") &&
          (!d.studentAnswer || d.studentAnswer.trim() === "")
      ).length
  const fallbackWrong = isScoreHidden
    ? 0
    : result.details.filter(
        (d) =>
          !d.groupType?.startsWith("writing") &&
          !!d.studentAnswer &&
          d.studentAnswer.trim() !== "" &&
          !d.isCorrect
      ).length
  const correctCount = isScoreHidden ? 0 : (result.correctCount ?? fallbackCorrect)
  const wrongCount = isScoreHidden ? 0 : (result.wrongCount ?? fallbackWrong)
  const blankCount = isScoreHidden ? 0 : (result.blankCount ?? fallbackBlank)
  const countTotal = isScoreHidden ? 0 : correctCount + wrongCount + blankCount

  // Writing-only practice has no auto-gradable questions, so the correct/wrong
  // cards would read "0/0" (or "0/1" — practice attempts persist a
  // questionCount that still includes writing). Those results show the
  // teacher-graded status instead.
  const objectiveDetails = result.details.filter(
    (d) => !(d.skill === "writing" || d.groupType?.startsWith("writing"))
  )
  const isObjectiveEmpty =
    isRawDisplay && hasWritingSection && objectiveDetails.length === 0

  return {
    hasScores,
    isScoreHidden,
    isWritingGraded,
    hasWritingSection,
    examTitle,
    durationMinutes,
    isExpired,
    isPractice,
    backHref,
    backLabel,
    canRetake,
    retakeHref,
    retakeCountLabel,
    isRawDisplay,
    rawTotal,
    correctCount,
    wrongCount,
    blankCount,
    countTotal,
    isObjectiveEmpty,
  }
}
