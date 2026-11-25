import { describe, expect, it } from "vitest"
import { ApiError } from "@/lib/api/client"
import type { DeleteExamResult } from "@/lib/api/exams"
import type { ExamListItem } from "@/lib/api/types"
import {
  partitionSelectedExams,
  summarizeBulkDeleteResults,
  summarizeBulkSettledResult,
} from "./exam-list-helpers"

const makeExam = (overrides: Partial<ExamListItem> = {}): ExamListItem => ({
  id: "e1",
  title: "Mock Test 1",
  durationMinutes: 60,
  status: "draft",
  createdAt: "2026-01-01T00:00:00Z",
  skills: ["reading"],
  hasAttempts: false,
  hasAssignments: false,
  ...overrides,
})

describe("partitionSelectedExams", () => {
  it("separates deletable, published, assigned, and kept exams accurately", () => {
    const items = [
      makeExam({ id: "draft-free", status: "draft", hasAssignments: true }),
      makeExam({ id: "closed-free", status: "closed", hasAttempts: false }),
      makeExam({ id: "closed-attempts", status: "closed", hasAttempts: true }),
      makeExam({ id: "pub-no-attempts", status: "published", hasAttempts: false }),
      makeExam({ id: "pub-attempts", status: "published", hasAttempts: true }),
      makeExam({ id: "unselected", status: "draft" }),
    ]
    const selected = new Set([
      "draft-free",
      "closed-free",
      "closed-attempts",
      "pub-no-attempts",
      "pub-attempts",
    ])

    const result = partitionSelectedExams(items, selected)
    expect(result.selectedItems).toHaveLength(5)
    expect(result.selectedDeletable.map((e) => e.id)).toEqual([
      "draft-free",
      "closed-free",
    ])
    expect(result.selectedPublished.map((e) => e.id)).toEqual([
      "pub-no-attempts",
      "pub-attempts",
    ])
    expect(result.selectedAssignedCount).toBe(1)
    expect(result.keptPublishedCount).toBe(1)
    expect(result.keptAttemptsCount).toBe(2)
  })
})

describe("summarizeBulkDeleteResults", () => {
  it("returns success summary when all deletions succeed without kept notes", () => {
    const deletable = [makeExam({ id: "e1" }), makeExam({ id: "e2" })]
    const results: PromiseSettledResult<DeleteExamResult>[] = [
      {
        status: "fulfilled",
        value: { message: "ok", deletedAssignments: 0, deletedAttempts: 0 },
      },
      {
        status: "fulfilled",
        value: { message: "ok", deletedAssignments: 0, deletedAttempts: 0 },
      },
    ]

    const summary = summarizeBulkDeleteResults(deletable, results, 0, 0)
    expect(summary.toastKind).toBe("success")
    expect(summary.successCount).toBe(2)
    expect(Array.from(summary.deletedIds)).toEqual(["e1", "e2"])
    expect(summary.title).toBe("Đã xoá thành công 2 đề thi.")
    expect(summary.description).toBeUndefined()
  })

  it("returns info summary with deleted assignments and partial failure reasons", () => {
    const deletable = [
      makeExam({ id: "e1" }),
      makeExam({ id: "e2" }),
      makeExam({ id: "e3" }),
    ]
    const results: PromiseSettledResult<DeleteExamResult>[] = [
      {
        status: "fulfilled",
        value: { message: "ok", deletedAssignments: 3, deletedAttempts: 0 },
      },
      {
        status: "rejected",
        reason: new ApiError(400, "EXAM_HAS_ATTEMPTS", "Has attempts"),
      },
      {
        status: "rejected",
        reason: new Error("Network"),
      },
    ]

    const summary = summarizeBulkDeleteResults(deletable, results, 1, 1)
    expect(summary.toastKind).toBe("info")
    expect(summary.successCount).toBe(1)
    expect(Array.from(summary.deletedIds)).toEqual(["e1"])
    expect(summary.description).toContain("Đã xoá kèm 3 bài tập đã giao.")
    expect(summary.description).toContain("1 đề đã xuất bản được giữ lại")
    expect(summary.description).toContain("1 đề đã có học sinh làm bài được giữ lại")
    expect(summary.description).toContain("1 đề đã có học sinh làm bài, 1 đề gặp lỗi")
  })

  it("returns error summary when all deletions fail", () => {
    const deletable = [makeExam({ id: "e1" })]
    const results: PromiseSettledResult<DeleteExamResult>[] = [
      {
        status: "rejected",
        reason: new ApiError(400, "EXAM_HAS_ATTEMPTS", "Has attempts"),
      },
    ]

    const summary = summarizeBulkDeleteResults(deletable, results, 0, 0)
    expect(summary.toastKind).toBe("error")
    expect(summary.successCount).toBe(0)
    expect(summary.deletedIds.size).toBe(0)
    expect(summary.title).toContain("1 đề đã có học sinh làm bài")
  })
})

describe("summarizeBulkSettledResult", () => {
  it("reports error (never false success) when successCount is 0", () => {
    const results: PromiseSettledResult<unknown>[] = [
      { status: "rejected", reason: new Error("fail 1") },
      { status: "rejected", reason: new Error("fail 2") },
    ]

    const summary = summarizeBulkSettledResult(results, "nhân bản")
    expect(summary.toastKind).toBe("error")
    expect(summary.successCount).toBe(0)
    expect(summary.failCount).toBe(2)
    expect(summary.title).toBe("Không thể nhân bản các đề thi đã chọn.")
  })

  it("reports success with partial failure description when some fail", () => {
    const results: PromiseSettledResult<unknown>[] = [
      { status: "fulfilled", value: { id: "c1" } },
      { status: "rejected", reason: new Error("fail") },
    ]

    const summary = summarizeBulkSettledResult(results, "đóng")
    expect(summary.toastKind).toBe("success")
    expect(summary.successCount).toBe(1)
    expect(summary.failCount).toBe(1)
    expect(summary.title).toBe("Đã đóng 1 đề thi thành công.")
    expect(summary.description).toBe("1 đề không thể đóng.")
  })

  it("reports clean success when all succeed", () => {
    const results: PromiseSettledResult<unknown>[] = [
      { status: "fulfilled", value: { id: "c1" } },
      { status: "fulfilled", value: { id: "c2" } },
    ]

    const summary = summarizeBulkSettledResult(results, "nhân bản")
    expect(summary.toastKind).toBe("success")
    expect(summary.successCount).toBe(2)
    expect(summary.failCount).toBe(0)
    expect(summary.description).toBeUndefined()
  })
})
