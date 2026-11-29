import type { AdminDashboardStats } from "@/lib/api/dashboard"
import type { AntiCheatEvent, TeacherDashboardStats } from "@/lib/api/types"
import { formatBand } from "@/lib/format"

export const ANTI_CHEAT_EVENT_LABEL: Record<AntiCheatEvent["type"], string> = {
  TAB_SWITCH: "Rời tab",
  WINDOW_BLUR: "Mất tiêu điểm",
  FULLSCREEN_EXIT: "Thoát toàn màn hình",
  RELOAD: "Tải lại trang",
  COPY: "Sao chép",
  PASTE: "Dán nội dung",
  CUT: "Cắt nội dung",
  CONTEXT_MENU: "Chuột phải",
  INTERRUPTION: "Gián đoạn",
}

export interface FormattedEventCount {
  type: string
  label: string
  count: number
}

export function formatEventBreakdown(
  eventsByType?: Record<string, number> | null,
  maxItems = 3
): FormattedEventCount[] {
  if (!eventsByType) return []
  return Object.entries(eventsByType)
    .filter(([, count]) => typeof count === "number" && count > 0)
    .sort(([, a], [, b]) => b - a)
    .slice(0, maxItems)
    .map(([type, count]) => ({
      type,
      label:
        type in ANTI_CHEAT_EVENT_LABEL
          ? ANTI_CHEAT_EVENT_LABEL[type as AntiCheatEvent["type"]]
          : type,
      count,
    }))
}

export interface AdminDashboardKpis {
  totalUsers: number
  studentsCount: number
  teachersCount: number
  activeUsersCount: number
  pendingUsersCount: number
  totalClasses: number
  totalStudents: number
  pendingGradingCount: number
  averageScoreText: string
  suspiciousAttemptsCount: number
}

export function computeAdminDashboardKpis(
  stats?: AdminDashboardStats
): AdminDashboardKpis {
  const averageScore = stats?.averageScore as number | null | undefined

  return {
    totalUsers: stats?.totalUsers ?? 0,
    studentsCount: stats?.studentsCount ?? 0,
    teachersCount: stats?.teachersCount ?? 0,
    activeUsersCount: stats?.activeUsersCount ?? 0,
    pendingUsersCount: stats?.pendingUsersCount ?? 0,
    totalClasses: stats?.totalClasses ?? 0,
    totalStudents: stats?.totalStudents ?? 0,
    pendingGradingCount: stats?.pendingGradingCount ?? 0,
    averageScoreText: formatBand(averageScore),
    suspiciousAttemptsCount: stats?.suspiciousAttemptsCount ?? 0,
  }
}

export type RecentSubmissionItem = TeacherDashboardStats["recentSubmissions"][number]

export function formatRecentSubmissionScore(sub: RecentSubmissionItem): string {
  const isRaw =
    sub.scoringMode === "raw" ||
    (sub.scoringMode !== "band" && sub.examKind === "practice")

  if (isRaw) {
    const denom = sub.totalPoints ?? sub.questionCount ?? 0
    if (sub.correctCount !== undefined && denom > 0) {
      const pct = sub.percentage ?? Math.round((sub.correctCount / denom) * 100)
      return `${sub.correctCount}/${denom} (${pct}%)`
    }
    if (sub.rawScore !== undefined && denom > 0) {
      const pct = sub.percentage ?? Math.round((sub.rawScore / denom) * 100)
      return `${sub.rawScore}/${denom} (${pct}%)`
    }
  }

  if (sub.overallBand !== null && sub.overallBand !== undefined) {
    return `Band ${formatBand(sub.overallBand)}`
  }

  return "—"
}
