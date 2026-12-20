"use client"

import * as React from "react"
import {
  IconAlertCircle,
  IconCheck,
  IconCircleCheck,
  IconFileText,
  IconLoader2,
  IconSparkles,
  IconUpload,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import type { ExamImportStatus } from "@/lib/api/types"
import { cn } from "@/lib/utils"

interface StepDef {
  key: "uploaded" | "extracting" | "parsing" | "ready"
  label: string
  icon: React.ComponentType<{ className?: string; size?: number; "aria-hidden"?: boolean }>
}

const STEPS: readonly StepDef[] = [
  { key: "uploaded", label: "Tải lên", icon: IconUpload },
  { key: "extracting", label: "Trích xuất", icon: IconFileText },
  { key: "parsing", label: "AI phân tích", icon: IconSparkles },
  { key: "ready", label: "Sẵn sàng", icon: IconCircleCheck },
]

function getStepIndex(status: ExamImportStatus): number {
  switch (status) {
    case "uploaded":
      return 0
    case "extracting":
      return 1
    case "parsing":
      return 2
    case "ready":
    case "committed":
      return 3
    case "failed":
    default:
      return 1
  }
}

export const IMPORT_STATUS_META: Record<
  ExamImportStatus,
  {
    label: string
    variant: "info" | "pending" | "success" | "destructive" | "neutral"
  }
> = {
  uploaded: { label: "Đã tải lên", variant: "info" },
  extracting: { label: "Đang trích xuất", variant: "pending" },
  parsing: { label: "AI đang phân tích", variant: "pending" },
  ready: { label: "Sẵn sàng kiểm tra", variant: "success" },
  failed: { label: "Xử lý thất bại", variant: "destructive" },
  committed: { label: "Đã tạo đề nháp", variant: "neutral" },
}

export function ImportStatusBadge({ status }: { status: ExamImportStatus }) {
  const meta = IMPORT_STATUS_META[status]
  return (
    <Badge variant={meta.variant} withDot className="text-[11px] font-medium">
      {meta.label}
    </Badge>
  )
}

export function ImportJobStatus({
  status,
  className,
}: {
  status: ExamImportStatus
  className?: string
}) {
  const currentIndex = getStepIndex(status)
  const isFailed = status === "failed"
  const isCommitted = status === "committed"

  return (
    <div
      aria-label="Tiến trình nhập đề"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3",
        className
      )}
    >
      <ol className="flex flex-1 flex-wrap items-center gap-2 sm:gap-3">
        {STEPS.map((step, index) => {
          const Icon = step.icon
          const isCompleted =
            isCommitted ||
            (!isFailed && (index < currentIndex || (status === "ready" && index === 3)))
          const isActive = !isFailed && !isCommitted && status !== "ready" && index === currentIndex
          const isFailedStep = isFailed && index === currentIndex

          return (
            <React.Fragment key={step.key}>
              <li className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-md border text-xs font-semibold transition-colors",
                    isCompleted &&
                      "border-transparent bg-status-success-muted text-status-success-foreground",
                    isActive &&
                      "border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info)]",
                    isFailedStep &&
                      "border-transparent bg-status-error-muted text-status-error-foreground",
                    !isCompleted &&
                      !isActive &&
                      !isFailedStep &&
                      "border-border bg-muted text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <IconCheck size={14} aria-hidden />
                  ) : isActive ? (
                    <IconLoader2 size={14} className="animate-spin" aria-hidden />
                  ) : isFailedStep ? (
                    <IconAlertCircle size={14} aria-hidden />
                  ) : (
                    <Icon size={14} aria-hidden />
                  )}
                </span>
                <span
                  className={cn(
                    "text-xs font-medium",
                    isActive || isCompleted ? "text-foreground" : "text-muted-foreground",
                    isFailedStep && "text-[var(--danger)]"
                  )}
                >
                  {step.label}
                </span>
              </li>
              {index < STEPS.length - 1 && (
                <div
                  aria-hidden
                  className={cn(
                    "hidden h-px w-6 sm:block lg:w-10",
                    index < currentIndex && !isFailed ? "bg-status-success" : "bg-border"
                  )}
                />
              )}
            </React.Fragment>
          )
        })}
      </ol>
      <ImportStatusBadge status={status} />
    </div>
  )
}

export function ImportJobStatusSkeleton() {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
      <div className="flex items-center gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-7 w-24 rounded-md" />
        ))}
      </div>
      <Skeleton className="h-6 w-28 rounded-md" />
    </div>
  )
}
