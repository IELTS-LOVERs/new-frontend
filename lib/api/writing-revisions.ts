import { apiClient } from "./client"
import type {
  GetWritingRevisionsResponse,
  ImportAiSuggestionsPayload,
  ImportAiSuggestionsResponse,
  ResolveWritingSuggestionPayload,
  ResolveWritingSuggestionResponse,
  UpdateWritingRevisionPayload,
  WritingRevision,
} from "./types"

export async function getWritingRevisionsApi(
  attemptId: string
): Promise<GetWritingRevisionsResponse> {
  const { data } = await apiClient<GetWritingRevisionsResponse>(
    `/api/writing-revisions/${attemptId}`
  )
  return data
}

export async function updateWritingRevisionApi(
  attemptId: string,
  task: 1 | 2,
  payload: UpdateWritingRevisionPayload
): Promise<WritingRevision> {
  const { data } = await apiClient<WritingRevision>(
    `/api/writing-revisions/${attemptId}/${task}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function resolveWritingSuggestionApi(
  attemptId: string,
  task: 1 | 2,
  payload: ResolveWritingSuggestionPayload
): Promise<ResolveWritingSuggestionResponse> {
  const { data } = await apiClient<ResolveWritingSuggestionResponse>(
    `/api/writing-revisions/${attemptId}/${task}/resolve`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function importAiSuggestionsApi(
  attemptId: string,
  task: 1 | 2,
  payload: ImportAiSuggestionsPayload = {}
): Promise<ImportAiSuggestionsResponse> {
  const { data } = await apiClient<ImportAiSuggestionsResponse>(
    `/api/writing-revisions/${attemptId}/${task}/import-ai`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}
