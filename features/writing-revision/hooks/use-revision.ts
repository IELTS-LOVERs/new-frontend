"use client"

import * as React from "react"
import {
  QueryClient,
  QueryClientContext,
  useMutation,
  useQuery,
} from "@tanstack/react-query"
import { queryKeys } from "@/lib/api/query-keys"
import type {
  ImportAiSuggestionsPayload,
  ResolveWritingSuggestionPayload,
  UpdateWritingRevisionPayload,
} from "@/lib/api/types"
import {
  getWritingRevisionsApi,
  importAiSuggestionsApi,
  resolveWritingSuggestionApi,
  updateWritingRevisionApi,
} from "@/lib/api/writing-revisions"

let fallbackQueryClient: QueryClient | null = null

function getFallbackQueryClient(): QueryClient {
  if (!fallbackQueryClient) {
    fallbackQueryClient = new QueryClient()
  }
  return fallbackQueryClient
}

export function useSafeQueryClient(): {
  queryClient: QueryClient
  hasProvider: boolean
} {
  const ctxClient = React.useContext(QueryClientContext)
  if (ctxClient) {
    return { queryClient: ctxClient, hasProvider: true }
  }
  return { queryClient: getFallbackQueryClient(), hasProvider: false }
}

export function useWritingRevisionsQuery(attemptId: string, enabled = true) {
  const { queryClient, hasProvider } = useSafeQueryClient()
  return useQuery(
    {
      queryKey: queryKeys.writingRevisions.detail(attemptId),
      queryFn: () => getWritingRevisionsApi(attemptId),
      enabled: hasProvider && enabled && Boolean(attemptId),
      staleTime: 15_000,
    },
    queryClient
  )
}

export function useUpdateWritingRevisionMutation(attemptId: string) {
  const { queryClient } = useSafeQueryClient()
  return useMutation(
    {
      mutationFn: ({
        task,
        payload,
      }: {
        task: 1 | 2
        payload: UpdateWritingRevisionPayload
      }) => updateWritingRevisionApi(attemptId, task, payload),
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.writingRevisions.detail(attemptId),
        })
        void queryClient.invalidateQueries({
          queryKey: queryKeys.grading.detail(attemptId),
        })
        void queryClient.invalidateQueries({
          queryKey: queryKeys.attempts.result(attemptId),
        })
      },
    },
    queryClient
  )
}

export function useResolveWritingSuggestionMutation(attemptId: string) {
  const { queryClient } = useSafeQueryClient()
  return useMutation(
    {
      mutationFn: ({
        task,
        payload,
      }: {
        task: 1 | 2
        payload: ResolveWritingSuggestionPayload
      }) => resolveWritingSuggestionApi(attemptId, task, payload),
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.writingRevisions.detail(attemptId),
        })
        void queryClient.invalidateQueries({
          queryKey: queryKeys.grading.detail(attemptId),
        })
      },
    },
    queryClient
  )
}

export function useImportAiSuggestionsMutation(attemptId: string) {
  const { queryClient } = useSafeQueryClient()
  return useMutation(
    {
      mutationFn: ({
        task,
        payload,
      }: {
        task: 1 | 2
        payload?: ImportAiSuggestionsPayload
      }) => importAiSuggestionsApi(attemptId, task, payload),
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.writingRevisions.detail(attemptId),
        })
        void queryClient.invalidateQueries({
          queryKey: queryKeys.grading.detail(attemptId),
        })
      },
    },
    queryClient
  )
}
