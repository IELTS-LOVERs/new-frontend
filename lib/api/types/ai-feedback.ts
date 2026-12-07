import type { FeatureQuotaUsage } from "./ai"

export const AI_WRITING_ERROR_CATEGORIES = [
  "grammar",
  "vocabulary",
  "collocation",
  "spelling",
  "punctuation",
  "cohesion",
  "task_response",
  "register",
] as const

export type AiWritingErrorCategory = (typeof AI_WRITING_ERROR_CATEGORIES)[number]
export type AiWritingErrorSeverity = "minor" | "major"
export type AiWritingFeedbackStatus = "queued" | "running" | "succeeded" | "failed"

export const AI_WRITING_ERROR_CATEGORY_LABELS: Record<
  AiWritingErrorCategory,
  string
> = {
  grammar: "Ngữ pháp",
  vocabulary: "Từ vựng",
  collocation: "Kết hợp từ",
  spelling: "Chính tả",
  punctuation: "Dấu câu",
  cohesion: "Liên kết",
  task_response: "Đáp ứng đề",
  register: "Văn phong",
}

export interface AiWritingTaskCriteria {
  ta?: number
  tr?: number
  cc: number
  lr: number
  gra: number
}

export interface AiWritingTaskCriteriaComments {
  ta?: string
  tr?: string
  cc: string
  lr: string
  gra: string
}

export interface AiWritingErrorItem {
  quote: string
  category: AiWritingErrorCategory
  severity: AiWritingErrorSeverity
  explanationVi: string
  correction: string
  start: number | null
  end: number | null
  unlocated?: boolean
}

export interface AiWritingBandUpRewrite {
  quote: string
  rewrite: string
  targetBand: number
  rationaleVi: string
  start: number | null
  end: number | null
}

export interface AiWritingTaskFeedback {
  task: 1 | 2
  questionId: string
  criteria: AiWritingTaskCriteria
  criteriaComments: AiWritingTaskCriteriaComments
  taskBand: number
  strengths: string[]
  priorities: string[]
  errors: AiWritingErrorItem[]
  bandUpRewrites: AiWritingBandUpRewrite[]
  overallCommentVi: string
  wordCount: number
}

export interface AiWritingUsage {
  inputTokens: number
  outputTokens: number
  costUsd: number
}

export interface AiWritingFeedback {
  id: string
  attemptId: string
  studentId: string
  requestedBy: string
  status: AiWritingFeedbackStatus
  tasks: AiWritingTaskFeedback[]
  overallWritingScore?: number
  model?: string
  promptVersion?: number
  guidelineVersion?: number
  usage?: AiWritingUsage
  runCount: number
  jobId?: string
  errorMessage?: string
  createdAt: string
  updatedAt: string
}

export interface AiWritingFeedbackSummary {
  status: AiWritingFeedbackStatus
  overallWritingScore?: number
  tasks: AiWritingTaskFeedback[]
  errorMessage?: string
  runCount: number
  updatedAt: string
}

export interface RequestAiWritingFeedbackResponse {
  jobId: string
  status: "queued"
  quota: FeatureQuotaUsage
}

export interface GetAiWritingFeedbackResponse {
  feedback: AiWritingFeedback | null
  job?: {
    id: string
    status: string
  }
}

export type AiSpeakingFeedbackStatus = "queued" | "running" | "succeeded" | "failed"
export type AiSpeakingIssueCategory = "grammar" | "vocabulary" | "coherence" | "relevance"
export type StructuredAudioIssueType =
  | "intonation"
  | "word_stress"
  | "sentence_stress"
  | "ending_sound"
  | "connected_speech"
  | "clarity"

export interface StructuredAudioIssue {
  quote: string
  startSec?: number
  issueType: StructuredAudioIssueType
  explanationVi: string
  tipVi: string
}

export interface FluencyLongPause {
  start: number
  end: number
  durationSec: number
}

export interface FluencyMetrics {
  wpm: number
  speakingSec: number
  wordCount: number
  longPauses: FluencyLongPause[]
  fillers: {
    total: number
    byWord: Record<string, number>
  }
  fillersPerMinute: number
}

export interface TranscriptSegment {
  start: number
  end: number
  text: string
}

export interface AiSpeakingProsody {
  pronunciationBand?: number
  intonationVi: string
  stressVi: string
  endingSoundsVi: string
  rhythmVi: string
  overallPronunciationVi?: string
  audioIssues: Array<StructuredAudioIssue | string>
}

export interface AiSpeakingQuestionIssue {
  quote: string
  category: AiSpeakingIssueCategory
  explanationVi: string
  better: string
}

export interface AiSpeakingUpgradedVocabulary {
  word: string
  ipa?: string
  meaningVi: string
}

export interface AiSpeakingQuestionFeedback {
  questionId: string
  recordingId: string
  part?: 1 | 2 | 3
  transcript: {
    text: string
    segments: TranscriptSegment[]
    hasNativeTimestamps: boolean
  }
  metrics: FluencyMetrics
  prosody: AiSpeakingProsody
  strengths: string[]
  issues: AiSpeakingQuestionIssue[]
  improvedAnswer: string
  improvedVocab?: string
  improvedIdea?: string
  upgradedVocabulary: AiSpeakingUpgradedVocabulary[]
}

export interface AiSpeakingCriteria {
  fc: number
  lr: number
  gra: number
  p: number
}

export interface AiSpeakingCriteriaComments {
  fc: string
  lr: string
  gra: string
  p: string
}

export interface AiSpeakingUsage {
  inputTokens: number
  outputTokens: number
  audioSeconds: number
  costUsd: number
}

export interface AiSpeakingFeedback {
  id: string
  attemptId: string
  studentId: string
  examId: string
  requestedBy: string
  status: AiSpeakingFeedbackStatus
  promptVersion: string
  guidelineVersion?: number
  model?: string
  audioModel?: string
  sttModel?: string
  perQuestion: AiSpeakingQuestionFeedback[]
  criteria?: AiSpeakingCriteria
  criteriaComments?: AiSpeakingCriteriaComments
  overallBand?: number
  overallCommentVi?: string
  usage?: AiSpeakingUsage
  runCount: number
  jobId?: string
  errorMessage?: string
  createdAt: string
  updatedAt: string
}

export interface RequestAiSpeakingFeedbackPayload {
  attemptId: string
  force?: boolean
}

export interface RequestAiSpeakingFeedbackResponse {
  jobId: string
  status: "queued"
  quota: FeatureQuotaUsage
}

export interface GetAiSpeakingFeedbackResponse {
  feedback: AiSpeakingFeedback | null
  job?: {
    id: string
    status: string
  }
}
