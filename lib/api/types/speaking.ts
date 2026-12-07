import type { RichDoc } from "./common"
import type { AiSpeakingFeedback } from "./ai-feedback"
import type { ActiveGradingClaimSummary, GradingClaim } from "./product-intelligence"

export type SpeakingRecordingMimeType = "audio/webm" | "audio/ogg" | "audio/mp4"
export type SpeakingRecordingStatus = "pending" | "uploaded" | "discarded"

export interface SpeechActivitySegment {
  start: number
  end: number
}

export interface SpeakingRecording {
  id: string
  questionId: string
  part: 1 | 2 | 3
  take: number
  durationMs: number
  speechActivity: SpeechActivitySegment[]
  isSelected: boolean
  status: SpeakingRecordingStatus
  mediaId: string
  url?: string | null
}

export interface PresignSpeakingRecordingPayload {
  questionId: string
  mimeType: string
  size: number
  durationMs?: number
}

export interface PresignSpeakingRecordingResponse {
  recordingId: string
  mediaId: string
  uploadUrl: string
  expiresIn: number
}

export interface ConfirmSpeakingRecordingPayload {
  durationMs?: number
  speechActivity?: SpeechActivitySegment[]
  select?: boolean
}

export interface ConfirmSpeakingRecordingResponse {
  recording: SpeakingRecording
  answerSaved: boolean
}

export interface SelectSpeakingRecordingResponse {
  recording: SpeakingRecording
}

export interface ListAttemptRecordingsResponse {
  items: SpeakingRecording[]
}

export type SpeakingEvaluationSource = "class_session" | "attempt"

export interface SpeakingEvaluationMarker {
  atSec: number
  note: string
}

export interface SpeakingPerQuestionFeedback {
  questionId: string
  note?: string
  markers?: SpeakingEvaluationMarker[]
}

export interface SpeakingEvaluation {
  id: string
  studentId: string
  classId: string | null
  teacherId: string
  attemptId?: string
  examId?: string
  source?: SpeakingEvaluationSource
  countsTowardBand?: boolean
  evaluatedAt: string
  sessionLabel?: string | null
  topic?: string | null
  criteria?: { fc: number; lr: number; gra: number; p: number } | null
  overallBand: number
  notes?: string | null
  nextFocus?: string | null
  audioMediaId?: string | null
  audioUrl?: string | null
  perQuestion?: SpeakingPerQuestionFeedback[]
}

export interface PendingSpeakingSubmission {
  attemptId: string
  studentName: string
  studentEmail: string
  examTitle: string
  submittedAt: string | null
  questionCount: number
  hasSuspiciousActivity: boolean
  activeClaim?: ActiveGradingClaimSummary | null
}

export interface PendingSpeakingResponse {
  items: PendingSpeakingSubmission[]
  totalPending: number
}

export interface SpeakingGradingQuestionItem {
  questionId: string
  questionNumber: number
  prompt: string
  promptDoc?: RichDoc | null
  cueCard?: string
  bulletPoints?: string[]
  recording: {
    id: string
    mediaId: string
    url: string | null
    durationMs: number
    speechActivity: SpeechActivitySegment[]
  } | null
}

export interface SpeakingGradingPart {
  part: number
  title: string
  questions: SpeakingGradingQuestionItem[]
}

export interface SpeakingGradingDetail {
  attemptId: string
  student: {
    id: string
    fullName: string
  }
  examTitle?: string
  examKind: "mock" | "practice"
  submittedAt?: string | null
  parts: SpeakingGradingPart[]
  existingEvaluation: SpeakingEvaluation | null
  aiFeedback: AiSpeakingFeedback | null
  claim: GradingClaim | null
  adjacentPending: {
    prevId: string | null
    nextId: string | null
    remainingCount: number
  }
}
