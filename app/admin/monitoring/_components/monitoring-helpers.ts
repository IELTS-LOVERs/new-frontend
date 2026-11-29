import type { AntiCheatReviewStatus } from "@/lib/api/anti-cheat"
import type { AntiCheatEvent } from "@/lib/api/types"
import {
  IconAlertTriangle,
  IconCopy,
  IconFlag,
  IconMaximize,
  IconRefresh,
  IconWifiOff,
  type TablerIcon,
} from "@tabler/icons-react"

export type MonitoringSeverity = "high" | "medium" | "low"
export type MonitoringSeverityFilter = "actionable" | "all" | MonitoringSeverity
export type MonitoringEventFilter = "all" | AntiCheatEvent["type"]

export const MONITORING_PAGE_SIZE = 20

export const REVIEW_LABEL: Record<AntiCheatReviewStatus, string> = {
  pending: "Chờ rà soát",
  confirmed_violation: "Đã xác nhận vi phạm",
  dismissed_false_positive: "Nhiễu hợp lệ",
  retake_required: "Cần thi lại",
}

export const SEVERITY_META: Record<
  MonitoringSeverity,
  { label: string; variant: "destructive" | "warning" | "neutral" }
> = {
  high: { label: "Cao", variant: "destructive" },
  medium: { label: "Trung bình", variant: "warning" },
  low: { label: "Thấp", variant: "neutral" },
}

export const EVENT_TIMELINE_META: Record<
  AntiCheatEvent["type"],
  { label: string; icon: TablerIcon; tone: "warning" | "danger" | "neutral" }
> = {
  TAB_SWITCH: { label: "Chuyển tab trình duyệt", icon: IconAlertTriangle, tone: "warning" },
  WINDOW_BLUR: { label: "Mất tiêu điểm cửa sổ", icon: IconAlertTriangle, tone: "warning" },
  FULLSCREEN_EXIT: { label: "Thoát toàn màn hình", icon: IconMaximize, tone: "danger" },
  RELOAD: { label: "Tải lại trang", icon: IconRefresh, tone: "warning" },
  COPY: { label: "Sao chép nội dung", icon: IconCopy, tone: "danger" },
  PASTE: { label: "Dán nội dung", icon: IconCopy, tone: "danger" },
  CUT: { label: "Cắt nội dung", icon: IconCopy, tone: "danger" },
  CONTEXT_MENU: { label: "Mở menu chuột phải", icon: IconFlag, tone: "warning" },
  INTERRUPTION: { label: "Gián đoạn kết nối", icon: IconWifiOff, tone: "neutral" },
}

export const MONITORING_EVENT_OPTIONS: Array<{
  value: AntiCheatEvent["type"]
  label: string
}> = [
  { value: "TAB_SWITCH", label: "Chuyển tab" },
  { value: "WINDOW_BLUR", label: "Mất tiêu điểm" },
  { value: "FULLSCREEN_EXIT", label: "Thoát toàn màn hình" },
  { value: "PASTE", label: "Dán nội dung" },
  { value: "COPY", label: "Sao chép" },
  { value: "CUT", label: "Cắt nội dung" },
  { value: "RELOAD", label: "Tải lại trang" },
  { value: "CONTEXT_MENU", label: "Chuột phải" },
  { value: "INTERRUPTION", label: "Gián đoạn" },
]


