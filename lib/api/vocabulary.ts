import { apiClient } from "./client"
import type {
  BulkSaveVocabularyPayload,
  BulkSaveVocabularyResponse,
  DeleteVocabularyResponse,
  ExistsVocabularyResponse,
  ListVocabularyParams,
  ListVocabularyResponse,
  ReviewVocabularyPayload,
  ReviewVocabularyResponse,
  SaveVocabularyPayload,
  SaveVocabularyResponse,
  UpdateVocabularyPayload,
  UpdateVocabularyResponse,
  VocabularyReviewQueueResponse,
  VocabularyStatsDto,
  VocabularyTagsResponse,
} from "./types"

export async function saveVocabularyApi(
  payload: SaveVocabularyPayload
): Promise<SaveVocabularyResponse> {
  const { data } = await apiClient<SaveVocabularyResponse>("/api/vocabulary", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function bulkSaveVocabularyApi(
  payload: BulkSaveVocabularyPayload
): Promise<BulkSaveVocabularyResponse> {
  const { data } = await apiClient<BulkSaveVocabularyResponse>(
    "/api/vocabulary/bulk",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function listVocabularyApi(
  params: ListVocabularyParams = {}
): Promise<ListVocabularyResponse> {
  const search = new URLSearchParams()
  if (params.status) search.set("status", params.status)
  if (params.tag?.trim()) search.set("tag", params.tag.trim())
  if (params.search?.trim()) search.set("search", params.search.trim())
  if (params.sort) search.set("sort", params.sort)
  if (params.page && params.page > 0) search.set("page", String(params.page))
  if (params.limit && params.limit > 0) search.set("limit", String(params.limit))
  const qs = search.toString()
  const { data } = await apiClient<ListVocabularyResponse>(
    `/api/vocabulary${qs ? `?${qs}` : ""}`
  )
  return data
}

export async function getVocabularyStatsApi(): Promise<VocabularyStatsDto> {
  const { data } = await apiClient<VocabularyStatsDto>("/api/vocabulary/stats")
  return data
}

export async function getVocabularyTagsApi(): Promise<VocabularyTagsResponse> {
  const { data } = await apiClient<VocabularyTagsResponse>("/api/vocabulary/tags")
  return data
}

export async function checkVocabularyExistsApi(
  keys: readonly string[] | string
): Promise<ExistsVocabularyResponse> {
  const csv =
    typeof keys === "string"
      ? keys.trim()
      : keys.map((k) => k.trim()).filter(Boolean).join(",")
  const search = new URLSearchParams()
  if (csv) search.set("keys", csv)
  const qs = search.toString()
  const { data } = await apiClient<ExistsVocabularyResponse>(
    `/api/vocabulary/exists${qs ? `?${qs}` : ""}`
  )
  return data
}

export async function getVocabularyReviewQueueApi(
  limit?: number
): Promise<VocabularyReviewQueueResponse> {
  const search = new URLSearchParams()
  if (limit && limit > 0) search.set("limit", String(limit))
  const qs = search.toString()
  const { data } = await apiClient<VocabularyReviewQueueResponse>(
    `/api/vocabulary/review-queue${qs ? `?${qs}` : ""}`
  )
  return data
}

export async function reviewVocabularyApi(
  id: string,
  payload: ReviewVocabularyPayload
): Promise<ReviewVocabularyResponse> {
  const { data } = await apiClient<ReviewVocabularyResponse>(
    `/api/vocabulary/${id}/review`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function updateVocabularyApi(
  id: string,
  payload: UpdateVocabularyPayload
): Promise<UpdateVocabularyResponse> {
  const { data } = await apiClient<UpdateVocabularyResponse>(
    `/api/vocabulary/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function deleteVocabularyApi(
  id: string
): Promise<DeleteVocabularyResponse> {
  const { data } = await apiClient<DeleteVocabularyResponse>(
    `/api/vocabulary/${id}`,
    {
      method: "DELETE",
    }
  )
  return data
}
