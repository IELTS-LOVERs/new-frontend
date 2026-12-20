export const AI_FEATURES = [
  "writing_feedback",
  "speaking_feedback",
  "dictionary_ai",
  "exam_import",
] as const

export type AiFeature = (typeof AI_FEATURES)[number]

export type AiJobType =
  | "writing_feedback"
  | "speaking_feedback"
  | "exam_import_parse"
  | "exam_import"
  | "dictionary_ai"

export type AiJobStatus =
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled"

export interface AiJob {
  id: string
  type: AiJobType
  status: AiJobStatus
  progress: number
  stage?: string
  attempts: number
  error?: { code: string; message: string }
  resultRef?: { collection: string; id: string }
  createdAt: string
  updatedAt: string
}

export type QuotaTier = "FREE" | "PRO" | "STAFF"

export interface FeatureQuotaUsage {
  tier: QuotaTier
  daily: { used: number; limit: number | null }
  monthly: { used: number; limit: number | null }
  resetAt: string
}

export interface MyAiQuotaResponse {
  items: Record<AiFeature, FeatureQuotaUsage>
}

export type FreeTierAccessMode = "pro_only" | "limited_free"

export interface FeatureQuotaLimit {
  daily: number
  monthly: number
}

export interface AiGuidelineEntry {
  text: string
  version: number
  updatedBy?: string
  updatedAt?: string
}

export interface AiSettings {
  _id: string
  models: {
    text: string
    vision: string
    audio: string
    audioFallback?: string
    stt: string
    sttFallback?: string
  }
  quotas: {
    FREE: Record<AiFeature, FeatureQuotaLimit>
    PRO: Record<AiFeature, FeatureQuotaLimit>
    staff: {
      unlimited: boolean
    }
  }
  guidelines: {
    writing_feedback?: AiGuidelineEntry
    speaking_feedback?: AiGuidelineEntry
  }
  featureToggles: Record<AiFeature, boolean>
  freeTierPolicy: {
    writingAccess: FreeTierAccessMode
    speakingAccess: FreeTierAccessMode
  }
  monthlyBudgetUsd?: number
  lastOkAt?: string
  lastErrorAt?: string
  updatedAt: string
}

export interface UpdateAiSettingsPayload {
  models?: {
    text?: string
    vision?: string
    audio?: string
    audioFallback?: string
    stt?: string
    sttFallback?: string
  }
  quotas?: {
    FREE?: Partial<Record<AiFeature, FeatureQuotaLimit>>
    PRO?: Partial<Record<AiFeature, FeatureQuotaLimit>>
    staff?: {
      unlimited?: boolean
    }
  }
  guidelines?: {
    writing_feedback?: { text: string }
    speaking_feedback?: { text: string }
  }
  featureToggles?: Partial<Record<AiFeature, boolean>>
  freeTierPolicy?: {
    writingAccess?: FreeTierAccessMode
    speakingAccess?: FreeTierAccessMode
  }
  monthlyBudgetUsd?: number | null
}

export type AiUsageGroupBy = "day" | "feature" | "user"

export interface AiUsageQueryParams {
  from: string
  to: string
  feature?: AiFeature
  groupBy?: AiUsageGroupBy
}

export interface AiUsageReportRow {
  key: string
  label?: string
  requests: number
  inputTokens: number
  outputTokens: number
  costUsd: number
  errorCount: number
}

export interface AiUsageReport {
  rows: AiUsageReportRow[]
  totalCostUsd: number
}

export interface AiHealth {
  configured: boolean
  enabled: boolean
  lastOkAt: string | null
  lastErrorAt: string | null
  worker: {
    enabled: boolean
    queued: number
    running: number
  }
}
