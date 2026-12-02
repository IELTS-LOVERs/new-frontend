import { apiClient } from "./client"
import type {
  AttemptGradingView,
  PendingGradingParams,
  PendingWritingSubmission,
  WritingTask1Criteria,
  WritingTask2Criteria,
} from "./types"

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
  task1?: { score: number; comment?: string; criteria?: WritingTask1Criteria }
  task2?: { score: number; comment?: string; criteria?: WritingTask2Criteria }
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
