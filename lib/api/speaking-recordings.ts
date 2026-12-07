import { apiClient } from "./client"
import type {
  ConfirmSpeakingRecordingPayload,
  ConfirmSpeakingRecordingResponse,
  ListAttemptRecordingsResponse,
  PresignSpeakingRecordingPayload,
  PresignSpeakingRecordingResponse,
  SelectSpeakingRecordingResponse,
} from "./types"

export async function presignSpeakingRecordingApi(
  attemptId: string,
  payload: PresignSpeakingRecordingPayload
): Promise<PresignSpeakingRecordingResponse> {
  const { data } = await apiClient<PresignSpeakingRecordingResponse>(
    `/api/attempts/${attemptId}/recordings/presign`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function confirmSpeakingRecordingApi(
  attemptId: string,
  recordingId: string,
  payload: ConfirmSpeakingRecordingPayload = {}
): Promise<ConfirmSpeakingRecordingResponse> {
  const { data } = await apiClient<ConfirmSpeakingRecordingResponse>(
    `/api/attempts/${attemptId}/recordings/${recordingId}/confirm`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function selectSpeakingRecordingApi(
  attemptId: string,
  recordingId: string
): Promise<SelectSpeakingRecordingResponse> {
  const { data } = await apiClient<SelectSpeakingRecordingResponse>(
    `/api/attempts/${attemptId}/recordings/${recordingId}/select`,
    {
      method: "PATCH",
    }
  )
  return data
}

export async function listAttemptRecordingsApi(
  attemptId: string
): Promise<ListAttemptRecordingsResponse> {
  const { data } = await apiClient<ListAttemptRecordingsResponse>(
    `/api/attempts/${attemptId}/recordings`
  )
  return data
}
