import { describe, expect, it } from "vitest"
import { buildPreservedQueryUrl } from "./preserved-redirect"

describe("buildPreservedQueryUrl", () => {
  it("trả về pathname gốc khi không có query params và không có forcedParams", () => {
    expect(buildPreservedQueryUrl("/student/exams", {})).toBe("/student/exams")
  })

  it("bảo toàn toàn bộ string và string[] params, bỏ qua undefined/rỗng", () => {
    const url = buildPreservedQueryUrl("/student/exams", {
      classId: "cls_1",
      status: "not_started",
      tag: ["listening", "mock"],
      empty: "",
      missing: undefined,
    })
    expect(url).toBe(
      "/student/exams?classId=cls_1&status=not_started&tag=listening&tag=mock"
    )
  })

  it("bổ sung forcedParams khi chưa tồn tại và không ghi đè param đã có", () => {
    expect(
      buildPreservedQueryUrl(
        "/student/progress",
        { page: "2", status: "submitted" },
        { tab: "history" }
      )
    ).toBe("/student/progress?page=2&status=submitted&tab=history")

    expect(
      buildPreservedQueryUrl(
        "/student/progress",
        { tab: "overview", page: "1" },
        { tab: "history" }
      )
    ).toBe("/student/progress?tab=overview&page=1")
  })
})
