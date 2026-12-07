import { apiClient } from "./client"
import type {
  AttemptLessonResponse,
  CheckAttemptLessonPayload,
  CheckAttemptLessonResponse,
  CheckWarmupLessonPayload,
  CheckWarmupLessonResponse,
  PreLessonResponse,
  UpdateLessonProgressPayload,
  UpdateLessonProgressResponse,
} from "./types"

export async function getPreLessonApi(examId: string): Promise<PreLessonResponse> {
  const { data } = await apiClient<PreLessonResponse>(
    `/api/practice/exams/${examId}/lesson/pre`
  )
  return data
}

export async function checkWarmupLessonApi(
  examId: string,
  payload: CheckWarmupLessonPayload
): Promise<CheckWarmupLessonResponse> {
  const { data } = await apiClient<CheckWarmupLessonResponse>(
    `/api/practice/exams/${examId}/lesson/warmup/check`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function getAttemptLessonApi(
  attemptId: string
): Promise<AttemptLessonResponse> {
  const { data } = await apiClient<AttemptLessonResponse>(
    `/api/attempts/${attemptId}/lesson`
  )
  return data
}

export async function updateLessonProgressApi(
  attemptId: string,
  payload: UpdateLessonProgressPayload
): Promise<UpdateLessonProgressResponse> {
  const { data } = await apiClient<UpdateLessonProgressResponse>(
    `/api/attempts/${attemptId}/lesson/progress`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function checkAttemptLessonApi(
  attemptId: string,
  payload: CheckAttemptLessonPayload
): Promise<CheckAttemptLessonResponse> {
  const { data } = await apiClient<CheckAttemptLessonResponse>(
    `/api/attempts/${attemptId}/lesson/check`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}
