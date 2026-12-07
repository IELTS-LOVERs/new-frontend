import { QUESTION_GROUP_TYPE_LABEL } from "@/lib/format"
import { isAttemptScoreHidden, isRawAttemptScoring } from "@/lib/score-format"
import type {
  AttemptResult,
  AttemptResultDetail,
  CandidateExam,
  QuestionGroupType,
  SkillType,
} from "@/lib/api/types"

export const TABS: Array<{ id: SkillType; label: string }> = [
  { id: "listening", label: "Listening" },
  { id: "reading", label: "Reading" },
  { id: "writing", label: "Writing" },
  { id: "speaking", label: "Speaking" },
]

export const FILTERS = [
  { value: "all", label: "Tất cả" },
  { value: "wrong_or_blank", label: "Chỉ xem câu sai / bỏ trống" },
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

export interface MistakeMatrixRow {
  groupType: string
  label: string
  total: number
  correct: number
  wrong: number
  blank: number
  errorCount: number
  errorRate: number
  isHighestErrorRate: boolean
}

export interface ResultMetrics {
  hasScores: boolean
  isScoreHidden: boolean
  isWritingGraded: boolean
  hasWritingSection: boolean
  isSpeakingGraded: boolean
  hasSpeakingSection: boolean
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
    speaking: [],
  }

  if (exam) {
    const skillOrder: Record<SkillType, number> = {
      listening: 0,
      reading: 0,
      writing: 0,
      speaking: 0,
    }
    exam.sections.forEach((sec) => {
      const skill = sec.skill as SkillType

      ;(sec.questionGroups ?? []).forEach((g) => {
        g.questions.forEach((q) => {
          skillOrder[skill] = (skillOrder[skill] ?? 0) + 1
          rowsBySkill[skill]?.push({
            questionId: q.id,
            order: q.questionNumber ?? skillOrder[skill],
            prompt: detailByQuestionId.get(q.id)?.prompt || q.prompt,
            groupType: g.groupType,
            groupInstructions: g.instructions,
            detail: detailByQuestionId.get(q.id),
          })
        })
      })
    })
  }

  if (!exam && result.details.length > 0) {
    result.details.forEach((d, idx) => {
      const isWriting =
        d.skill === "writing" || d.groupType?.startsWith("writing_")
      const isSpeaking =
        d.skill === "speaking" || d.groupType?.startsWith("speaking_")
      const targetSkill: SkillType = isSpeaking
        ? "speaking"
        : isWriting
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
    case "wrong_or_blank":
      return !d || !d.isCorrect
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
    case "wrong_or_blank":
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

export function computeMistakeMatrix(
  details: readonly AttemptResultDetail[]
): MistakeMatrixRow[] {
  const buckets = new Map<
    string,
    { total: number; correct: number; wrong: number; blank: number }
  >()

  for (const d of details) {
    if (
      d.skill === "writing" ||
      d.skill === "speaking" ||
      d.groupType?.startsWith("writing") ||
      d.groupType?.startsWith("speaking")
    ) {
      continue
    }
    const key = d.groupType?.trim() || "other"
    let bucket = buckets.get(key)
    if (!bucket) {
      bucket = { total: 0, correct: 0, wrong: 0, blank: 0 }
      buckets.set(key, bucket)
    }
    bucket.total += 1
    if (d.isCorrect) {
      bucket.correct += 1
    } else if (isBlankAnswer(d.studentAnswer)) {
      bucket.blank += 1
    } else {
      bucket.wrong += 1
    }
  }

  if (buckets.size === 0) return []

  const rows = Array.from(buckets.entries()).map(([groupType, stats]) => {
    const errorCount = stats.wrong + stats.blank
    const errorRate =
      stats.total > 0 ? Math.round((errorCount / stats.total) * 100) : 0
    const label =
      QUESTION_GROUP_TYPE_LABEL[groupType as QuestionGroupType] ??
      (groupType === "other"
        ? "Dạng khác"
        : groupType.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()))

    return {
      groupType,
      label,
      total: stats.total,
      correct: stats.correct,
      wrong: stats.wrong,
      blank: stats.blank,
      errorCount,
      errorRate,
      isHighestErrorRate: false,
    }
  })

  rows.sort(
    (a, b) =>
      b.errorRate - a.errorRate ||
      b.errorCount - a.errorCount ||
      b.total - a.total
  )

  const maxErrorRate = rows[0]?.errorRate ?? 0
  if (maxErrorRate > 0) {
    for (const row of rows) {
      if (row.errorRate === maxErrorRate && row.errorCount > 0) {
        row.isHighestErrorRate = true
      }
    }
  }

  return rows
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
  const isSpeakingGraded =
    Boolean(result.speakingEvaluation) || result.scores?.speakingBand != null
  const hasSpeakingSection =
    Boolean(exam?.sections?.some((s) => s.skill === "speaking")) ||
    Boolean(result.speakingEvaluation) ||
    result.scores?.speakingBand != null ||
    (result.details?.some(
      (d) => d.skill === "speaking" || d.groupType?.startsWith("speaking")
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
  const isOpenEndedRow = (d: AttemptResultDetail) =>
    d.skill === "writing" ||
    d.skill === "speaking" ||
    Boolean(d.groupType?.startsWith("writing")) ||
    Boolean(d.groupType?.startsWith("speaking"))

  const fallbackCorrect = isScoreHidden
    ? 0
    : result.details.filter((d) => !isOpenEndedRow(d) && d.isCorrect).length
  const fallbackBlank = isScoreHidden
    ? 0
    : result.details.filter(
        (d) =>
          !isOpenEndedRow(d) &&
          (!d.studentAnswer || d.studentAnswer.trim() === "")
      ).length
  const fallbackWrong = isScoreHidden
    ? 0
    : result.details.filter(
        (d) =>
          !isOpenEndedRow(d) &&
          !!d.studentAnswer &&
          d.studentAnswer.trim() !== "" &&
          !d.isCorrect
      ).length
  const correctCount = isScoreHidden ? 0 : (result.correctCount ?? fallbackCorrect)
  const wrongCount = isScoreHidden ? 0 : (result.wrongCount ?? fallbackWrong)
  const blankCount = isScoreHidden ? 0 : (result.blankCount ?? fallbackBlank)
  const countTotal = isScoreHidden ? 0 : correctCount + wrongCount + blankCount

  const objectiveDetails = result.details.filter((d) => !isOpenEndedRow(d))
  const isObjectiveEmpty =
    isRawDisplay &&
    (hasWritingSection || hasSpeakingSection) &&
    objectiveDetails.length === 0

  return {
    hasScores,
    isScoreHidden,
    isWritingGraded,
    hasWritingSection,
    isSpeakingGraded,
    hasSpeakingSection,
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
