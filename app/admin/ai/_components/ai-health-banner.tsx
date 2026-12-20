"use client"

import {
  IconAlertTriangle,
  IconCheck,
  IconCpu,
  IconKey,
} from "@tabler/icons-react"
import { QueryError } from "@/components/shared/query-states"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import type { AiHealth } from "@/lib/api/types/ai"
import { formatVnDateTime } from "./ai-labels"

export function AiHealthBanner({
  health,
  isLoading,
  isError,
  error,
  onRetry,
}: {
  health?: AiHealth
  isLoading?: boolean
  isError?: boolean
  error?: unknown
  onRetry?: () => void
}) {
  if (isError) {
    return (
      <QueryError
        error={error}
        fallbackMessage="Không tải được trạng thái kết nối AI & Worker."
        onRetry={onRetry ?? (() => undefined)}
      />
    )
  }

  if (isLoading || !health) {
    return null
  }

  const isDisabledOrUnconfigured = !health.enabled || !health.configured
  const hasRecentError = Boolean(
    health.lastErrorAt &&
      (!health.lastOkAt ||
        new Date(health.lastErrorAt).getTime() >
          new Date(health.lastOkAt).getTime())
  )

  return (
    <div className="flex flex-col gap-3">
      {isDisabledOrUnconfigured && (
        <Alert variant={health.configured ? "default" : "destructive"}>
          <IconAlertTriangle aria-hidden />
          <AlertTitle>
            {!health.enabled
              ? "Tính năng AI đang tạm tắt"
              : "Chưa cấu hình khóa OpenRouter"}
          </AlertTitle>
          <AlertDescription>
            {!health.enabled
              ? "Biến môi trường AI_FEATURES_ENABLED hiện đang tắt. Học viên sẽ thấy thông báo tạm ngừng và không thể gửi lượt chấm AI mới."
              : "Máy chủ chưa có OPENROUTER_API_KEY nên mọi yêu cầu AI sẽ trả lỗi dịch vụ tạm thời."}
            {!health.enabled && !health.configured
              ? " Đồng thời máy chủ chưa được cấu hình OPENROUTER_API_KEY."
              : ""}
          </AlertDescription>
        </Alert>
      )}

      {hasRecentError && (
        <Alert variant="destructive">
          <IconAlertTriangle aria-hidden />
          <AlertTitle>Ghi nhận lỗi kết nối OpenRouter gần đây</AlertTitle>
          <AlertDescription>
            Lần lỗi gần nhất lúc {formatVnDateTime(health.lastErrorAt)}. Vui lòng kiểm tra số dư tài khoản OpenRouter hoặc model đang chọn.
          </AlertDescription>
        </Alert>
      )}

      <div
        data-testid="ai-health-strip"
        className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-surface p-3.5 shadow-[var(--elevation-card)] sm:grid-cols-3"
      >
        <div className="flex min-w-0 items-center justify-between gap-2 sm:justify-start">
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <IconKey className="size-4 shrink-0" aria-hidden />
            <span>OpenRouter</span>
          </span>
          <Badge variant={health.configured ? "success" : "destructive"} withDot>
            {health.configured ? "Đã cấu hình API Key" : "Chưa có API Key"}
          </Badge>
        </div>

        <div className="flex min-w-0 items-center justify-between gap-2 sm:justify-start">
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <IconCheck className="size-4 shrink-0" aria-hidden />
            <span>Cổng AI</span>
          </span>
          <Badge variant={health.enabled ? "success" : "warning"} withDot>
            {health.enabled ? "Đang bật" : "Đang tắt"}
          </Badge>
          {health.lastOkAt && (
            <span className="hidden truncate text-[11px] text-muted-foreground tabular-nums xl:inline">
              OK: {formatVnDateTime(health.lastOkAt)}
            </span>
          )}
        </div>

        <div className="flex min-w-0 items-center justify-between gap-2 sm:justify-end">
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <IconCpu className="size-4 shrink-0" aria-hidden />
            <span>Worker</span>
          </span>
          <Badge variant={health.worker.enabled ? "info" : "neutral"} withDot>
            {health.worker.enabled ? "Hoạt động" : "Tắt"}
          </Badge>
          <span className="text-xs font-medium text-text-secondary tabular-nums">
            {health.worker.queued} đang chờ · {health.worker.running} đang chạy
          </span>
        </div>
      </div>
    </div>
  )
}
