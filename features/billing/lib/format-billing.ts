import type {
  PaymentOrderStatus,
  TeacherGradingRequestStatus,
} from "@/lib/api/types/billing"

const vndFormatter = new Intl.NumberFormat("vi-VN")

export function formatVnd(amount: number | null | undefined): string {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return "0đ"
  return `${vndFormatter.format(Math.round(amount))}đ`
}

export function formatCountdownMs(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000))
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

export const ORDER_STATUS_META: Record<
  PaymentOrderStatus,
  { label: string; variant: "pending" | "success" | "neutral" | "destructive" | "warning" }
> = {
  pending: { label: "Chờ thanh toán", variant: "pending" },
  paid: { label: "Đã thanh toán", variant: "success" },
  expired: { label: "Hết hạn", variant: "neutral" },
  cancelled: { label: "Đã hủy", variant: "neutral" },
  amount_mismatch: { label: "Lệch số tiền", variant: "destructive" },
}

export const GRADING_STATUS_META: Record<
  TeacherGradingRequestStatus,
  { label: string; variant: "pending" | "info" | "success" | "neutral" }
> = {
  pending_assignment: { label: "Đã gửi giáo viên chấm", variant: "pending" },
  queued: { label: "Đã gửi giáo viên chấm", variant: "pending" },
  assigned: { label: "Giáo viên đang chấm", variant: "info" },
  completed: { label: "Đã hoàn thành chấm", variant: "success" },
  cancelled: { label: "Đã hủy yêu cầu", variant: "neutral" },
}

export const PAID_SOURCE_LABEL: Record<string, string> = {
  webhook: "SePay Webhook",
  reconciliation: "Đối soát SePay",
  admin: "Admin xác nhận",
}
