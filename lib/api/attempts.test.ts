import { describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import { getMyAttemptsApi } from "./attempts"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
}))

const mockClient = vi.mocked(apiClient)

describe("getMyAttemptsApi", () => {
  it("hỗ trợ multi-status 'submitted,expired' trong query string", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        items: [],
        pagination: { total: 0, page: 1, limit: 20, totalPages: 1 },
      },
    })

    await getMyAttemptsApi({ status: "submitted,expired", page: 1, limit: 20 })

    expect(mockClient).toHaveBeenCalledWith(
      "/api/attempts/my?page=1&limit=20&status=submitted%2Cexpired"
    )
  })
})
