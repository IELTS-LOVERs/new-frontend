import { describe, expect, it } from "vitest"
import {
  STUDENT_PAGE_SIZE,
  STUDENT_STATUS_LABEL,
  summarizeBulkAssignResult,
} from "./student-helpers"

describe("student-helpers", () => {
  it("exposes expected pagination size and Vietnamese status labels", () => {
    expect(STUDENT_PAGE_SIZE).toBe(20)
    expect(STUDENT_STATUS_LABEL.pending).toBe("Chờ duyệt")
    expect(STUDENT_STATUS_LABEL.active).toBe("Hoạt động")
    expect(STUDENT_STATUS_LABEL.suspended).toBe("Đã khoá")
    expect(STUDENT_STATUS_LABEL.rejected).toBe("Từ chối")
  })

  it("summarizeBulkAssignResult handles all added", () => {
    expect(summarizeBulkAssignResult({ added: 3, skipped: 0, failed: 0 })).toEqual({
      ok: true,
      title: "Đã thêm 3 học sinh vào lớp",
      description: undefined,
    })
  })

  it("summarizeBulkAssignResult handles mixed added, skipped, and failed", () => {
    expect(summarizeBulkAssignResult({ added: 2, skipped: 1, failed: 1 })).toEqual({
      ok: true,
      title: "Đã thêm 2 học sinh vào lớp",
      description: "1 bạn đã ở trong lớp · 1 bạn thêm lỗi",
    })
  })

  it("summarizeBulkAssignResult handles all skipped (STUDENT_ALREADY_IN_CLASS)", () => {
    expect(summarizeBulkAssignResult({ added: 0, skipped: 2, failed: 0 })).toEqual({
      ok: false,
      title: "Không thêm được học sinh nào",
      description: "Các bạn đã chọn đều đã ở trong lớp này.",
    })
  })

  it("summarizeBulkAssignResult handles all failed", () => {
    expect(summarizeBulkAssignResult({ added: 0, skipped: 0, failed: 2 })).toEqual({
      ok: false,
      title: "Không thêm được học sinh nào",
      description: "Vui lòng thử lại sau.",
    })
  })
})
