import type { BarDatum } from "@/components/shared/charts"
import type { ClassRosterStudent } from "@/lib/api/types"

const CSV_FORMULA_PREFIX_RE = /^[=+\-@\t\r]/
const CSV_NEEDS_QUOTES_RE = /[",\n\r]/

export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return ""
  let text = String(value)
  if (typeof value === "string" && CSV_FORMULA_PREFIX_RE.test(text)) {
    text = `'${text}`
  }
  const escaped = text.replace(/"/g, '""')
  return CSV_NEEDS_QUOTES_RE.test(escaped) ? `"${escaped}"` : escaped
}

export function buildClassCsvContent(roster: ClassRosterStudent[]): string {
  const headers = [
    "Họ và tên",
    "Email",
    "Band mục tiêu",
    "Lượt làm bài",
    "Listening Band",
    "Reading Band",
    "Writing Band",
    "Overall Band",
  ]
  const rows = roster.map((s) =>
    [
      s.fullName,
      s.email,
      s.targetBand ?? "",
      s.attemptsCount ?? 0,
      s.listening ?? "",
      s.reading ?? "",
      s.writing ?? "",
      s.overall ?? "",
    ]
      .map(escapeCsvCell)
      .join(",")
  )
  return "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\n")
}

export function buildClassInviteText(className: string, code: string, origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, "")
  const registerUrl = `${cleanOrigin}/register?code=${encodeURIComponent(code)}`
  return `Tham gia lớp ${className} trên IELTS LOVERs: ${registerUrl} (mã lớp: ${code})`
}

export function computeBandDistribution(roster: ClassRosterStudent[]): BarDatum[] {
  const tested = roster.filter(
    (s): s is ClassRosterStudent & { overall: number } => typeof s.overall === "number"
  )
  return [
    {
      label: "< 5.0",
      value: tested.filter((s) => s.overall < 5.0).length,
      colorVar: "var(--chart-1)",
    },
    {
      label: "5.0–6.4",
      value: tested.filter((s) => s.overall >= 5.0 && s.overall < 6.5).length,
      colorVar: "var(--chart-2)",
    },
    {
      label: "6.5–7.4",
      value: tested.filter((s) => s.overall >= 6.5 && s.overall < 7.5).length,
      colorVar: "var(--chart-3)",
    },
    {
      label: "7.5+",
      value: tested.filter((s) => s.overall >= 7.5).length,
      colorVar: "var(--chart-4)",
    },
  ]
}

export function computeTargetAchievement(roster: ClassRosterStudent[]): {
  achieved: number
  below: number
  total: number
} {
  const tested = roster.filter(
    (s): s is ClassRosterStudent & { overall: number } => typeof s.overall === "number"
  )
  const achieved = tested.filter((s) => s.overall >= (s.targetBand ?? 6.5)).length
  return {
    achieved,
    below: tested.length - achieved,
    total: tested.length,
  }
}

export function sortRosterByOverall(roster: ClassRosterStudent[]): ClassRosterStudent[] {
  return [...roster].sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1))
}
