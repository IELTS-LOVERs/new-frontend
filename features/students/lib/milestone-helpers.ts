import { MILESTONE_KEYS, type MilestoneKey, type StudentMilestoneEntry } from "@/lib/api/types"

export type MilestoneSkillKey = "listening" | "reading" | "writing" | "speaking"

export type ScoreDeltaDirection = "up" | "same" | "down" | "baseline"

export interface MilestoneDefinition {
  key: MilestoneKey
  label: string
  shortLabel: string
}

export const MILESTONE_DEFINITIONS: readonly MilestoneDefinition[] = [
  { key: "entrance", label: "Đầu vào", shortLabel: "Đầu vào" },
  { key: "midterm_1", label: "Giữa kỳ 1", shortLabel: "GK 1" },
  { key: "final_1", label: "Cuối kỳ 1", shortLabel: "CK 1" },
  { key: "midterm_2", label: "Giữa kỳ 2", shortLabel: "GK 2" },
  { key: "final_course", label: "Cuối khoá", shortLabel: "CK khoá" },
] as const

export const MILESTONE_SKILL_DEFINITIONS: readonly {
  key: MilestoneSkillKey
  shortLabel: string
  label: string
}[] = [
  { key: "listening", shortLabel: "L", label: "Listening" },
  { key: "reading", shortLabel: "R", label: "Reading" },
  { key: "writing", shortLabel: "W", label: "Writing" },
  { key: "speaking", shortLabel: "S", label: "Speaking" },
] as const

export const UPCOMING_EXAM_ALERT_DAYS = 60

export interface ScoreDeltaInfo {
  current: number | null
  previous: number | null
  delta: number | null
  direction: ScoreDeltaDirection
  symbol: "↑" | "=" | "↓" | ""
  formattedDelta: string | null
  toneClassName: string
  ariaLabel: string
}

export interface ExamAlertDisplay {
  isUpcoming: boolean
  daysToExam: number | null
  badgeText: string | null
  isUrgent: boolean
}

export function normalizeMilestoneList(
  entries?: StudentMilestoneEntry[] | null
): Record<MilestoneKey, StudentMilestoneEntry> {
  const byKey = new Map<MilestoneKey, StudentMilestoneEntry>()
  for (const entry of entries ?? []) {
    if (entry && MILESTONE_KEYS.includes(entry.milestoneKey)) {
      byKey.set(entry.milestoneKey, entry)
    }
  }

  return MILESTONE_DEFINITIONS.reduce(
    (acc, def) => {
      const existing = byKey.get(def.key)
      acc[def.key] = {
        milestoneKey: def.key,
        label: existing?.label ?? def.label,
        testDate: existing?.testDate ?? null,
        listening: existing?.listening ?? null,
        reading: existing?.reading ?? null,
        writing: existing?.writing ?? null,
        speaking: existing?.speaking ?? null,
        notes: existing?.notes ?? null,
      }
      return acc
    },
    {} as Record<MilestoneKey, StudentMilestoneEntry>
  )
}

/**
 * So sánh điểm của một kỹ năng tại cột mốc hiện tại với bài test gần nhất trước đó
 * có nhập điểm kỹ năng này (bỏ qua các cột mốc bị trống ở giữa).
 */
export function computeMilestoneSkillDelta(
  milestonesByKey: Record<MilestoneKey, StudentMilestoneEntry>,
  milestoneKey: MilestoneKey,
  skill: MilestoneSkillKey
): ScoreDeltaInfo {
  const currentEntry = milestonesByKey[milestoneKey]
  const rawCurrent = currentEntry?.[skill]
  const current = typeof rawCurrent === "number" && Number.isFinite(rawCurrent) ? rawCurrent : null

  if (current === null) {
    return {
      current: null,
      previous: null,
      delta: null,
      direction: "baseline",
      symbol: "",
      formattedDelta: null,
      toneClassName: "border-[var(--neutral-border)] bg-[var(--neutral-bg)] text-[var(--neutral)]",
      ariaLabel: "Chưa có điểm",
    }
  }

  const currentIdx = MILESTONE_KEYS.indexOf(milestoneKey)
  let previous: number | null = null
  for (let i = currentIdx - 1; i >= 0; i -= 1) {
    const prevKey = MILESTONE_KEYS[i]
    const prevVal = milestonesByKey[prevKey]?.[skill]
    if (typeof prevVal === "number" && Number.isFinite(prevVal)) {
      previous = prevVal
      break
    }
  }

  if (previous === null) {
    return {
      current,
      previous: null,
      delta: null,
      direction: "baseline",
      symbol: "",
      formattedDelta: null,
      toneClassName: "border-[var(--neutral-border)] bg-[var(--neutral-bg)] text-foreground",
      ariaLabel: `Điểm mốc nền ${current.toFixed(1)}`,
    }
  }

  const rawDelta = Math.round((current - previous) * 10) / 10
  if (rawDelta > 0) {
    const formatted = `+${rawDelta.toFixed(1)}`
    return {
      current,
      previous,
      delta: rawDelta,
      direction: "up",
      symbol: "↑",
      formattedDelta: formatted,
      toneClassName:
        "border-[var(--status-success)]/35 bg-[var(--status-success-muted)] text-[var(--status-success-foreground)]",
      ariaLabel: `Tăng ${rawDelta.toFixed(1)} band so với bài trước (${previous.toFixed(1)} → ${current.toFixed(1)})`,
    }
  }

  if (rawDelta < 0) {
    const formatted = rawDelta.toFixed(1)
    return {
      current,
      previous,
      delta: rawDelta,
      direction: "down",
      symbol: "↓",
      formattedDelta: formatted,
      toneClassName:
        "border-[var(--status-error)]/35 bg-[var(--status-error-muted)] text-[var(--status-error-foreground)]",
      ariaLabel: `Giảm ${Math.abs(rawDelta).toFixed(1)} band so với bài trước (${previous.toFixed(1)} → ${current.toFixed(1)})`,
    }
  }

  return {
    current,
    previous,
    delta: 0,
    direction: "same",
    symbol: "=",
    formattedDelta: "0.0",
    toneClassName:
      "border-[var(--cat-orange-foreground)]/25 bg-[var(--cat-orange)] text-[var(--cat-orange-foreground)]",
    ariaLabel: `Giữ nguyên ${current.toFixed(1)} band so với bài trước`,
  }
}

type PlainDateLike = { year: number; month: number; day: number }
type TemporalLike = {
  PlainDate?: {
    from?: (isoDate: string) => PlainDateLike
  }
}

const ISO_DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/

/**
 * Extracts calendar year, month, and day without local timezone drift.
 * Uses `Temporal.PlainDate` when natively present on the platform, falling back
 * to numeric YYYY-MM-DD extraction so saving "2027-01-30" never renders as "29/01/2027".
 */
export function extractPlainCalendarParts(value?: string | null): PlainDateLike | null {
  if (!value) return null
  const trimmed = value.trim()
  const match = ISO_DATE_PREFIX_RE.exec(trimmed)
  if (!match) {
    const parsed = new Date(trimmed)
    if (Number.isNaN(parsed.getTime())) return null
    return {
      year: parsed.getUTCFullYear(),
      month: parsed.getUTCMonth() + 1,
      day: parsed.getUTCDate(),
    }
  }

  const isoDate = `${match[1]}-${match[2]}-${match[3]}`
  const temporal = (globalThis as { Temporal?: TemporalLike }).Temporal
  if (temporal?.PlainDate?.from) {
    try {
      const plain = temporal.PlainDate.from(isoDate)
      return { year: plain.year, month: plain.month, day: plain.day }
    } catch {
      // Fall through to deterministic numeric validation below.
    }
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  return { year, month, day }
}

export function computeExamAlertDisplay(
  examDate?: string | null,
  precomputedDays?: number | null,
  now: Date = new Date()
): ExamAlertDisplay {
  let days = typeof precomputedDays === "number" && Number.isFinite(precomputedDays) ? precomputedDays : null

  if (days === null && examDate) {
    const parts = extractPlainCalendarParts(examDate)
    if (parts) {
      const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
      const examUtc = Date.UTC(parts.year, parts.month - 1, parts.day)
      days = Math.round((examUtc - todayUtc) / 86_400_000)
    }
  }

  if (days === null || days < 0 || days > UPCOMING_EXAM_ALERT_DAYS) {
    return {
      isUpcoming: false,
      daysToExam: days,
      badgeText: null,
      isUrgent: false,
    }
  }

  return {
    isUpcoming: true,
    daysToExam: days,
    badgeText: days === 0 ? "Thi hôm nay" : `Còn ${days} ngày`,
    isUrgent: days <= 14,
  }
}

export function formatShortExamDate(value?: string | null): string {
  const parts = extractPlainCalendarParts(value)
  if (!parts) return "—"
  const dd = String(parts.day).padStart(2, "0")
  const mm = String(parts.month).padStart(2, "0")
  return `${dd}/${mm}/${parts.year}`
}

export function toDateInputValue(value?: string | null): string {
  const parts = extractPlainCalendarParts(value)
  if (!parts) return ""
  const yyyy = String(parts.year).padStart(4, "0")
  const mm = String(parts.month).padStart(2, "0")
  const dd = String(parts.day).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}
