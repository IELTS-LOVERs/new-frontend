import type { AttemptEventsResult } from "@/lib/api/attempts"
import type { AntiCheatEvent, AttemptResult } from "@/lib/api/types"
import { isSuspiciouslyFast } from "@/lib/format"

export interface DerivedSubmissionMetrics {
  studentName: string
  examTitle: string
  submittedAt: string | null
  startedAt: string | null
  durationSeconds: number | null
  objectiveCount: number
  answeredCount: number
  correct: number
  blank: number
  wrong: number
  objectiveTotal: number
  rawScore: number
  percentage: number
  isRawPractice: boolean
  isTooFast: boolean
  hasWriting: boolean
  writingGraded: boolean
  listeningCount: number
  readingCount: number
  writingCount: number
  events: AntiCheatEvent[]
  suspicious: boolean
  tabSwitches: number
  pastes: number
  fullscreenExits: number
  totalEvents: number
}

export function deriveSubmissionMetrics(
  result: AttemptResult,
  eventsData?: AttemptEventsResult
): DerivedSubmissionMetrics {
  const events = eventsData?.events ?? []
  const suspicious = eventsData?.suspicious ?? false
  const eventsSummary = eventsData?.summary ?? null

  const studentName = result.studentName ?? "Học sinh"
  const examTitle = result.examTitle ?? "Bài thi"
  const submittedAt = result.submittedAt ?? null
  const startedAt = result.startedAt ?? null

  const durationSeconds =
    result.durationSeconds ??
    (startedAt && submittedAt
      ? Math.max(0, Math.round((new Date(submittedAt).getTime() - new Date(startedAt).getTime()) / 1000))
      : null)

  const objectiveDetails = result.details.filter(
    (d) => !(d.skill === "writing" || d.groupType?.startsWith("writing"))
  )
  const listeningDetails = result.details.filter((d) => d.skill === "listening")
  const readingDetails = result.details.filter((d) => d.skill === "reading")
  const writingDetails = result.details.filter(
    (d) => d.skill === "writing" || d.groupType?.startsWith("writing")
  )
  const hasWriting = writingDetails.length > 0 || result.writingReview != null

  const objectiveCount = objectiveDetails.length
  const answeredCount = objectiveDetails.filter((d) => Boolean(d.studentAnswer?.trim())).length
  const correct = result.correctCount ?? objectiveDetails.filter((d) => d.isCorrect).length
  const blank =
    result.blankCount ??
    objectiveDetails.filter((d) => !d.studentAnswer || !d.studentAnswer.trim()).length
  const wrong =
    result.wrongCount ??
    objectiveDetails.filter(
      (d) => !d.isCorrect && Boolean(d.studentAnswer && d.studentAnswer.trim())
    ).length
  const objectiveTotal = result.totalPoints ?? objectiveDetails.length
  const rawScore =
    result.rawScore ?? (result.scores.listeningRaw ?? 0) + (result.scores.readingRaw ?? 0)
  const percentage =
    result.percentage ?? (objectiveTotal > 0 ? Math.round((rawScore / objectiveTotal) * 100) : 0)
  const isRawPractice = result.scoreMode === "raw" || result.examKind === "practice"

  const tabSwitches = eventsSummary
    ? eventsSummary.tabSwitchOrBlur
    : events.filter((e) => e.type === "TAB_SWITCH" || e.type === "WINDOW_BLUR").length
  const pastes = eventsSummary
    ? eventsSummary.paste
    : events.filter((e) => e.type === "PASTE").length
  const fullscreenExits = eventsSummary
    ? eventsSummary.fullscreenExit
    : events.filter((e) => e.type === "FULLSCREEN_EXIT").length
  const totalEvents = eventsSummary ? eventsSummary.totalEvents : events.length

  return {
    studentName,
    examTitle,
    submittedAt,
    startedAt,
    durationSeconds,
    objectiveCount,
    answeredCount,
    correct,
    blank,
    wrong,
    objectiveTotal,
    rawScore,
    percentage,
    isRawPractice,
    isTooFast: isSuspiciouslyFast(durationSeconds, objectiveCount),
    hasWriting,
    writingGraded: !!result.writingReview,
    listeningCount: listeningDetails.length,
    readingCount: readingDetails.length,
    writingCount: writingDetails.length,
    events,
    suspicious,
    tabSwitches,
    pastes,
    fullscreenExits,
    totalEvents,
  }
}
