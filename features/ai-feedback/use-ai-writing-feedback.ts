"use client"

import * as React from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { useSafeQueryClient } from "@/features/writing-revision/hooks/use-revision"
import {
  getAiWritingFeedbackApi,
  requestAiWritingFeedbackApi,
} from "@/lib/api/ai-feedback"
import { queryKeys } from "@/lib/api/query-keys"

export function useAiWritingFeedbackQuery(attemptId: string, enabled = true) {
  const { queryClient, hasProvider } = useSafeQueryClient()
  const prevStatusRef = React.useRef<string | undefined>(undefined)

  const query = useQuery(
    {
      queryKey: queryKeys.aiWritingFeedback.detail(attemptId),
      queryFn: () => getAiWritingFeedbackApi(attemptId),
      enabled: hasProvider && enabled && Boolean(attemptId),
      refetchInterval: (q) => {
        if (q.state.error) return false
        const status = q.state.data?.feedback?.status
        return status === "queued" || status === "running" ? 2500 : false
      },
      refetchOnWindowFocus: false,
    },
    queryClient
  )

  React.useEffect(() => {
    const nextStatus = query.data?.feedback?.status
    const prevStatus = prevStatusRef.current
    prevStatusRef.current = nextStatus
    if (
      hasProvider &&
      (prevStatus === "queued" || prevStatus === "running") &&
      (nextStatus === "succeeded" || nextStatus === "failed")
    ) {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.grading.detail(attemptId),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.ai.quotaMe(),
      })
    }
  }, [query.data?.feedback?.status, hasProvider, queryClient, attemptId])

  return query
}

export function useRequestAiWritingFeedbackMutation(attemptId: string) {
  const { queryClient } = useSafeQueryClient()
  return useMutation(
    {
      mutationFn: () => requestAiWritingFeedbackApi(attemptId),
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.aiWritingFeedback.detail(attemptId),
        })
        void queryClient.invalidateQueries({
          queryKey: queryKeys.ai.quotaMe(),
        })
        void queryClient.invalidateQueries({
          queryKey: queryKeys.grading.detail(attemptId),
        })
      },
    },
    queryClient
  )
}
