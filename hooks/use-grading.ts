"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { queryKeys } from "@/lib/api/query-keys"
import {
  acquireGradingClaimApi,
  getPendingGradingApi,
  getPendingSpeakingApi,
  getAttemptGradingViewApi,
  getSpeakingGradingDetailApi,
  gradeWritingApi,
  releaseGradingClaimApi,
  type AcquireGradingClaimPayload,
  type GradeWritingPayload,
} from "@/lib/api/grading"
import type { GradingClaimKind, PendingGradingParams } from "@/lib/api/types"

export function usePendingGradingQuery(
  paramsOrEnabled: PendingGradingParams | boolean = {},
  enabledArg = true
) {
  const params: PendingGradingParams =
    typeof paramsOrEnabled === "boolean" ? {} : paramsOrEnabled
  const enabled = typeof paramsOrEnabled === "boolean" ? paramsOrEnabled : enabledArg

  return useQuery({
    queryKey: queryKeys.grading.pending(params),
    queryFn: () => getPendingGradingApi(params),
    enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  })
}

export function useAttemptGradingViewQuery(attemptId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.grading.detail(attemptId),
    queryFn: () => getAttemptGradingViewApi(attemptId),
    enabled: enabled && !!attemptId,
    staleTime: 30_000,
  })
}

export function usePendingSpeakingQuery(
  paramsOrEnabled: PendingGradingParams | boolean = {},
  enabledArg = true
) {
  const params: PendingGradingParams =
    typeof paramsOrEnabled === "boolean" ? {} : paramsOrEnabled
  const enabled = typeof paramsOrEnabled === "boolean" ? paramsOrEnabled : enabledArg

  return useQuery({
    queryKey: queryKeys.grading.speakingPending(params),
    queryFn: () => getPendingSpeakingApi(params),
    enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  })
}

export function useSpeakingGradingDetailQuery(attemptId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.grading.speakingDetail(attemptId),
    queryFn: () => getSpeakingGradingDetailApi(attemptId),
    enabled: enabled && !!attemptId,
    staleTime: 30_000,
  })
}

export function useGradeWritingMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: GradeWritingPayload) => gradeWritingApi(payload),
    onSuccess: (_data, payload) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.grading.pendingAll })
      queryClient.invalidateQueries({ queryKey: queryKeys.grading.detail(payload.attemptId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.attempts.result(payload.attemptId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.attempts.submissionsAll })
      queryClient.invalidateQueries({ queryKey: queryKeys.attempts.review(payload.attemptId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.assignments.progressAll })
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all })
    },
  })
}

export function useAcquireGradingClaimMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: AcquireGradingClaimPayload) => acquireGradingClaimApi(payload),
    onSuccess: (_data, payload) => {
      if (payload.kind === "speaking") {
        queryClient.invalidateQueries({ queryKey: queryKeys.grading.speakingPendingAll })
        queryClient.invalidateQueries({
          queryKey: queryKeys.grading.speakingDetail(payload.attemptId),
        })
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.grading.pendingAll })
        queryClient.invalidateQueries({ queryKey: queryKeys.grading.detail(payload.attemptId) })
      }
    },
  })
}

export function useReleaseGradingClaimMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      attemptId,
      kind = "writing",
    }: {
      attemptId: string
      kind?: GradingClaimKind
    }) => releaseGradingClaimApi(attemptId, kind),
    onSuccess: (_data, vars) => {
      if (vars.kind === "speaking") {
        queryClient.invalidateQueries({ queryKey: queryKeys.grading.speakingPendingAll })
        queryClient.invalidateQueries({
          queryKey: queryKeys.grading.speakingDetail(vars.attemptId),
        })
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.grading.pendingAll })
        queryClient.invalidateQueries({ queryKey: queryKeys.grading.detail(vars.attemptId) })
      }
    },
  })
}
