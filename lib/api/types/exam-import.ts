import type { FeatureQuotaUsage } from "./ai"
import type { RichDoc, SkillType } from "./common"
import type {
  BandConversion,
  ExamKind,
  ExamMetadata,
  ExamScoringMode,
  IExamCurriculum,
  IExamPostSubmissionResources,
  IWritingDiscipline,
  QuestionGroupConfig,
  QuestionGroupType,
  SpeakingSupport,
} from "./exam"

export const EXAM_IMPORT_STATUSES = [
  "uploaded",
  "extracting",
  "parsing",
  "ready",
  "failed",
  "committed",
] as const

export type ExamImportStatus = (typeof EXAM_IMPORT_STATUSES)[number]

export const EXAM_IMPORT_SOURCE_TYPES = ["docx", "pdf", "text", "images"] as const
export type ExamImportSourceType = (typeof EXAM_IMPORT_SOURCE_TYPES)[number]

export const EXAM_IMPORT_WARNING_CODES = [
  "missing_answer",
  "needs_image",
  "needs_audio",
  "low_confidence_type",
  "count_mismatch",
  "points_over_40",
  "unsupported_block",
] as const

export type ExamImportWarningCode = (typeof EXAM_IMPORT_WARNING_CODES)[number]

export interface ExamImportWarning {
  path: string
  code: ExamImportWarningCode
  message: string
}

export interface ExamImportHints {
  kind: ExamKind
  skill?: SkillType
  title?: string
}

export interface ExamImportListSource {
  originalName: string
  mimeType?: string
  size: number
  pageCount?: number
  visionPageCount?: number
}

export interface ExamImportDetailSource extends ExamImportListSource {
  mediaId?: string
  mediaIds?: string[]
  rawText?: string
}

export interface ExamImportExtracted {
  textChars: number
  pagesNeedingVision: number[]
  embeddedImageMediaIds: string[]
  storageKey?: string
  preview?: string
}

export interface ExamImportError {
  code: string
  message: string
}

export interface ExamImportDraftQuestion {
  _id?: string | null
  questionNumber: number
  prompt: string
  promptDoc?: RichDoc | null
  acceptedAnswers?: string[]
  points?: number
  explanation?: string | null
  explanationDoc?: RichDoc | null
  mediaIds?: string[]
  speakingSupport?: SpeakingSupport | null
}

export interface ExamImportDraftGroup {
  _id?: string | null
  groupType: QuestionGroupType
  instructions?: string
  instructionsDoc?: RichDoc | null
  config?: QuestionGroupConfig
  questions?: ExamImportDraftQuestion[]
}

export interface ExamImportDraftSection {
  _id?: string | null
  skill: SkillType
  part: number
  title?: string
  instructions?: string | null
  instructionsDoc?: RichDoc | null
  passageText?: string | null
  passageDoc?: RichDoc | null
  transcript?: string | null
  audioIntroEndSeconds?: number | null
  mediaIds?: string[]
  questionGroups?: ExamImportDraftGroup[]
}

export interface ExamImportDraft extends ExamMetadata {
  title: string
  description?: string | null
  bannerUrl?: string | null
  kind?: ExamKind
  scoringMode?: ExamScoringMode
  bandConversion?: BandConversion | null
  disableTextSelection?: boolean
  listeningAudioMediaId?: string | null
  isPremium?: boolean
  curriculum?: IExamCurriculum | null
  topicTags?: string[] | null
  writingDiscipline?: IWritingDiscipline | null
  postSubmissionResources?: IExamPostSubmissionResources | null
  durationMinutes?: number
  sections: ExamImportDraftSection[]
}

export interface ExamImportListItem {
  id: string
  status: ExamImportStatus
  sourceType: ExamImportSourceType
  source: ExamImportListSource
  hints: ExamImportHints
  warningsCount: number
  attemptCount: number
  aiJobId?: string
  examId?: string
  error?: ExamImportError
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface ExamImportDetail {
  id: string
  status: ExamImportStatus
  sourceType: ExamImportSourceType
  source: ExamImportDetailSource
  hints: ExamImportHints
  extracted?: ExamImportExtracted
  draft?: ExamImportDraft
  warnings: ExamImportWarning[]
  attemptCount: number
  aiJobId?: string
  error?: ExamImportError
  examId?: string
  createdAt: string
  updatedAt: string
}

export interface CreateExamImportPayload {
  mediaId?: string
  sourceType?: ExamImportSourceType
  mediaIds?: string[]
  rawText?: string
  hints: ExamImportHints
}

export interface CreateExamImportResponse {
  id: string
  status: "uploaded"
  aiJobId: string
  quota: FeatureQuotaUsage
}

export interface ListExamImportsParams {
  page?: number
  limit?: number
  status?: ExamImportStatus
}

export interface ListExamImportsResponse {
  items: ExamImportListItem[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface PatchExamImportDraftResponse {
  draft: ExamImportDraft
  warnings: ExamImportWarning[]
}

export interface CommitExamImportResponse {
  examId: string
}

export interface RetryExamImportResponse {
  id: string
  status: "uploaded"
  aiJobId: string
  attemptCount: number
}
