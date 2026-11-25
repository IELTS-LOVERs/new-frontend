import { describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import { getClassesApi } from "./classes"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
}))

const mockClient = vi.mocked(apiClient)

describe("getClassesApi", () => {
  it("bảo toàn assignmentsCount trả về từ backend", async () => {
    mockClient.mockResolvedValueOnce({
      data: [
        {
          id: "c1",
          name: "IELTS 7.0",
          code: "ABC123",
          studentsCount: 18,
          assignmentsCount: 5,
        },
      ],
    })

    const classes = await getClassesApi()
    expect(classes[0].assignmentsCount).toBe(5)
  })
})
