"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { queryKeys } from "@/lib/api/query-keys"
import {
  batchCreateSpeakingEvaluationsApi,
  createSpeakingEvaluationApi,
  deleteSpeakingEvaluationApi,
  getMySpeakingEvaluationsApi,
  getSpeakingEvaluationsApi,
  type SpeakingEvaluationListParams,
} from "@/lib/api/speaking"

export function useSpeakingEvaluationsQuery(params: SpeakingEvaluationListParams = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.speaking.list(params),
    queryFn: () => getSpeakingEvaluationsApi(params),
    enabled,
  })
}

export function useMySpeakingEvaluationsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.speaking.me(),
    queryFn: getMySpeakingEvaluationsApi,
    enabled,
  })
}

function useInvalidateSpeaking() {
  const client = useQueryClient()
  return () => Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.speaking.all }),
    client.invalidateQueries({ queryKey: queryKeys.analytics.all }),
    client.invalidateQueries({ queryKey: queryKeys.practice.all }),
    client.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
  ])
}

export function useCreateSpeakingEvaluationMutation() {
  const invalidate = useInvalidateSpeaking()
  return useMutation({ mutationFn: createSpeakingEvaluationApi, onSuccess: invalidate })
}

export function useBatchCreateSpeakingEvaluationsMutation() {
  const invalidate = useInvalidateSpeaking()
  return useMutation({ mutationFn: batchCreateSpeakingEvaluationsApi, onSuccess: invalidate })
}

export function useDeleteSpeakingEvaluationMutation() {
  const invalidate = useInvalidateSpeaking()
  return useMutation({ mutationFn: deleteSpeakingEvaluationApi, onSuccess: invalidate })
}
