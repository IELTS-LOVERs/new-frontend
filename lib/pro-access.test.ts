import { describe, expect, it, vi } from "vitest"

const mockFeatureFlags = vi.hoisted(() => ({
  ENABLE_PREMIUM_TIERS: true,
}))

vi.mock("@/lib/feature-flags", () => mockFeatureFlags)

import { getProAccessSummary, hasClientProAccess, isPremiumTiersEnabled } from "./pro-access"

describe("hasClientProAccess", () => {
  const now = new Date("2026-12-08T10:00:00.000Z")

  it("returns true for everyone when ENABLE_PREMIUM_TIERS is false", () => {
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = false
    expect(isPremiumTiersEnabled()).toBe(false)
    expect(hasClientProAccess(null, now)).toBe(true)
    expect(hasClientProAccess({ role: "student", accountTier: "free" }, now)).toBe(true)
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
  })

  it("returns false for null/undefined user when ENABLE_PREMIUM_TIERS is true", () => {
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
    expect(isPremiumTiersEnabled()).toBe(true)
    expect(hasClientProAccess(null, now)).toBe(false)
    expect(hasClientProAccess(undefined, now)).toBe(false)
  })

  it("returns true for admin and teacher regardless of accountTier", () => {
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
    expect(hasClientProAccess({ role: "admin", accountTier: "free" }, now)).toBe(true)
    expect(hasClientProAccess({ role: "teacher", accountTier: "free" }, now)).toBe(true)
  })

  it("returns true for legacy lifetime premium student (proExpiresAt null/undefined)", () => {
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
    expect(
      hasClientProAccess({ role: "student", accountTier: "premium", proExpiresAt: null }, now)
    ).toBe(true)
    expect(hasClientProAccess({ role: "student", accountTier: "premium" }, now)).toBe(true)
  })

  it("checks proExpiresAt strictly against now for timed PRO", () => {
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
    expect(
      hasClientProAccess(
        {
          role: "student",
          accountTier: "premium",
          proExpiresAt: "2026-12-09T10:00:00.000Z",
        },
        now
      )
    ).toBe(true)

    expect(
      hasClientProAccess(
        {
          role: "student",
          accountTier: "premium",
          proExpiresAt: "2026-12-07T10:00:00.000Z",
        },
        now
      )
    ).toBe(false)
  })

  it("returns true when free student has an active proTrialEndsAt in the future", () => {
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
    expect(
      hasClientProAccess(
        {
          role: "student",
          accountTier: "free",
          proTrialEndsAt: "2026-12-10T00:00:00.000Z",
        },
        now
      )
    ).toBe(true)

    expect(
      hasClientProAccess(
        {
          role: "student",
          accountTier: "free",
          proTrialEndsAt: "2026-12-08T09:59:59.000Z",
        },
        now
      )
    ).toBe(false)
  })
})

describe("getProAccessSummary", () => {
  const now = new Date("2026-12-08T10:00:00.000Z")

  it("handles null/undefined user depending on ENABLE_PREMIUM_TIERS", () => {
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
    expect(getProAccessSummary(null, now)).toEqual({
      hasPro: false,
      kind: "free",
      expiresAt: null,
      label: "FREE",
    })

    mockFeatureFlags.ENABLE_PREMIUM_TIERS = false
    expect(getProAccessSummary(undefined, now)).toEqual({
      hasPro: true,
      kind: "free",
      expiresAt: null,
      label: "FREE",
    })
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
  })

  it("returns lifetime PRO for admin and teacher", () => {
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
    expect(getProAccessSummary({ role: "admin" }, now)).toEqual({
      hasPro: true,
      kind: "lifetime",
      expiresAt: null,
      label: "PRO",
    })
    expect(getProAccessSummary({ role: "teacher" }, now)).toEqual({
      hasPro: true,
      kind: "lifetime",
      expiresAt: null,
      label: "PRO",
    })
  })

  it("returns timed PRO summary when proExpiresAt is in the future (Date or ISO string)", () => {
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
    const futureDate = new Date("2026-12-20T10:00:00.000Z")
    expect(
      getProAccessSummary(
        { role: "student", accountTier: "premium", proExpiresAt: futureDate },
        now
      )
    ).toEqual({
      hasPro: true,
      kind: "pro",
      expiresAt: "2026-12-20T10:00:00.000Z",
      label: "PRO",
    })

    expect(
      getProAccessSummary(
        {
          role: "student",
          accountTier: "premium",
          proExpiresAt: "2026-12-25T00:00:00.000Z",
        },
        now
      )
    ).toEqual({
      hasPro: true,
      kind: "pro",
      expiresAt: "2026-12-25T00:00:00.000Z",
      label: "PRO",
    })
  })

  it("returns PRO Trọn đời for legacy premium student without proExpiresAt", () => {
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
    expect(
      getProAccessSummary({ role: "student", accountTier: "premium", proExpiresAt: null }, now)
    ).toEqual({
      hasPro: true,
      kind: "lifetime",
      expiresAt: null,
      label: "PRO Trọn đời",
    })
  })

  it("returns PRO Dùng thử when proTrialEndsAt is in the future", () => {
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
    expect(
      getProAccessSummary(
        {
          role: "student",
          accountTier: "free",
          proTrialEndsAt: "2026-12-10T10:00:00.000Z",
        },
        now
      )
    ).toEqual({
      hasPro: true,
      kind: "trial",
      expiresAt: "2026-12-10T10:00:00.000Z",
      label: "PRO Dùng thử",
    })
  })

  it("returns Đang mở khóa for free student when ENABLE_PREMIUM_TIERS is false, else FREE", () => {
    mockFeatureFlags.ENABLE_PREMIUM_TIERS = false
    expect(
      getProAccessSummary({ role: "student", accountTier: "free" }, now)
    ).toEqual({
      hasPro: true,
      kind: "lifetime",
      expiresAt: null,
      label: "Đang mở khóa",
    })

    mockFeatureFlags.ENABLE_PREMIUM_TIERS = true
    expect(
      getProAccessSummary(
        {
          role: "student",
          accountTier: "free",
          proExpiresAt: "2026-12-01T00:00:00.000Z",
          proTrialEndsAt: "2026-12-02T00:00:00.000Z",
        },
        now
      )
    ).toEqual({
      hasPro: false,
      kind: "free",
      expiresAt: null,
      label: "FREE",
    })
  })
})
