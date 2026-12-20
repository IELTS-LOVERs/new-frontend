import { apiClient } from "./client"
import type {
  CreatePlacementInvitationsPayload,
  CreatePlacementInvitationsResponse,
  CurrentPlacementResponse,
  ExamListItem,
  ListPlacementInvitationsParams,
  ListPlacementInvitationsResponse,
  PlacementInvitationDto,
  PlacementResultDto,
  StartPlacementPayload,
  StartPlacementResponse,
  UpdatePlacementInvitationPayload,
} from "./types"

export async function getCurrentPlacementApi(): Promise<CurrentPlacementResponse> {
  const { data } = await apiClient<CurrentPlacementResponse>("/api/placement/current")
  return data
}

export async function startPlacementApi(
  payload: StartPlacementPayload
): Promise<StartPlacementResponse> {
  const { data } = await apiClient<StartPlacementResponse>("/api/placement/start", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function getPlacementResultApi(attemptId: string): Promise<PlacementResultDto> {
  const { data } = await apiClient<PlacementResultDto>(`/api/placement/results/${attemptId}`)
  return data
}

export async function listTeacherPlacementInvitationsApi(
  params: ListPlacementInvitationsParams = {}
): Promise<ListPlacementInvitationsResponse> {
  const search = new URLSearchParams()
  if (params.status) search.set("status", params.status)
  if (params.classId) search.set("classId", params.classId)
  if (params.examId) search.set("examId", params.examId)
  if (params.search) search.set("search", params.search)
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  const qs = search.toString()
  const { data } = await apiClient<ListPlacementInvitationsResponse>(
    `/api/teacher/placement/invitations${qs ? `?${qs}` : ""}`
  )
  return data
}

export async function createTeacherPlacementInvitationsApi(
  payload: CreatePlacementInvitationsPayload
): Promise<CreatePlacementInvitationsResponse> {
  const { data } = await apiClient<CreatePlacementInvitationsResponse>(
    "/api/teacher/placement/invitations",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function updateTeacherPlacementInvitationApi(
  id: string,
  payload: UpdatePlacementInvitationPayload
): Promise<PlacementInvitationDto> {
  const { data } = await apiClient<PlacementInvitationDto>(
    `/api/teacher/placement/invitations/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function listPlacementExamsApi(): Promise<ExamListItem[]> {
  const { data } = await apiClient<ExamListItem[]>(
    "/api/exams?purpose=placement&status=published&limit=100"
  )
  return data
}
