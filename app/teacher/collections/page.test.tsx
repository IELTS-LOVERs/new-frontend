import { beforeEach, describe, expect, it, vi } from "vitest"
import TeacherCollectionsRedirect from "./page"

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`)
})

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}))

beforeEach(() => {
  mockRedirect.mockClear()
})

describe("TeacherCollectionsRedirect (/teacher/collections)", () => {
  it("redirects to /teacher/materials/exams?tab=collections when no query params are present", async () => {
    await expect(
      TeacherCollectionsRedirect({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("NEXT_REDIRECT:/teacher/materials/exams?tab=collections")
  })

  it("preserves ?c=col-1 and adds tab=collections", async () => {
    await expect(
      TeacherCollectionsRedirect({
        searchParams: Promise.resolve({ c: "col-1" }),
      })
    ).rejects.toThrow(
      "NEXT_REDIRECT:/teacher/materials/exams?c=col-1&tab=collections"
    )
  })
})
