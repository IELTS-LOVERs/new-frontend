import { apiClient } from "./client"
import type {
  CommentDto,
  CreateDiscussionPayload,
  DiscussionListResponse,
  DiscussionRepliesResponse,
  ListDiscussionsParams,
  UnansweredDiscussionsResponse,
  UpdateDiscussionPayload,
} from "./types"

export async function listDiscussionsApi(
  params: ListDiscussionsParams & { lockedPreview?: boolean }
): Promise<DiscussionListResponse> {
  const search = new URLSearchParams()
  search.set("examId", params.examId)
  if (params.sort) search.set("sort", params.sort)
  if (params.cursor) search.set("cursor", params.cursor)
  if (params.limit) search.set("limit", String(params.limit))
  if (params.lockedPreview) search.set("lockedPreview", "1")
  const { data } = await apiClient<DiscussionListResponse>(
    `/api/discussions?${search.toString()}`
  )
  return data
}

export async function getDiscussionRepliesApi(
  commentId: string,
  cursor?: string,
  limit = 20
): Promise<DiscussionRepliesResponse> {
  const search = new URLSearchParams()
  if (cursor) search.set("cursor", cursor)
  if (limit) search.set("limit", String(limit))
  const qs = search.toString()
  const { data } = await apiClient<DiscussionRepliesResponse>(
    `/api/discussions/${commentId}/replies${qs ? `?${qs}` : ""}`
  )
  return data
}

export async function createDiscussionApi(
  payload: CreateDiscussionPayload
): Promise<CommentDto> {
  const { data } = await apiClient<CommentDto>("/api/discussions", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function updateDiscussionApi(
  commentId: string,
  payload: UpdateDiscussionPayload
): Promise<CommentDto> {
  const { data } = await apiClient<CommentDto>(`/api/discussions/${commentId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
  return data
}

export async function deleteDiscussionApi(
  commentId: string
): Promise<{ id: string; status: "deleted" }> {
  const { data } = await apiClient<{ id: string; status: "deleted" }>(
    `/api/discussions/${commentId}`,
    { method: "DELETE" }
  )
  return data
}

export async function toggleDiscussionVoteApi(
  commentId: string
): Promise<{ upvoted: boolean; upvoteCount: number }> {
  const { data } = await apiClient<{ upvoted: boolean; upvoteCount: number }>(
    `/api/discussions/${commentId}/vote`,
    { method: "POST" }
  )
  return data
}

export async function pinDiscussionApi(commentId: string): Promise<CommentDto> {
  const { data } = await apiClient<CommentDto>(`/api/discussions/${commentId}/pin`, {
    method: "POST",
  })
  return data
}

export async function unpinDiscussionApi(commentId: string): Promise<CommentDto> {
  const { data } = await apiClient<CommentDto>(`/api/discussions/${commentId}/unpin`, {
    method: "POST",
  })
  return data
}

export async function hideDiscussionApi(
  commentId: string,
  reason: string
): Promise<CommentDto> {
  const { data } = await apiClient<CommentDto>(`/api/discussions/${commentId}/hide`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  })
  return data
}

export async function restoreDiscussionApi(commentId: string): Promise<CommentDto> {
  const { data } = await apiClient<CommentDto>(
    `/api/discussions/${commentId}/restore`,
    { method: "POST" }
  )
  return data
}

export async function reportDiscussionApi(
  commentId: string
): Promise<{ id: string; reportCount: number }> {
  const { data } = await apiClient<{ id: string; reportCount: number }>(
    `/api/discussions/${commentId}/report`,
    { method: "POST" }
  )
  return data
}

export async function listUnansweredDiscussionsApi(params?: {
  page?: number
  limit?: number
}): Promise<UnansweredDiscussionsResponse> {
  const search = new URLSearchParams()
  if (params?.page) search.set("page", String(params.page))
  if (params?.limit) search.set("limit", String(params.limit))
  const qs = search.toString()
  const { data } = await apiClient<UnansweredDiscussionsResponse>(
    `/api/discussions/unanswered${qs ? `?${qs}` : ""}`
  )
  return data
}
