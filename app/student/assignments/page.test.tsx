import { describe, expect, it, vi, beforeEach } from "vitest"
import StudentAssignmentsRedirect from "./page"

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`)
})

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}))

describe("StudentAssignmentsRedirect", () => {
  beforeEach(() => {
    mockRedirect.mockClear()
  })

  it("redirects to /student/exams without query string when searchParams is empty", async () => {
    await expect(
      StudentAssignmentsRedirect({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("NEXT_REDIRECT:/student/exams")
    expect(mockRedirect).toHaveBeenCalledWith("/student/exams")
  })

  it("preserves status, classId, kind, and array params on redirect to /student/exams", async () => {
    await expect(
      StudentAssignmentsRedirect({
        searchParams: Promise.resolve({
          status: "in_progress",
          classId: "cls-1",
          kind: "mock",
          tag: ["a", "b"],
          empty: "",
        }),
      })
    ).rejects.toThrow(
      "NEXT_REDIRECT:/student/exams?status=in_progress&classId=cls-1&kind=mock&tag=a&tag=b"
    )
    expect(mockRedirect).toHaveBeenCalledWith(
      "/student/exams?status=in_progress&classId=cls-1&kind=mock&tag=a&tag=b"
    )
  })
})
