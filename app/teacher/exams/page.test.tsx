import { beforeEach, describe, expect, it, vi } from "vitest"
import TeacherExamsRedirect from "./page"

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`)
})

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}))

beforeEach(() => {
  mockRedirect.mockClear()
})

describe("TeacherExamsRedirect (/teacher/exams)", () => {
  it("redirects to /teacher/materials/exams?tab=mock when no query params are present", async () => {
    await expect(
      TeacherExamsRedirect({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("NEXT_REDIRECT:/teacher/materials/exams?tab=mock")
    expect(mockRedirect).toHaveBeenCalledWith("/teacher/materials/exams?tab=mock")
  })

  it("preserves ?status=draft&skill=reading and adds tab=mock", async () => {
    await expect(
      TeacherExamsRedirect({
        searchParams: Promise.resolve({ status: "draft", skill: "reading" }),
      })
    ).rejects.toThrow(
      "NEXT_REDIRECT:/teacher/materials/exams?status=draft&skill=reading&tab=mock"
    )
  })

  it("preserves explicit tab param without overwriting it", async () => {
    await expect(
      TeacherExamsRedirect({
        searchParams: Promise.resolve({ tab: "practice", page: "2" }),
      })
    ).rejects.toThrow(
      "NEXT_REDIRECT:/teacher/materials/exams?tab=practice&page=2"
    )
  })
})
