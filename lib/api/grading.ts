import { apiClient } from "./client"
import type {
  AttemptGradingView,
  GradingClaim,
  GradingClaimKind,
  PendingGradingParams,
  PendingSpeakingResponse,
  PendingSpeakingSubmission,
  PendingWritingSubmission,
  SpeakingGradingDetail,
  Task1CriteriaComments,
  Task2CriteriaComments,
  WritingTask1Criteria,
  WritingTask2Criteria,
} from "./types"

export function isGraderModeUser(
  user: { role?: string; teacherProfile?: { mode?: string } | null } | null | undefined
): boolean {
  return user?.role === "teacher" && user?.teacherProfile?.mode === "grader"
}

export async function getPendingGradingApi(params: PendingGradingParams = {}): Promise<{
  items: PendingWritingSubmission[]
  totalPending: number
}> {
  const search = new URLSearchParams()
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  if (params.classId) search.set("classId", params.classId)
  if (params.examId) search.set("examId", params.examId)
  if (params.search) search.set("search", params.search)
  if (params.suspicious) search.set("suspicious", params.suspicious)
  if (params.excludeClaimed) search.set("excludeClaimed", params.excludeClaimed)
  const qs = search.toString()
  const { data, meta } = await apiClient<PendingWritingSubmission[]>(
    `/api/grading/pending${qs ? `?${qs}` : ""}`
  )
  return { items: data, totalPending: (meta as { totalPending?: number } | undefined)?.totalPending ?? data.length }
}

export async function getAttemptGradingViewApi(attemptId: string): Promise<AttemptGradingView> {
  const { data } = await apiClient<AttemptGradingView>(`/api/attempts/${attemptId}/grading`)
  return {
    ...data,
    writingTasks: (data.writingTasks ?? []).map((task) => ({
      ...task,
      promptDoc: task.promptDoc ?? null,
      instructions: task.instructions ?? null,
      instructionsDoc: task.instructionsDoc ?? null,
      writingTaskType: task.writingTaskType ?? null,
      media: task.media ?? [],
    })),
  }
}

export interface GradeWritingPayload {
  attemptId: string
  task1?: {
    score: number
    comment?: string
    criteria?: WritingTask1Criteria
    criteriaComments?: Task1CriteriaComments
  }
  task2?: {
    score: number
    comment?: string
    criteria?: WritingTask2Criteria
    criteriaComments?: Task2CriteriaComments
  }
  errorTags?: string[]
  generalFeedback?: string
}

export interface GradeWritingResult {
  id: string
  attemptId: string
  task1Score?: number
  task2Score?: number
  overallWritingScore: number
  attemptOverallBand: number | null
  nextPendingAttemptId?: string | null
}

export async function gradeWritingApi(payload: GradeWritingPayload): Promise<GradeWritingResult> {
  const { data } = await apiClient<GradeWritingResult>("/api/writing-reviews", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export interface AcquireGradingClaimPayload {
  forceTakeOver?: boolean
  attemptId: string
  kind?: GradingClaimKind
}

export interface AcquireGradingClaimResult {
  claim: Omit<GradingClaim, "heldByMe">
  heldByMe: boolean
}

export async function acquireGradingClaimApi(
  payload: AcquireGradingClaimPayload
): Promise<AcquireGradingClaimResult> {
  const { data } = await apiClient<AcquireGradingClaimResult>("/api/grading/claims", {
    method: "POST",
    body: JSON.stringify({ ...payload, kind: payload.kind ?? "writing" }),
  })
  return data
}

export async function releaseGradingClaimApi(
  attemptId: string,
  kind: GradingClaimKind = "writing"
): Promise<{ released: boolean }> {
  const { data } = await apiClient<{ released: boolean }>(
    `/api/grading/claims/${attemptId}/${kind}`,
    {
      method: "DELETE",
    }
  )
  return data
}

export async function getPendingSpeaking(
  params: PendingGradingParams = {}
): Promise<PendingSpeakingResponse> {
  const search = new URLSearchParams()
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  if (params.classId) search.set("classId", params.classId)
  if (params.examId) search.set("examId", params.examId)
  if (params.search) search.set("search", params.search)
  if (params.suspicious) search.set("suspicious", params.suspicious)
  if (params.excludeClaimed) search.set("excludeClaimed", params.excludeClaimed)
  const qs = search.toString()
  const { data, meta } = await apiClient<PendingSpeakingSubmission[]>(
    `/api/grading/speaking/pending${qs ? `?${qs}` : ""}`
  )
  return {
    items: data,
    totalPending: (meta as { totalPending?: number } | undefined)?.totalPending ?? data.length,
  }
}

export const getPendingSpeakingApi = getPendingSpeaking

export async function getSpeakingGradingDetail(
  attemptId: string
): Promise<SpeakingGradingDetail> {
  const { data } = await apiClient<SpeakingGradingDetail>(
    `/api/attempts/${attemptId}/speaking-grading`
  )
  return data
}

export const getSpeakingGradingDetailApi = getSpeakingGradingDetail
