import { describe, expect, it } from "vitest"
import {
  buildPreservedQueryUrl,
  decodeBase64Url,
  getDefaultDashboardForRole,
  sanitizeCourseReturnPath,
  sanitizeNotificationPath,
  sanitizeRedirectPath,
} from "./redirect-utils"

describe("buildPreservedQueryUrl", () => {
  it("trả về pathname gốc khi searchParams rỗng và không có forcedParams", () => {
    expect(buildPreservedQueryUrl("/teacher/materials/exams", {})).toBe(
      "/teacher/materials/exams"
    )
    expect(buildPreservedQueryUrl("/teacher/materials/exams")).toBe(
      "/teacher/materials/exams"
    )
  })

  it("bảo toàn single và multi-value query params, bỏ qua giá trị rỗng hoặc undefined", () => {
    const url = buildPreservedQueryUrl("/teacher/materials/bank", {
      q: "matching",
      skill: ["listening", "reading"],
      empty: "",
      missing: undefined,
    })

    expect(url).toBe(
      "/teacher/materials/bank?q=matching&skill=listening&skill=reading"
    )
  })

  it("áp dụng forcedParams khi param chưa tồn tại và giữ nguyên param đã có", () => {
    expect(
      buildPreservedQueryUrl(
        "/teacher/materials/exams",
        { search: "cam 19", page: "2" },
        { tab: "mock" }
      )
    ).toBe("/teacher/materials/exams?search=cam+19&page=2&tab=mock")

    expect(
      buildPreservedQueryUrl(
        "/teacher/materials/exams",
        { tab: "practice", page: "1" },
        { tab: "mock" }
      )
    ).toBe("/teacher/materials/exams?tab=practice&page=1")

    expect(
      buildPreservedQueryUrl(
        "/teacher/materials/exams",
        { search: "cam" },
        { tab: "collections", c: "col-123" }
      )
    ).toBe("/teacher/materials/exams?search=cam&tab=collections&c=col-123")
  })
})

describe("sanitizeRedirectPath & getDefaultDashboardForRole & decodeBase64Url", () => {
  it("chặn open-redirect và auth loop", () => {
    expect(sanitizeRedirectPath("//evil.com")).toBeNull()
    expect(sanitizeRedirectPath("/\\evil.com")).toBeNull()
    expect(sanitizeRedirectPath("https://evil.com")).toBeNull()
    expect(sanitizeRedirectPath("/login?next=/student")).toBeNull()
    expect(sanitizeRedirectPath("/register")).toBeNull()
    expect(sanitizeRedirectPath(" /teacher/materials/exams?tab=mock ")).toBe(
      "/teacher/materials/exams?tab=mock"
    )
  })

  it("trả về dashboard mặc định theo role", () => {
    expect(getDefaultDashboardForRole("teacher")).toBe("/teacher")
    expect(getDefaultDashboardForRole("admin")).toBe("/admin")
    expect(getDefaultDashboardForRole("student")).toBe("/student")
    expect(getDefaultDashboardForRole(null)).toBe("/student")
  })

  it("giải mã Base64Url không có padding và có UTF-8", () => {
    const raw = JSON.stringify({ name: "Nguyễn Văn A" })
    const b64url = Buffer.from(raw, "utf8")
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "")
    expect(decodeBase64Url(b64url)).toBe(raw)
  })

  it("chỉ chấp nhận returnToCourse bắt đầu bằng /student/courses/ và chặn traversal", () => {
    expect(sanitizeCourseReturnPath("/student/courses/ielts-found/learn/les-1")).toBe(
      "/student/courses/ielts-found/learn/les-1"
    )
    expect(sanitizeCourseReturnPath("//evil.com/student/courses/x")).toBeNull()
    expect(sanitizeCourseReturnPath("https://evil.com/student/courses/x")).toBeNull()
    expect(sanitizeCourseReturnPath("javascript:alert(1)")).toBeNull()
    expect(sanitizeCourseReturnPath("/student/practice")).toBeNull()
    expect(sanitizeCourseReturnPath("/student/courses/\\evil")).toBeNull()
    expect(sanitizeCourseReturnPath("/student/courses/../../evil")).toBeNull()
    expect(sanitizeCourseReturnPath("/student/courses/%2e%2e/evil")).toBeNull()
    expect(sanitizeCourseReturnPath("/student/courses/%2E%2E/evil")).toBeNull()
    expect(sanitizeCourseReturnPath("/\t/student/courses/x")).toBeNull()
    expect(sanitizeCourseReturnPath("/student/courses/x\n")).toBeNull()
    expect(sanitizeCourseReturnPath("/student/courses/x\r")).toBeNull()
  })

  it("chặn control chars, backslash và open-redirect trong sanitizeRedirectPath & sanitizeNotificationPath", () => {
    expect(sanitizeRedirectPath("/\t/evil.com")).toBeNull()
    expect(sanitizeRedirectPath("/\n/evil.com")).toBeNull()
    expect(sanitizeRedirectPath("/\r/evil.com")).toBeNull()
    expect(sanitizeRedirectPath("/foo\\bar")).toBeNull()
    expect(sanitizeRedirectPath("/student/\x00evil")).toBeNull()
    expect(sanitizeRedirectPath("/student/\x7fevil")).toBeNull()
    expect(sanitizeRedirectPath("/student/courses/ielts?tab=1#top")).toBe(
      "/student/courses/ielts?tab=1#top"
    )

    expect(sanitizeNotificationPath("/student/results/att-1")).toBe(
      "/student/results/att-1"
    )
    expect(sanitizeNotificationPath("/\t/evil.com")).toBeNull()
    expect(sanitizeNotificationPath("/\n/evil.com")).toBeNull()
    expect(sanitizeNotificationPath("/\r/evil.com")).toBeNull()
    expect(sanitizeNotificationPath("//evil.com")).toBeNull()
    expect(sanitizeNotificationPath("/\\evil.com")).toBeNull()
    expect(sanitizeNotificationPath("https://evil.com")).toBeNull()
  })
})
