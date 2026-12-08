"use client"

import {
  IconAlertTriangle,
  IconCash,
  IconCheck,
  IconCrown,
  IconTrendingUp,
} from "@tabler/icons-react"
import { QueryError } from "@/components/shared/query-states"
import { StatCard } from "@/components/shared/stat-card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatVnd } from "@/features/billing/lib/format-billing"
import type { AdminBillingSummary } from "@/lib/api/types/billing"

interface BillingSummaryCardsProps {
  summary: AdminBillingSummary | undefined
  isLoading: boolean
  isError?: boolean
  error?: unknown
  onRetry?: () => void
}

export function BillingSummaryCards({
  summary,
  isLoading,
  isError,
  error,
  onRetry,
}: BillingSummaryCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} className="h-24 w-full rounded-lg" />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <QueryError
        error={error}
        fallbackMessage="Không tải được thống kê doanh thu và đối soát."
        onRetry={onRetry}
      />
    )
  }

  const attentionCount =
    (summary?.pendingOrdersCount ?? 0) + (summary?.amountMismatchCount ?? 0)

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <StatCard
        label="Tổng doanh thu"
        value={formatVnd(summary?.totalRevenueVnd ?? 0)}
        icon={IconCash}
        accent
      />
      <StatCard
        label="Doanh thu tháng này"
        value={formatVnd(summary?.monthRevenueVnd ?? 0)}
        icon={IconTrendingUp}
      />
      <StatCard
        label="Đơn đã thanh toán"
        value={summary?.paidOrdersCount ?? 0}
        icon={IconCheck}
      />
      <StatCard
        label="Học viên PRO hoạt động"
        value={summary?.activeProUsersCount ?? 0}
        icon={IconCrown}
      />
      <StatCard
        label="Đơn chờ / Lệch tiền"
        value={attentionCount}
        hint={`${summary?.pendingOrdersCount ?? 0} chờ · ${summary?.amountMismatchCount ?? 0} lệch tiền`}
        icon={IconAlertTriangle}
      />
    </div>
  )
}
