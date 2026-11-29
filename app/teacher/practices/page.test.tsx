import { beforeEach, describe, expect, it, vi } from "vitest"
import TeacherPracticesRedirect from "./page"

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`)
})

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}))

beforeEach(() => {
  mockRedirect.mockClear()
})

describe("TeacherPracticesRedirect (/teacher/practices)", () => {
  it("redirects to /teacher/materials/exams?tab=practice when no query params are present", async () => {
    await expect(
      TeacherPracticesRedirect({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("NEXT_REDIRECT:/teacher/materials/exams?tab=practice")
  })

  it("preserves ?status=draft&skill=reading and adds tab=practice", async () => {
    await expect(
      TeacherPracticesRedirect({
        searchParams: Promise.resolve({ status: "draft", skill: "reading" }),
      })
    ).rejects.toThrow(
      "NEXT_REDIRECT:/teacher/materials/exams?status=draft&skill=reading&tab=practice"
    )
  })
})
