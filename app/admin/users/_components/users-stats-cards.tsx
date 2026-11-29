"use client"

import type { AdminUserCounts } from "../user-helpers"

export interface UsersStatsCardsProps {
  counts: AdminUserCounts
  activeCount?: number
}

export function UsersStatsCards({ counts, activeCount }: UsersStatsCardsProps) {
  const metrics = [
    { label: "Tổng tài khoản", value: counts.total },
    { label: "Tài khoản đã kích hoạt", value: activeCount },
    { label: "Đang chờ duyệt", value: counts.pending },
    { label: "Bị khoá", value: counts.suspended },
  ]
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-lg border md:grid-cols-4">
      {metrics.map(({ label, value }, index) => <div key={label} className={`grid gap-1 px-3 py-3 sm:px-4 ${index % 2 ? "border-l" : ""} ${index > 1 ? "border-t md:border-t-0" : ""} ${index === 2 ? "md:border-l" : ""}`}>
        <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
        <dd className="font-sans text-xl font-semibold tracking-[-0.03em] tabular-nums">{value ?? "—"}</dd>
      </div>)}
    </dl>
  )
}
