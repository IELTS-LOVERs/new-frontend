import { formatDistance, parseISO } from "date-fns"
import { vi } from "date-fns/locale"
import { toDate } from "@/lib/format"

const ISO_DATETIME_INPUT_RE =
  /^\d{4}-\d{2}-\d{2}(?:[T ](?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/

export function isDeadlineSoon(value: string | null | undefined, now: number): boolean {
  if (!Number.isFinite(now) || now <= 0) return false
  const date = toDate(value)
  if (!date) return false
  const diff = date.getTime() - now
  return diff >= 0 && diff < 24 * 60 * 60 * 1000
}

export function isDeadlineOverdue(value: string | null | undefined, now: number): boolean {
  if (!Number.isFinite(now) || now <= 0) return false
  const date = toDate(value)
  if (!date) return false
  return date.getTime() < now
}

export function deadlineLabel(value: string | null | undefined, now: number): string {
  const date = toDate(value)
  if (!date) return "Không giới hạn"
  if (!Number.isFinite(now) || now <= 0) return "—"
  const diff = date.getTime() - now
  if (diff < 0) return `Quá hạn ${formatDistance(date, new Date(now), { locale: vi })}`
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24))
  if (days <= 1) return "Còn dưới 1 ngày"
  return `Còn ${days} ngày`
}

export function formatDefaultExtendDeadline(
  currentDeadline?: string | null,
  fallbackNow = Date.now()
): string {
  const parsed = toDate(currentDeadline)
  const base = parsed ? new Date(parsed.getTime()) : new Date(fallbackNow)
  base.setDate(base.getDate() + 7)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}T${pad(base.getHours())}:${pad(base.getMinutes())}`
}

export function parseExtendDeadlineIso(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed || !ISO_DATETIME_INPUT_RE.test(trimmed)) return null
  const d = parseISO(trimmed)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString()
}

export function computeDeadlineCountdown(
  deadlineIso: string | null | undefined,
  now: number
): { deadlineMs: number | null; remainingSeconds: number | null; overdue: boolean } {
  const parsed = toDate(deadlineIso)
  const deadlineMs = parsed ? parsed.getTime() : null
  if (deadlineMs === null || !Number.isFinite(now) || now <= 0) {
    return { deadlineMs, remainingSeconds: null, overdue: false }
  }
  return {
    deadlineMs,
    remainingSeconds: Math.max(0, Math.floor((deadlineMs - now) / 1000)),
    overdue: deadlineMs < now,
  }
}
