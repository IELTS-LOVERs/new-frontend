import { apiClient } from "./client"
import type {
  AiHealth,
  AiJob,
  AiSettings,
  AiUsageQueryParams,
  AiUsageReport,
  MyAiQuotaResponse,
  UpdateAiSettingsPayload,
} from "./types/ai"

export async function getAiJobApi(id: string): Promise<AiJob> {
  const { data } = await apiClient<AiJob>(`/api/ai-jobs/${id}`)
  return data
}

export async function getMyAiQuotaApi(): Promise<MyAiQuotaResponse> {
  const { data } = await apiClient<MyAiQuotaResponse>("/api/ai/quota/me")
  return data
}

export async function getAdminAiSettingsApi(): Promise<AiSettings> {
  const { data } = await apiClient<AiSettings>("/api/admin/ai/settings")
  return data
}

export async function updateAdminAiSettingsApi(
  payload: UpdateAiSettingsPayload
): Promise<AiSettings> {
  const { data } = await apiClient<AiSettings>("/api/admin/ai/settings", {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  return data
}

export async function getAdminAiUsageApi(
  params: AiUsageQueryParams
): Promise<AiUsageReport> {
  const search = new URLSearchParams()
  search.set("from", params.from)
  search.set("to", params.to)
  if (params.feature) search.set("feature", params.feature)
  if (params.groupBy) search.set("groupBy", params.groupBy)

  const { data } = await apiClient<AiUsageReport>(
    `/api/admin/ai/usage?${search.toString()}`
  )
  return data
}

export async function cancelAdminAiJobApi(id: string): Promise<AiJob> {
  const { data } = await apiClient<AiJob>(`/api/admin/ai/jobs/${id}/cancel`, {
    method: "POST",
  })
  return data
}

export async function getAdminAiHealthApi(): Promise<AiHealth> {
  const { data } = await apiClient<AiHealth>("/api/admin/ai/health")
  return data
}
