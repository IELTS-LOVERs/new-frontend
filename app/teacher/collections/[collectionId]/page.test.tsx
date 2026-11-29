import { beforeEach, describe, expect, it, vi } from "vitest"
import TeacherCollectionIdRedirect from "./page"

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`)
})

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}))

beforeEach(() => {
  mockRedirect.mockClear()
})

describe("TeacherCollectionIdRedirect (/teacher/collections/[collectionId])", () => {
  it("redirects to /teacher/materials/exams?tab=collections&c=<id>", async () => {
    await expect(
      TeacherCollectionIdRedirect({
        params: Promise.resolve({ collectionId: "col-99" }),
        searchParams: Promise.resolve({}),
      })
    ).rejects.toThrow(
      "NEXT_REDIRECT:/teacher/materials/exams?tab=collections&c=col-99"
    )
  })

  it("preserves incoming query params alongside ?tab=collections&c=<id>", async () => {
    await expect(
      TeacherCollectionIdRedirect({
        params: Promise.resolve({ collectionId: "col-99" }),
        searchParams: Promise.resolve({ page: "2" }),
      })
    ).rejects.toThrow(
      "NEXT_REDIRECT:/teacher/materials/exams?page=2&tab=collections&c=col-99"
    )
  })
})
