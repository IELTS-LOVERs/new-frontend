import { beforeEach, describe, expect, it, vi } from "vitest"
import TeacherQuestionsRedirect from "./page"

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`)
})

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}))

beforeEach(() => {
  mockRedirect.mockClear()
})

describe("TeacherQuestionsRedirect (/teacher/questions)", () => {
  it("redirects to /teacher/materials/bank?tab=questions when no query params are present", async () => {
    await expect(
      TeacherQuestionsRedirect({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("NEXT_REDIRECT:/teacher/materials/bank?tab=questions")
  })

  it("preserves ?open=new&skill=reading and adds tab=questions", async () => {
    await expect(
      TeacherQuestionsRedirect({
        searchParams: Promise.resolve({ open: "new", skill: "reading" }),
      })
    ).rejects.toThrow(
      "NEXT_REDIRECT:/teacher/materials/bank?open=new&skill=reading&tab=questions"
    )
  })
})
