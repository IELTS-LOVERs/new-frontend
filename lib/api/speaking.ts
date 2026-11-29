import { apiClient } from "./client"
import type { PaginatedMeta } from "./assignments"
import type { SpeakingEvaluationItem } from "./types"

export interface SpeakingEvaluationInput {
  studentId: string
  classId?: string
  evaluatedAt?: string
  sessionLabel?: string
  topic?: string
  criteria?: NonNullable<SpeakingEvaluationItem["criteria"]>
  overallBand?: number
  notes?: string
  nextFocus?: string
  audioMediaId?: string
}

export interface SpeakingEvaluationBatchInput {
  classId: string
  evaluatedAt?: string
  sessionLabel?: string
  items: Array<Omit<SpeakingEvaluationInput, "classId" | "evaluatedAt" | "sessionLabel">>
}

export interface SpeakingEvaluationListParams {
  classId?: string
  studentId?: string
  page?: number
  limit?: number
}

export async function createSpeakingEvaluationApi(input: SpeakingEvaluationInput): Promise<SpeakingEvaluationItem> {
  const { data } = await apiClient<SpeakingEvaluationItem>("/api/speaking-evaluations", {
    method: "POST",
    body: JSON.stringify(input),
  })
  return data
}

export async function batchCreateSpeakingEvaluationsApi(input: SpeakingEvaluationBatchInput): Promise<SpeakingEvaluationItem[]> {
  const { data } = await apiClient<{ items: SpeakingEvaluationItem[] }>("/api/speaking-evaluations/batch", {
    method: "POST",
    body: JSON.stringify(input),
  })
  return data.items
}

export async function getSpeakingEvaluationsApi(params: SpeakingEvaluationListParams = {}) {
  const search = new URLSearchParams()
  if (params.classId) search.set("classId", params.classId)
  if (params.studentId) search.set("studentId", params.studentId)
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  const { data } = await apiClient<SpeakingEvaluationList>(
    `/api/speaking-evaluations${search.size ? `?${search}` : ""}`
  )
  return data
}

export interface SpeakingEvaluationList {
  items: SpeakingEvaluationItem[]
  pagination: PaginatedMeta
}

export interface MySpeakingEvaluations extends SpeakingEvaluationList {
  rollingSpeakingBand: number | null
}

export async function getMySpeakingEvaluationsApi(): Promise<MySpeakingEvaluations> {
  const { data } = await apiClient<MySpeakingEvaluations>("/api/speaking-evaluations/me")
  return data
}

export async function updateSpeakingEvaluationApi(
  id: string,
  input: Partial<Omit<SpeakingEvaluationInput, "studentId" | "classId">>
): Promise<SpeakingEvaluationItem> {
  const { data } = await apiClient<SpeakingEvaluationItem>(`/api/speaking-evaluations/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  })
  return data
}

export async function deleteSpeakingEvaluationApi(id: string): Promise<void> {
  await apiClient(`/api/speaking-evaluations/${id}`, { method: "DELETE" })
}
