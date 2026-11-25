"use client"

import Link from "next/link"
import {
  IconAlertTriangle,
  IconBook,
  IconClock,
  IconSchool,
  IconUserPlus,
  IconUsers,
  type TablerIcon,
} from "@tabler/icons-react"

interface QuickActionItem {
  href: string
  label: string
  description: string
  icon: TablerIcon
}

const QUICK_ACTIONS: QuickActionItem[] = [
  {
    href: "/admin/users",
    label: "Quản lý người dùng",
    description: "Danh sách tài khoản & phân quyền",
    icon: IconUsers,
  },
  {
    href: "/admin/users?action=create",
    label: "Tạo giáo viên",
    description: "Cấp tài khoản giáo viên mới",
    icon: IconUserPlus,
  },
  {
    href: "/admin/users?status=pending",
    label: "Duyệt tài khoản",
    description: "Xem hàng đợi chờ phê duyệt",
    icon: IconClock,
  },
  {
    href: "/teacher/submissions?tab=suspicious",
    label: "Cảnh báo Anti-Cheat",
    description: "Kiểm tra phiên thi bất thường",
    icon: IconAlertTriangle,
  },
  {
    href: "/teacher/classes",
    label: "Quản lý lớp học",
    description: "Lớp học & sĩ số toàn hệ thống",
    icon: IconSchool,
  },
  {
    href: "/teacher/exams",
    label: "Kho đề thi",
    description: "Đề thi thử & bài luyện tập",
    icon: IconBook,
  },
]

export function AdminQuickActions() {
  return (
    <section aria-label="Thao tác nhanh quản trị" className="flex flex-col gap-2.5">
      <h2 className="font-heading text-sm font-semibold text-foreground">Thao tác nhanh</h2>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {QUICK_ACTIONS.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 transition-colors hover:bg-item-hover"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon size={16} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">
                  {item.label}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {item.description}
                </span>
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
