import { beforeEach, describe, expect, it } from "vitest"
import { buildAuthCookieStrings, useAuthStore } from "./auth.store"

const NOW = 1_700_000_000

function makeToken(expSeconds: number, extra: Record<string, unknown> = {}): string {
  const payload = btoa(JSON.stringify({ exp: expSeconds, ...extra }))
    .replace(/=+$/, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
  return `header.${payload}.signature`
}

describe("buildAuthCookieStrings (FIX-04)", () => {
  it("sizes the access cookie to the token exp, not 7 days", () => {
    const token = makeToken(NOW + 3600)
    const [access] = buildAuthCookieStrings(token, "student", {
      secure: false,
      nowSeconds: NOW,
    })

    expect(access).toContain("ielts_access_token=")
    expect(access).toContain("max-age=3600")
  })

  it("keeps the non-sensitive role cookie on the 7-day remember-me window", () => {
    const token = makeToken(NOW + 3600)
    const [, role] = buildAuthCookieStrings(token, "teacher", {
      secure: false,
      nowSeconds: NOW,
    })

    expect(role).toContain("ielts_user_role=teacher")
    expect(role).toContain(`max-age=${7 * 24 * 60 * 60}`)
  })

  it("adds the Secure attribute when served over https", () => {
    const token = makeToken(NOW + 60)
    const cookies = buildAuthCookieStrings(token, "student", {
      secure: true,
      nowSeconds: NOW,
    })

    expect(cookies.length).toBeGreaterThan(0)
    expect(cookies.every((cookie) => cookie.includes("; Secure"))).toBe(true)
  })

  it("omits Secure over plain http", () => {
    const token = makeToken(NOW + 60)
    const cookies = buildAuthCookieStrings(token, "student", {
      secure: false,
      nowSeconds: NOW,
    })

    expect(cookies.some((cookie) => cookie.includes("Secure"))).toBe(false)
  })

  it("falls back to a 2h access cookie when the token cannot be decoded", () => {
    const [access] = buildAuthCookieStrings("not-a-jwt", undefined, {
      secure: false,
      nowSeconds: NOW,
    })

    expect(access).toContain(`max-age=${2 * 60 * 60}`)
  })
})

describe("useAuthStore.setAccessToken", () => {
  beforeEach(() => {
    useAuthStore.getState().logout()
    useAuthStore.getState().setHydrated(false)
    sessionStorage.clear()
    document.cookie = "ielts_access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT"
    document.cookie = "ielts_user_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT"
  })

  it("đặt isHydrated=true và suy ra ielts_user_role từ JWT khi user là null", () => {
    const token = makeToken(Math.floor(Date.now() / 1000) + 3600, { role: "admin" })

    useAuthStore.getState().setAccessToken(token)

    const state = useAuthStore.getState()
    expect(state.accessToken).toBe(token)
    expect(state.isAuthenticated).toBe(true)
    expect(state.isHydrated).toBe(true)
    expect(sessionStorage.getItem("ielts_access_token")).toBe(token)
    expect(document.cookie).toContain("ielts_user_role=admin")
  })
})
