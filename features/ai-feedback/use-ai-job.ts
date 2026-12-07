"use client"

import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { getAiJobApi, getMyAiQuotaApi } from "@/lib/api/ai"
import { queryKeys } from "@/lib/api/query-keys"
import type { AiJob, AiJobStatus } from "@/lib/api/types/ai"

export function computeAiJobRefetchInterval(
  status?: AiJobStatus,
  pollCount = 0
): number | false {
  if (status === "queued" || status === "running") {
    return Math.min(5000, 2000 + Math.max(0, pollCount) * 750)
  }
  return false
}

export interface UseAiJobOptions {
  enabled?: boolean
  onSucceeded?: (job: AiJob) => void
  onFailed?: (job: AiJob) => void
}

export function useAiJob(
  jobId: string | null | undefined,
  options: UseAiJobOptions = {}
) {
  const { enabled = true, onSucceeded, onFailed } = options
  const pollCountRef = React.useRef(0)
  const notifiedIdRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    pollCountRef.current = 0
    notifiedIdRef.current = null
  }, [jobId])

  const query = useQuery({
    queryKey: queryKeys.ai.job(jobId ?? ""),
    queryFn: () => {
      pollCountRef.current += 1
      return getAiJobApi(jobId!)
    },
    enabled: Boolean(jobId) && enabled,
    refetchInterval: (q) => {
      if (q.state.error) {
        return false
      }
      const status = q.state.data?.status
      return computeAiJobRefetchInterval(status, pollCountRef.current)
    },
    refetchOnWindowFocus: false,
  })

  React.useEffect(() => {
    const job = query.data
    if (!job) return
    const key = `${job.id}:${job.status}`
    if (notifiedIdRef.current === key) return

    if (job.status === "succeeded") {
      notifiedIdRef.current = key
      onSucceeded?.(job)
    } else if (job.status === "failed" || job.status === "cancelled") {
      notifiedIdRef.current = key
      onFailed?.(job)
    }
  }, [query.data, onSucceeded, onFailed])

  return query
}

export function useMyAiQuotaQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.ai.quotaMe(),
    queryFn: getMyAiQuotaApi,
    enabled,
    staleTime: 30_000,
  })
}
