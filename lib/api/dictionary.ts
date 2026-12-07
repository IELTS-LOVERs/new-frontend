import { apiClient } from "./client"
import type {
  DictionaryEntryDto,
  DictionaryLookupParams,
  DictionaryLookupResult,
  DictionaryTranslatePayload,
} from "./types"

export async function lookupDictionaryApi(
  params: DictionaryLookupParams
): Promise<DictionaryLookupResult> {
  const search = new URLSearchParams()
  search.set("q", params.q.trim())
  if (params.dir) {
    search.set("dir", params.dir)
  }
  const { data } = await apiClient<DictionaryLookupResult>(
    `/api/dictionary/lookup?${search.toString()}`
  )
  return data
}

export async function translateDictionaryApi(
  payload: DictionaryTranslatePayload
): Promise<DictionaryEntryDto> {
  const { data } = await apiClient<DictionaryEntryDto>(
    "/api/dictionary/translate",
    {
      method: "POST",
      body: JSON.stringify({
        text: payload.text,
        ...(payload.context !== undefined ? { context: payload.context } : {}),
        ...(payload.dir ? { dir: payload.dir } : {}),
      }),
    }
  )
  return data
}
