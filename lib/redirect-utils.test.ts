import { describe, expect, it } from "vitest"
import {
  decodeBase64Url,
  getDefaultDashboardForRole,
  sanitizeRedirectPath,
} from "./redirect-utils"

function encodeBase64UrlUnpadded(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ""
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

describe("decodeBase64Url", () => {
  it("decodes payloads across all base64 length remainders (0, 2, 3) including UTF-8", () => {
    const samples = [
      '{"id":"1"}',
      '{"id":"12","role":"student"}',
      '{"name":"Nguyễn Văn An","role":"teacher","exp":1900000000}',
    ]
    for (const raw of samples) {
      const encoded = encodeBase64UrlUnpadded(raw)
      expect(decodeBase64Url(encoded)).toBe(raw)
    }
  })
})

describe("sanitizeRedirectPath", () => {
  it("rejects open redirects, external URLs, and auth routes", () => {
    expect(sanitizeRedirectPath(null)).toBeNull()
    expect(sanitizeRedirectPath("")).toBeNull()
    expect(sanitizeRedirectPath("https://evil.com")).toBeNull()
    expect(sanitizeRedirectPath("http://localhost:3000/student")).toBeNull()
    expect(sanitizeRedirectPath("//evil.com/phish")).toBeNull()
    expect(sanitizeRedirectPath("/\\evil.com")).toBeNull()
    expect(sanitizeRedirectPath("/login")).toBeNull()
    expect(sanitizeRedirectPath("/login?next=/student")).toBeNull()
    expect(sanitizeRedirectPath("/register?code=123456")).toBeNull()
  })

  it("allows valid internal application routes", () => {
    expect(sanitizeRedirectPath("/student")).toBe("/student")
    expect(sanitizeRedirectPath("/student/practice?skill=listening")).toBe(
      "/student/practice?skill=listening"
    )
    expect(sanitizeRedirectPath("/exam/abc-123")).toBe("/exam/abc-123")
  })
})

describe("getDefaultDashboardForRole", () => {
  it("returns role-appropriate home route", () => {
    expect(getDefaultDashboardForRole("student")).toBe("/student")
    expect(getDefaultDashboardForRole("teacher")).toBe("/teacher")
    expect(getDefaultDashboardForRole("admin")).toBe("/admin/users")
    expect(getDefaultDashboardForRole(undefined)).toBe("/student")
  })
})
