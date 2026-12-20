"use client"

import * as React from "react"
import {
  IconAlertCircle,
  IconArrowDown,
  IconCheck,
  IconRefresh,
  IconSparkles,
} from "@tabler/icons-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { formatApiError } from "@/lib/api/error-messages"
import type { AiFeature, AiJob, FeatureQuotaUsage } from "@/lib/api/types/ai"
import { cn } from "@/lib/utils"

export interface AiRequestButtonProps {
  feature: AiFeature
  job?: AiJob | null
  quota?: FeatureQuotaUsage | null
  isSubmitting?: boolean
  submitError?: unknown
  disabled?: boolean
  idleLabel?: string
  succeededLabel?: string
  onRequest: () => void
  onScrollToResult?: (job: AiJob) => void
  className?: string
}

export function AiRequestButton({
  job,
  quota,
  isSubmitting = false,
  submitError,
  disabled = false,
  idleLabel = "Chấm bằng AI",
  succeededLabel = "Xem kết quả AI",
  onRequest,
  onScrollToResult,
  className,
}: AiRequestButtonProps) {
  const monthlyExhausted = Boolean(quota && quota.tier !== "STAFF" &&
    quota.monthly.limit !== null && quota.monthly.used >= quota.monthly.limit)
  const isQuotaExhausted = monthlyExhausted || Boolean(quota && quota.tier !== "STAFF" &&
    quota.daily.limit !== null && quota.daily.used >= quota.daily.limit)

  const status = job?.status

  // State 2: submitting
  if (isSubmitting) {
    return (
      <Button
        type="button"
        variant="default"
        isLoading
        disabled
        className={cn("font-semibold", className)}
      >
        Đang gửi yêu cầu…
      </Button>
    )
  }

  // State 3: queued / running
  if (status === "queued" || status === "running") {
    return (
      <div
        className={cn(
          "flex flex-wrap items-center gap-2.5 rounded-lg border border-border bg-bg-subtle px-3.5 py-2.5 text-sm text-foreground",
          className
        )}
      >
        <Spinner className="shrink-0 text-primary" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-medium text-foreground">
            AI đang chấm, thường mất 20–60 giây
          </span>
          {job?.stage && (
            <span className="text-xs text-muted-foreground tabular-nums">
              {job.stage}
              {job.progress > 0 ? ` · ${job.progress}%` : ""}
            </span>
          )}
        </div>
      </div>
    )
  }

  // State 4: succeeded
  if (status === "succeeded" && job) {
    return (
      <div className={cn("flex flex-wrap items-center gap-2", className)}>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--success)]">
          <IconCheck className="size-4 shrink-0" aria-hidden />
          Đã có nhận xét AI
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onScrollToResult?.(job)}
        >
          <IconArrowDown data-icon="inline-start" aria-hidden />
          {succeededLabel}
        </Button>
      </div>
    )
  }

  // State 5: failed / cancelled / submitError
  if (status === "failed" || status === "cancelled" || Boolean(submitError)) {
    const errorMessage =
      job?.error?.message ||
      formatApiError(submitError, "Không thể xử lý yêu cầu AI lúc này.")

    return (
      <Alert variant="destructive" className={cn("rounded-lg", className)}>
        <IconAlertCircle aria-hidden />
        <AlertTitle>Chấm AI chưa thành công</AlertTitle>
        <AlertDescription className="flex flex-col gap-2">
          <p>{errorMessage}</p>
          {(status === "failed" || status === "cancelled") && (
            <p className="text-xs text-muted-foreground">
              Lượt sử dụng đã được hoàn lại vào hạn mức của bạn.
            </p>
          )}
          <div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || isQuotaExhausted}
              onClick={onRequest}
            >
              <IconRefresh data-icon="inline-start" aria-hidden />
              Thử lại
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    )
  }

  // State 1: idle
  const buttonNode = (
    <Button
      type="button"
      variant="default"
      disabled={disabled || isQuotaExhausted}
      onClick={onRequest}
      className={cn("font-semibold", className)}
    >
      <IconSparkles data-icon="inline-start" aria-hidden />
      {idleLabel}
    </Button>
  )

  if (isQuotaExhausted) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex" tabIndex={0}>
            {buttonNode}
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {monthlyExhausted
            ? "Đã hết lượt trong tháng này"
            : "Đã hết lượt hôm nay · Hạn mức đặt lại lúc 00:00 (giờ Việt Nam)"}
        </TooltipContent>
      </Tooltip>
    )
  }

  return buttonNode
}
