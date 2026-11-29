import type {
  AttemptResult,
  AttemptScores,
  ExamKind,
  ExamScoringMode,
  SubmissionStatus,
} from "@/lib/api/types"

/**
 * Xác định bài thi có đang bị giáo viên ẩn điểm/đáp án sau khi nộp hay không (`showScoreAfterSubmit=false`).
 * Ưu tiên flag `showScore` từ backend; fallback an toàn cho payload cũ/test không truyền `showScore`.
 */
export function isAttemptScoreHidden(
  result: Pick<
    AttemptResult,
    | "showScore"
    | "scores"
    | "examKind"
    | "correctCount"
    | "wrongCount"
    | "blankCount"
    | "rawScore"
    | "percentage"
    | "writingReview"
    | "details"
  >
): boolean {
  if (result.showScore === false) return true
  if (result.showScore === true) return false

  const hasScores = Object.keys(result.scores ?? {}).length > 0
  const hasCounts =
    result.correctCount !== undefined ||
    result.wrongCount !== undefined ||
    result.blankCount !== undefined ||
    result.rawScore !== undefined ||
    result.percentage !== undefined
  if (hasScores || hasCounts || Boolean(result.writingReview)) {
    return false
  }

  const hasRevealedDetails = (result.details ?? []).some(
    (d) =>
      d.isCorrect ||
      (d.acceptedAnswers?.length ?? 0) > 0 ||
      Boolean(d.explanation)
  )
  if (hasRevealedDetails) return false

  if (result.examKind === "practice") return false

  return true
}

export interface StudentAttemptScoreInput {
  showScore?: boolean
  status?: SubmissionStatus
  examKind?: ExamKind
  scoringMode?: ExamScoringMode
  exam?: {
    kind?: ExamKind
    skills?: string[]
  } | null
  scores?: AttemptScores | null
  correctCount?: number
  wrongCount?: number
  blankCount?: number
  rawScore?: number
  totalPoints?: number
  percentage?: number
}

export interface StudentAttemptScoreSummary {
  isPracticeAttempt: boolean
  isRawAttempt: boolean
  hasWritingSkill: boolean
  isWritingPending: boolean
  isWritingOnlyRaw: boolean
  countTotal: number
  /** Chuỗi hiển thị ở cột Overall (band, "correct/total (pct%)", hoặc "—") */
  overallText: string
  /** Trạng thái & nhãn tiếng Việt khớp với bảng kết quả */
  statusBadge: {
    status: "warning" | "danger" | "completed"
    label: string
  }
}

function formatBandScore(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—"
  return value.toFixed(1)
}

export function isRawAttemptScoring(
  item: Pick<StudentAttemptScoreInput, "examKind" | "scoringMode" | "exam">
): boolean {
  const isPracticeAttempt =
    item.examKind === "practice" || item.exam?.kind === "practice"
  return (
    item.scoringMode === "raw" ||
    (item.scoringMode !== "band" && isPracticeAttempt)
  )
}

export function formatStudentAttemptScore(
  item: StudentAttemptScoreInput
): StudentAttemptScoreSummary {
  const isPracticeAttempt =
    item.examKind === "practice" || item.exam?.kind === "practice"
  const isRawAttempt = isRawAttemptScoring(item)
  if (item.showScore === false) {
    return {
      isPracticeAttempt,
      isRawAttempt,
      hasWritingSkill: item.exam?.skills?.includes("writing") ?? false,
      isWritingPending: false,
      isWritingOnlyRaw: false,
      countTotal: 0,
      overallText: "Đang ẩn điểm",
      statusBadge: { status: "warning", label: "Đã nộp · Chưa công bố điểm" },
    }
  }

  const scores = item.scores ?? {}

  const knownSkills =
    item.exam?.skills && item.exam.skills.length > 0
      ? item.exam.skills
      : undefined
  const hasWritingScore =
    scores.writingBand != null ||
    scores.writingTask1Band != null ||
    scores.writingTask2Band != null
  const hasObjectiveBandScore =
    scores.listeningBand != null || scores.readingBand != null

  // G11 fallback: khi thiếu exam.skills, chỉ suy luận có Writing nếu đã có điểm Writing
  // hoặc bài thi band đã có điểm L/R nhưng chưa có overallBand (tránh gán nhầm bài hết giờ/điểm rỗng).
  const hasWritingSkill = knownSkills
    ? knownSkills.includes("writing")
    : hasWritingScore ||
      (!isRawAttempt &&
        scores.overallBand == null &&
        hasObjectiveBandScore)

  const isWritingPending =
    hasWritingSkill &&
    scores.writingBand == null &&
    scores.writingTask1Band == null &&
    scores.writingTask2Band == null

  const countTotal =
    (item.correctCount ?? 0) +
    (item.wrongCount ?? 0) +
    (item.blankCount ?? 0)

  const isStrictlyWritingSkills =
    knownSkills !== undefined && knownSkills.every((s) => s === "writing")
  const hasNoObjectiveScores =
    countTotal === 0 &&
    (item.rawScore ?? 0) === 0 &&
    scores.listeningRaw == null &&
    scores.readingRaw == null &&
    scores.listeningBand == null &&
    scores.readingBand == null

  const isWritingOnlyRaw =
    isRawAttempt &&
    (isStrictlyWritingSkills ||
      (knownSkills === undefined &&
        hasWritingScore &&
        hasNoObjectiveScores) ||
      (hasWritingSkill && countTotal === 0 && (item.totalPoints ?? 0) === 0))

  let overallText: string
  if (isWritingOnlyRaw) {
    overallText = formatBandScore(scores.writingBand)
  } else if (isRawAttempt) {
    if (item.correctCount !== undefined) {
      const denom =
        countTotal ||
        (item.totalPoints && item.totalPoints > 0 ? item.totalPoints : 0)
      if (denom > 0) {
        const pctSuffix =
          countTotal > 0
            ? ` (${Math.round((item.correctCount / countTotal) * 100)}%)`
            : ""
        overallText = `${item.correctCount}/${denom}${pctSuffix}`
      } else {
        overallText = "—"
      }
    } else if (item.rawScore !== undefined) {
      const denom =
        item.totalPoints !== undefined && item.totalPoints > 0
          ? item.totalPoints
          : countTotal
      const pctSuffix =
        item.percentage !== undefined ? ` (${item.percentage}%)` : ""
      if (denom > 0) {
        overallText = `${item.rawScore}/${denom}${pctSuffix}`
      } else if (item.rawScore > 0) {
        overallText = `${item.rawScore}${pctSuffix}`
      } else {
        overallText = "—"
      }
    } else {
      overallText = "—"
    }
  } else {
    overallText = formatBandScore(scores.overallBand)
  }

  const statusBadge: StudentAttemptScoreSummary["statusBadge"] = isWritingPending
    ? { status: "warning", label: "Chờ chấm Writing" }
    : item.status === "expired"
      ? { status: "danger", label: "Hết giờ" }
      : { status: "completed", label: "Đã chấm xong" }

  return {
    isPracticeAttempt,
    isRawAttempt,
    hasWritingSkill,
    isWritingPending,
    isWritingOnlyRaw,
    countTotal,
    overallText,
    statusBadge,
  }
}
