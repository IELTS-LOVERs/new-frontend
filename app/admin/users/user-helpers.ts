import { toast } from "sonner"
import type { User, UserRole, UserStatus } from "@/lib/api/types"
import type { UsersSummary } from "@/lib/api/users"

export const PAGE_SIZE = 20

export const ROLE_LABEL: Record<UserRole, string> = {
  student: "Học sinh",
  teacher: "Giáo viên",
  admin: "Quản trị",
}

export const STATUS_LABEL: Record<UserStatus, string> = {
  pending: "Chờ duyệt",
  active: "Đã kích hoạt",
  inactive: "Chưa kích hoạt",
  suspended: "Bị khoá",
  rejected: "Từ chối",
}

export const USER_ROLE_BADGE = {
  admin: "categoryOrange",
  teacher: "categoryTeal",
  student: "categoryBlue",
} as const

export interface AdminUserCounts {
  total: number
  pending: number
  teachers: number
  suspended: number
}

export function computeAdminUserCounts(
  summary: UsersSummary | undefined,
  metaTotal: number | undefined,
  items: User[]
): AdminUserCounts {
  return {
    total: summary?.total ?? metaTotal ?? items.length,
    pending: summary?.byStatus?.pending ?? 0,
    teachers: summary?.byRole?.teacher ?? items.filter((u) => u.role === "teacher").length,
    suspended: summary?.byStatus?.suspended ?? items.filter((u) => u.status === "suspended").length,
  }
}

export function randomPassword(length = 10): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join("")
}

export function validateAdminPassword(
  password: string,
  minLengthMessage = "Mật khẩu tối thiểu 8 ký tự"
): string | null {
  if (password.trim().length < 8) {
    return minLengthMessage
  }
  if (password !== password.trim()) {
    return "Mật khẩu không được chứa khoảng trắng ở đầu hoặc cuối"
  }
  return null
}

export async function copyPasswordToClipboard(
  value: string,
  successMessage: string
): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    toast.error("Không thể tự động sao chép, vui lòng sao chép thủ công.")
    return false
  }
  try {
    await navigator.clipboard.writeText(value)
    toast.success(successMessage)
    return true
  } catch (err) {
    console.warn("Clipboard write failed:", err)
    toast.error("Không thể tự động sao chép, vui lòng sao chép thủ công.")
    return false
  }
}
