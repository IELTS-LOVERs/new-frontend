"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ApiError } from "@/lib/api/client"
import {
  checkAttemptLessonApi,
  checkWarmupLessonApi,
  getAttemptLessonApi,
  getPreLessonApi,
} from "@/lib/api/lesson"
import { queryKeys } from "@/lib/api/query-keys"
import type {
  CheckAttemptLessonPayload,
  CheckWarmupLessonPayload,
} from "@/lib/api/types"

export function usePreLessonQuery(examId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.lesson.pre(examId),
    queryFn: () => getPreLessonApi(examId),
    enabled: enabled && Boolean(examId),
    staleTime: 60_000,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status < 500) {
        return false
      }
      return failureCount < 1
    },
  })
}

export function useAttemptLessonQuery(attemptId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.lesson.attempt(attemptId),
    queryFn: () => getAttemptLessonApi(attemptId),
    enabled: enabled && Boolean(attemptId),
    staleTime: 30_000,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status < 500) {
        return false
      }
      return failureCount < 1
    },
  })
}

export function useCheckWarmupMutation(examId: string) {
  return useMutation({
    mutationFn: (payload: CheckWarmupLessonPayload) =>
      checkWarmupLessonApi(examId, payload),
  })
}

export function useCheckAttemptLessonMutation(attemptId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CheckAttemptLessonPayload) =>
      checkAttemptLessonApi(attemptId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.lesson.attempt(attemptId),
      })
    },
  })
}
