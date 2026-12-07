"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  bulkSaveVocabularyApi,
  checkVocabularyExistsApi,
  deleteVocabularyApi,
  getVocabularyReviewQueueApi,
  getVocabularyStatsApi,
  getVocabularyTagsApi,
  listVocabularyApi,
  reviewVocabularyApi,
  saveVocabularyApi,
  updateVocabularyApi,
} from "@/lib/api/vocabulary"
import { queryKeys } from "@/lib/api/query-keys"
import type {
  BulkSaveVocabularyPayload,
  ListVocabularyParams,
  ReviewVocabularyPayload,
  SaveVocabularyPayload,
  UpdateVocabularyPayload,
} from "@/lib/api/types"
import { normalizeLexeme } from "@/features/vocabulary/lib/sm2"

export function useVocabularyListQuery(
  params: ListVocabularyParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.vocabulary.list(params),
    queryFn: () => listVocabularyApi(params),
    enabled,
  })
}

export function useVocabularyStatsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.vocabulary.stats(),
    queryFn: getVocabularyStatsApi,
    enabled,
    staleTime: 30_000,
  })
}

export function useVocabularyTagsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.vocabulary.tags(),
    queryFn: getVocabularyTagsApi,
    enabled,
    staleTime: 60_000,
  })
}

export function useVocabularyExistsQuery(
  words: readonly string[],
  enabled = true
) {
  const keys = Array.from(
    new Set(words.map((w) => normalizeLexeme(w)).filter(Boolean))
  ).slice(0, 100)

  return useQuery({
    queryKey: queryKeys.vocabulary.exists(keys),
    queryFn: () => checkVocabularyExistsApi(keys),
    enabled: enabled && keys.length > 0,
    staleTime: 30_000,
  })
}

export function useVocabularyReviewQueueQuery(limit = 20, enabled = true) {
  return useQuery({
    queryKey: queryKeys.vocabulary.reviewQueue(limit),
    queryFn: () => getVocabularyReviewQueueApi(limit),
    enabled,
  })
}

export function useSaveVocabularyMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: SaveVocabularyPayload) => saveVocabularyApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.vocabulary.all })
    },
  })
}

export function useBulkSaveVocabularyMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: BulkSaveVocabularyPayload) =>
      bulkSaveVocabularyApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.vocabulary.all })
    },
  })
}

export function useUpdateVocabularyMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateVocabularyPayload
    }) => updateVocabularyApi(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.vocabulary.all })
    },
  })
}

export function useDeleteVocabularyMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteVocabularyApi(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.vocabulary.all })
    },
  })
}

export function useReviewVocabularyMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: ReviewVocabularyPayload
    }) => reviewVocabularyApi(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.vocabulary.stats(),
      })
      void queryClient.invalidateQueries({
        queryKey: ["vocabulary", "list"],
      })
    },
  })
}
