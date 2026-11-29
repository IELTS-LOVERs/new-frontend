import { beforeEach, describe, expect, it, vi } from "vitest"
import TeacherMediaRedirect from "./page"

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`)
})

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}))

beforeEach(() => {
  mockRedirect.mockClear()
})

describe("TeacherMediaRedirect (/teacher/media)", () => {
  it("redirects to /teacher/materials/bank?tab=media when no query params are present", async () => {
    await expect(
      TeacherMediaRedirect({ searchParams: Promise.resolve({}) })
    ).rejects.toThrow("NEXT_REDIRECT:/teacher/materials/bank?tab=media")
  })

  it("preserves ?type=image&page=2 and adds tab=media", async () => {
    await expect(
      TeacherMediaRedirect({
        searchParams: Promise.resolve({ type: "image", page: "2" }),
      })
    ).rejects.toThrow(
      "NEXT_REDIRECT:/teacher/materials/bank?type=image&page=2&tab=media"
    )
  })
})
