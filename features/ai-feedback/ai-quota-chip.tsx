"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { AiFeature, FeatureQuotaUsage } from "@/lib/api/types/ai"
import { cn } from "@/lib/utils"
import { useMyAiQuotaQuery } from "./use-ai-job"

export interface AiQuotaChipProps {
  feature: AiFeature
  usage?: FeatureQuotaUsage | null
  isLoading?: boolean
  className?: string
}

function formatResetTimeVn(resetAt?: string): string {
  if (!resetAt) return "00:00 (giờ Việt Nam)"
  const date = new Date(resetAt)
  if (Number.isNaN(date.getTime())) return "00:00 (giờ Việt Nam)"
  try {
    const hm = new Intl.DateTimeFormat("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Ho_Chi_Minh",
    }).format(date)
    return `${hm} (giờ Việt Nam)`
  } catch {
    return "00:00 (giờ Việt Nam)"
  }
}

export function AiQuotaChip({
  feature,
  usage: usageProp,
  isLoading: isLoadingProp,
  className,
}: AiQuotaChipProps) {
  const shouldFetch = usageProp === undefined && !isLoadingProp
  const quotaQuery = useMyAiQuotaQuery(shouldFetch)

  const loading = isLoadingProp ?? (shouldFetch && quotaQuery.isLoading)
  const usage = usageProp ?? quotaQuery.data?.items?.[feature]

  if (loading) {
    return <Skeleton className={cn("h-6 w-36 rounded-md", className)} />
  }

  if (!usage) {
    return null
  }

  if (usage.tier === "STAFF" || usage.daily.limit === null) {
    return (
      <Badge variant="categoryBlue" className={cn("tabular-nums", className)}>
        Không giới hạn lượt AI
      </Badge>
    )
  }

  const remaining = Math.max(0, usage.daily.limit - usage.daily.used)
  const isExhausted = remaining === 0
  const resetText = formatResetTimeVn(usage.resetAt)
  const monthlyText =
    usage.monthly.limit !== null
      ? `Tháng này: ${usage.monthly.used}/${usage.monthly.limit} lượt`
      : "Tháng này: không giới hạn"

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant={isExhausted ? "warning" : "categoryBlue"}
          className={cn("cursor-default tabular-nums", className)}
        >
          {isExhausted
            ? `Hết lượt hôm nay (0/${usage.daily.limit})`
            : `Còn ${remaining}/${usage.daily.limit} lượt hôm nay`}
        </Badge>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        <span>
          {monthlyText} · Đặt lại lúc {resetText}
        </span>
      </TooltipContent>
    </Tooltip>
  )
}
