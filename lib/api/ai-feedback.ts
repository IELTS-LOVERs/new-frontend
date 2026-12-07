import { apiClient } from "./client"
import type {
  GetAiSpeakingFeedbackResponse,
  GetAiWritingFeedbackResponse,
  RequestAiSpeakingFeedbackPayload,
  RequestAiSpeakingFeedbackResponse,
  RequestAiWritingFeedbackResponse,
} from "./types"

export async function requestAiWritingFeedbackApi(
  attemptId: string
): Promise<RequestAiWritingFeedbackResponse> {
  const { data } = await apiClient<RequestAiWritingFeedbackResponse>(
    "/api/ai-feedback/writing",
    {
      method: "POST",
      body: JSON.stringify({ attemptId }),
    }
  )
  return data
}

export async function getAiWritingFeedbackApi(
  attemptId: string
): Promise<GetAiWritingFeedbackResponse> {
  const { data } = await apiClient<GetAiWritingFeedbackResponse>(
    `/api/ai-feedback/writing/${attemptId}`
  )
  return data
}

export async function requestSpeakingAiFeedback(
  payload: RequestAiSpeakingFeedbackPayload
): Promise<RequestAiSpeakingFeedbackResponse> {
  const { data } = await apiClient<RequestAiSpeakingFeedbackResponse>(
    "/api/ai-feedback/speaking",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export const requestAiSpeakingFeedbackApi = requestSpeakingAiFeedback

export async function getSpeakingAiFeedback(
  attemptId: string
): Promise<GetAiSpeakingFeedbackResponse> {
  const { data } = await apiClient<GetAiSpeakingFeedbackResponse>(
    `/api/ai-feedback/speaking/${attemptId}`
  )
  return data
}

export const getAiSpeakingFeedbackApi = getSpeakingAiFeedback
