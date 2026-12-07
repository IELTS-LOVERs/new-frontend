import { apiClient } from "./client"
import type {
  CreateStudyPlanPayload,
  CreateStudyPlanResponse,
  CurrentStudyPlanResponse,
  PracticeHeatmapResponse,
} from "./types"

export async function getCurrentStudyPlanApi(): Promise<CurrentStudyPlanResponse> {
  const { data } = await apiClient<CurrentStudyPlanResponse>("/api/study-plans/current")
  return data
}

export async function createStudyPlanApi(
  payload: CreateStudyPlanPayload
): Promise<CreateStudyPlanResponse> {
  const { data } = await apiClient<CreateStudyPlanResponse>("/api/study-plans", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function regenerateCurrentStudyPlanApi(): Promise<CreateStudyPlanResponse> {
  const { data } = await apiClient<CreateStudyPlanResponse>(
    "/api/study-plans/current/regenerate",
    { method: "POST" }
  )
  return data
}

export async function getStudyPlanHeatmapApi(
  params: { days?: number } = {}
): Promise<PracticeHeatmapResponse> {
  const search = new URLSearchParams()
  if (params.days) search.set("days", String(params.days))
  const qs = search.toString()
  const { data } = await apiClient<PracticeHeatmapResponse>(
    `/api/study-plans/heatmap${qs ? `?${qs}` : ""}`
  )
  return data
}

export async function getStudentStudyPlanApi(
  studentId: string
): Promise<CurrentStudyPlanResponse> {
  const { data } = await apiClient<CurrentStudyPlanResponse>(
    `/api/students/${studentId}/study-plan`
  )
  return data
}

export async function regenerateStudentStudyPlanApi(
  studentId: string
): Promise<CreateStudyPlanResponse> {
  const { data } = await apiClient<CreateStudyPlanResponse>(
    `/api/students/${studentId}/study-plan/regenerate`,
    { method: "POST" }
  )
  return data
}
