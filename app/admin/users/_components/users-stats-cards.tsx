"use client"

import { StatCard } from "@/components/shared/stat-card"
import {
  IconAlertTriangle,
  IconCheck,
  IconUser,
  IconUserCog,
} from "@tabler/icons-react"
import type { AdminUserCounts } from "../user-helpers"

export interface UsersStatsCardsProps {
  counts: AdminUserCounts
}

export function UsersStatsCards({ counts }: UsersStatsCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      <StatCard label="Tổng người dùng" value={counts.total} icon={IconUser} />
      <StatCard
        label="Đang chờ duyệt"
        value={counts.pending}
        icon={IconCheck}
        accent={counts.pending > 0}
      />
      <StatCard label="Giáo viên" value={counts.teachers} icon={IconUserCog} />
      <StatCard label="Bị khoá" value={counts.suspended} icon={IconAlertTriangle} />
    </div>
  )
}
