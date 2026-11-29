import { beforeEach, describe, expect, it, vi } from "vitest"
import StudentResultsRedirect from "./page"

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`)
})

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}))

beforeEach(() => {
  mockRedirect.mockClear()
})

describe("StudentResultsRedirect", () => {
  it("redirects to /student/progress?tab=history when no query params are present", async () => {
    await expect(
      StudentResultsRedirect({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("NEXT_REDIRECT:/student/progress?tab=history")
    expect(mockRedirect).toHaveBeenCalledWith("/student/progress?tab=history")
  })

  it("preserves 100% of incoming query params (?page, ?status, ?examId) and adds tab=history", async () => {
    await expect(
      StudentResultsRedirect({
        searchParams: Promise.resolve({
          page: "2",
          status: "submitted",
          examId: "exam-42",
        }),
      })
    ).rejects.toThrow(
      "NEXT_REDIRECT:/student/progress?page=2&status=submitted&examId=exam-42&tab=history"
    )
    expect(mockRedirect).toHaveBeenCalledWith(
      "/student/progress?page=2&status=submitted&examId=exam-42&tab=history"
    )
  })

  it("preserves explicit tab param without overwriting it", async () => {
    await expect(
      StudentResultsRedirect({
        searchParams: Promise.resolve({ tab: "overview", page: "3" }),
      })
    ).rejects.toThrow("NEXT_REDIRECT:/student/progress?tab=overview&page=3")
  })
})
