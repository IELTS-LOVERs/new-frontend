import type {
  AntiCheatEvent,
  ClassSummary,
  TeacherDashboardStats,
} from "@/lib/api/types"
import type { UsersSummary } from "@/lib/api/users"
import { formatBand } from "@/lib/format"

export const ANTI_CHEAT_EVENT_LABEL: Record<AntiCheatEvent["type"], string> = {
  TAB_SWITCH: "Rời tab",
  WINDOW_BLUR: "Mất focus",
  FULLSCREEN_EXIT: "Thoát toàn màn hình",
  RELOAD: "Tải lại trang",
  COPY: "Sao chép",
  PASTE: "Dán nội dung",
  CUT: "Cắt nội dung",
  CONTEXT_MENU: "Chuột phải",
  INTERRUPTION: "Mất kết nối",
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

export interface AdminOverviewKpis {
  totalUsers: number
  studentCount: number
  teacherCount: number
  adminCount: number
  pendingCount: number
  suspendedCount: number
  totalClasses: number
  totalStudents: number
  totalExams: number
  pendingGradingCount: number
  averageScoreText: string
  suspiciousCount: number
}

export function computeAdminOverviewKpis(params: {
  summary?: UsersSummary
  pendingTotal?: number
  pendingItemsLength: number
  dashboard?: TeacherDashboardStats
  classes?: ClassSummary[]
  examsTotal?: number
  examsItemsLength: number
  suspiciousCount: number
}): AdminOverviewKpis {
  const {
    summary,
    pendingTotal,
    pendingItemsLength,
    dashboard,
    classes,
    examsTotal,
    examsItemsLength,
    suspiciousCount,
  } = params

  const averageScore = dashboard?.averageScore as number | null | undefined

  return {
    totalUsers: summary?.total ?? 0,
    studentCount: summary?.byRole?.student ?? 0,
    teacherCount: summary?.byRole?.teacher ?? 0,
    adminCount: summary?.byRole?.admin ?? 0,
    pendingCount: summary?.byStatus?.pending ?? pendingTotal ?? pendingItemsLength,
    suspendedCount: summary?.byStatus?.suspended ?? 0,
    totalClasses: classes?.length ?? dashboard?.totalClasses ?? 0,
    totalStudents: dashboard?.totalStudents ?? 0,
    totalExams: examsTotal ?? examsItemsLength,
    pendingGradingCount: dashboard?.pendingGradingCount ?? 0,
    averageScoreText: formatBand(averageScore),
    suspiciousCount,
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
