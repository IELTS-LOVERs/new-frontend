import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { AccountTier, UserRole } from "@/lib/api/types/common"

export interface ProAccessUserLike {
  role?: UserRole | string | null
  accountTier?: AccountTier | string | null
  proExpiresAt?: Date | string | null
  proTrialEndsAt?: Date | string | null
}

function isFutureTimestamp(
  value: Date | string | null | undefined,
  nowMs: number
): boolean {
  if (!value) return false
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime()
  return Number.isFinite(ms) && ms > nowMs
}

export function isPremiumTiersEnabled(): boolean {
  return ENABLE_PREMIUM_TIERS
}

export function hasClientProAccess(
  user: ProAccessUserLike | undefined | null,
  now = new Date()
): boolean {
  if (!ENABLE_PREMIUM_TIERS) return true
  if (!user) return false
  if (user.role === "admin" || user.role === "teacher") return true

  const nowMs = now.getTime()
  if (user.accountTier === "premium") {
    if (!user.proExpiresAt) return true
    if (isFutureTimestamp(user.proExpiresAt, nowMs)) return true
  }

  if (isFutureTimestamp(user.proExpiresAt, nowMs)) return true
  if (isFutureTimestamp(user.proTrialEndsAt, nowMs)) return true

  return false
}

export type ProAccessStatusKind = "lifetime" | "pro" | "trial" | "free"

export interface ProAccessSummary {
  hasPro: boolean
  kind: ProAccessStatusKind
  expiresAt: string | null
  label: string
}

export function getProAccessSummary(
  user: ProAccessUserLike | undefined | null,
  now = new Date()
): ProAccessSummary {
  const nowMs = now.getTime()
  if (!user) {
    return { hasPro: !ENABLE_PREMIUM_TIERS, kind: "free", expiresAt: null, label: "FREE" }
  }

  if (user.role === "admin" || user.role === "teacher") {
    return { hasPro: true, kind: "lifetime", expiresAt: null, label: "PRO" }
  }

  if (isFutureTimestamp(user.proExpiresAt, nowMs)) {
    return {
      hasPro: true,
      kind: "pro",
      expiresAt:
        user.proExpiresAt instanceof Date
          ? user.proExpiresAt.toISOString()
          : (user.proExpiresAt ?? null),
      label: "PRO",
    }
  }

  if (user.accountTier === "premium" && !user.proExpiresAt) {
    return { hasPro: true, kind: "lifetime", expiresAt: null, label: "PRO Trọn đời" }
  }

  if (isFutureTimestamp(user.proTrialEndsAt, nowMs)) {
    return {
      hasPro: true,
      kind: "trial",
      expiresAt:
        user.proTrialEndsAt instanceof Date
          ? user.proTrialEndsAt.toISOString()
          : (user.proTrialEndsAt ?? null),
      label: "PRO Dùng thử",
    }
  }

  if (!ENABLE_PREMIUM_TIERS) {
    return { hasPro: true, kind: "lifetime", expiresAt: null, label: "Đang mở khóa" }
  }

  return { hasPro: false, kind: "free", expiresAt: null, label: "FREE" }
}
