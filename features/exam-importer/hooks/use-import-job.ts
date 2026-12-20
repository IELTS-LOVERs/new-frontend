"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  deleteExamImportApi,
  getExamImportApi,
  listExamImportsApi,
} from "@/lib/api/exam-imports"
import { queryKeys } from "@/lib/api/query-keys"
import type { ExamImportStatus, ListExamImportsParams } from "@/lib/api/types"

const POLLING_STATUSES = new Set<ExamImportStatus>([
  "uploaded",
  "extracting",
  "parsing",
])

export function shouldPollImportJobStatus(status?: ExamImportStatus): boolean {
  return Boolean(status && POLLING_STATUSES.has(status))
}

export function useImportJob(jobId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.examImports.detail(jobId ?? ""),
    queryFn: () => getExamImportApi(jobId!),
    enabled: Boolean(jobId),
    refetchInterval: (query) => {
      if (query.state.status === "error") return false
      const status = query.state.data?.status
      return shouldPollImportJobStatus(status) ? 2000 : false
    },
    refetchIntervalInBackground: false,
  })
}

export function useImportJobsList(params: ListExamImportsParams = {}) {
  return useQuery({
    queryKey: queryKeys.examImports.list(params),
    queryFn: () => listExamImportsApi(params),
    refetchInterval: (query) => {
      if (query.state.status === "error") return false
      const items = query.state.data?.items ?? []
      return items.some((item) => shouldPollImportJobStatus(item.status))
        ? 3000
        : false
    },
  })
}

export function useDeleteImportJobMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteExamImportApi(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.examImports.all })
    },
  })
}
