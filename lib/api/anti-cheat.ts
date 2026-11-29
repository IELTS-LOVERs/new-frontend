import { apiClient } from "./client"
import type { AntiCheatEvent, ExamKind } from "./types"

export interface RecordAntiCheatEventPayload {
  attemptId: string
  type: AntiCheatEvent["type"]
  timestamp?: string
  metadata?: Record<string, unknown>
}

export async function recordAntiCheatEventApi(
  payload: RecordAntiCheatEventPayload
): Promise<{ recorded: boolean; suspiciousFlag: boolean }> {
  const { data } = await apiClient<{ recorded: boolean; suspiciousFlag: boolean }>(
    "/api/anti-cheat/events",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export interface SuspiciousAttemptReport {
  studentId?: string
  studentEmail?: string | null
  riskScore?: number
  riskTier?: AntiCheatRiskTier
  attemptId: string
  studentName: string
  examTitle: string
  submittedAt: string | null
  totalEvents: number
  eventsByType: Record<string, number>
}

export async function getSuspiciousAttemptsApi(limit = 50): Promise<SuspiciousAttemptReport[]> {
  const { data } = await apiClient<SuspiciousAttemptReport[]>(
    `/api/anti-cheat/suspicious?limit=${limit}`
  )
  return data
}


export type AntiCheatRiskTier = "low" | "medium" | "high"
export type AntiCheatReviewStatus = "pending" | "confirmed_violation" | "dismissed_false_positive" | "retake_required"

export interface AntiCheatReview {
  status: AntiCheatReviewStatus
  reviewedBy?: string | null
  reviewedAt?: string | null
  note?: string | null
}

export interface AntiCheatTriageItem extends SuspiciousAttemptReport {
  studentId: string
  studentEmail?: string | null
  examId: string
  examKind: ExamKind
  skills: string[]
  attemptStatus: "in_progress" | "submitted" | "expired"
  startedAt: string
  durationSeconds: number | null
  expectedDurationSeconds: number
  overallBand: number | null
  studentBaselineBand: number | null
  riskScore: number
  riskTier: AntiCheatRiskTier
  riskReasons: string[]
  clusterCount: number
  antiCheatReview: AntiCheatReview
  assignmentId?: string | null
  riskContributions?: Array<{ code: string; points: number }>
}

export interface AntiCheatTriageParams {
  page?: number
  limit?: number
  riskTier?: AntiCheatRiskTier | "actionable" | "all"
  reviewStatus?: AntiCheatReviewStatus | "resolved" | "all"
  attemptStatus?: "in_progress" | "submitted" | "all"
  eventType?: AntiCheatEvent["type"] | "all"
  search?: string
  sort?: "risk_desc" | "recent_desc"
}

export interface AntiCheatTriageMeta {
  total: number
  page: number
  limit: number
  totalPages: number
  summaryCounts?: Partial<Record<AntiCheatRiskTier | "pending" | "resolved", number>>
}

export async function getAntiCheatTriageApi(params: AntiCheatTriageParams = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value))
  }
  const query = search.size ? `?${search}` : ""
  const { data, meta } = await apiClient<AntiCheatTriageItem[]>(`/api/anti-cheat/triage${query}`)
  return { items: data, meta: meta as AntiCheatTriageMeta | undefined }
}

export interface TriageAttemptPayload {
  status: AntiCheatReviewStatus
  note?: string
}

export async function triageAttemptApi(attemptId: string, payload: TriageAttemptPayload) {
  const { data } = await apiClient<{ attemptId: string; antiCheatReview: AntiCheatReview }>(
    `/api/anti-cheat/attempts/${attemptId}/triage`,
    { method: "PATCH", body: JSON.stringify(payload) }
  )
  return data
}

export { getAttemptEventsApi, type AttemptEventsResult } from "./attempts"
export type ExamEventItem = AntiCheatEvent
