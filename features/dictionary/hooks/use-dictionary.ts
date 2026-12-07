"use client"

import { useMutation, useQuery } from "@tanstack/react-query"
import { lookupDictionaryApi, translateDictionaryApi } from "@/lib/api/dictionary"
import { queryKeys } from "@/lib/api/query-keys"
import type {
  DictionaryDir,
  DictionaryTranslatePayload,
} from "@/lib/api/types"
import { normalizeLexeme } from "@/features/vocabulary/lib/sm2"

export const DICTIONARY_LOOKUP_STALE_MS = 24 * 60 * 60 * 1000
export const MAX_LOOKUP_WORDS = 3
export const MAX_LOOKUP_CHARS = 60

export function countLookupWords(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).filter(Boolean).length
}

export function isQuickLookupEligible(text: string): boolean {
  const trimmed = text.trim()
  if (!trimmed || trimmed.length > MAX_LOOKUP_CHARS) return false
  const words = countLookupWords(trimmed)
  if (words < 1 || words > MAX_LOOKUP_WORDS) return false
  return normalizeLexeme(trimmed).length > 0
}

export function useLookupDictionaryQuery(
  queryText: string,
  dir: DictionaryDir = "en-vi",
  enabled = true
) {
  const trimmed = queryText.trim()
  const key = normalizeLexeme(trimmed)
  const eligible = enabled && isQuickLookupEligible(trimmed)

  return useQuery({
    queryKey: queryKeys.dictionary.lookup(dir, key || trimmed.toLowerCase()),
    queryFn: () => lookupDictionaryApi({ q: trimmed, dir }),
    enabled: eligible,
    staleTime: DICTIONARY_LOOKUP_STALE_MS,
  })
}

export function useTranslateDictionaryMutation() {
  return useMutation({
    mutationFn: (payload: DictionaryTranslatePayload) =>
      translateDictionaryApi(payload),
  })
}
