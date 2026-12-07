"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { queryKeys } from "@/lib/api/query-keys"
import {
  createStudyPlanApi,
  getCurrentStudyPlanApi,
  getStudyPlanHeatmapApi,
  regenerateCurrentStudyPlanApi,
} from "@/lib/api/study-plans"
import type { CreateStudyPlanPayload } from "@/lib/api/types"

export function useCurrentStudyPlanQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.studyPlan.current(),
    queryFn: getCurrentStudyPlanApi,
    enabled,
    staleTime: 30_000,
  })
}

export function useStudyPlanHeatmapQuery(days = 180, enabled = true) {
  return useQuery({
    queryKey: queryKeys.studyPlan.heatmap({ days }),
    queryFn: () => getStudyPlanHeatmapApi({ days }),
    enabled,
    staleTime: 60_000,
  })
}

export function useCreateStudyPlanMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateStudyPlanPayload) => createStudyPlanApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.studyPlan.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.student() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all })
    },
  })
}

export function useRegenerateStudyPlanMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => regenerateCurrentStudyPlanApi(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.studyPlan.all })
    },
  })
}
