"use client"

import {
  IconAlertTriangle,
  IconCheck,
  IconUser,
  IconUsers,
} from "@tabler/icons-react"
import { StatCard } from "@/components/shared/stat-card"

export interface StudentKpiCardsProps {
  totalStudents: number
  pendingCount: number
  unassignedCount: number
  classesCount: number
  readOnly?: boolean
}

export function StudentKpiCards({
  totalStudents,
  pendingCount,
  unassignedCount,
  classesCount,
  readOnly = false,
}: StudentKpiCardsProps) {
  if (readOnly) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        <StatCard
          label="Học viên trong phạm vi"
          value={totalStudents}
          icon={IconUsers}
          hint="Được phân công chấm bài"
        />
        <StatCard
          label="Lớp được phân công"
          value={classesCount}
          icon={IconUser}
          hint="Lớp thuộc phạm vi chấm"
        />
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
      <StatCard
        label="Học sinh đã đăng ký"
        value={totalStudents}
        icon={IconUsers}
        hint="Tất cả tài khoản học sinh"
      />
      <StatCard
        label="Đang chờ duyệt"
        value={pendingCount}
        icon={IconCheck}
        accent={pendingCount > 0}
        hint="Cần duyệt để đăng nhập"
      />
      <StatCard
        label="Chưa vào lớp nào"
        value={unassignedCount}
        icon={IconAlertTriangle}
        accent={unassignedCount > 0}
        hint="Nên thêm vào lớp"
      />
      <StatCard
        label="Lớp đang phụ trách"
        value={classesCount}
        icon={IconUser}
        hint="Lớp bạn tạo hoặc quản lý"
      />
    </div>
  )
}
