import { beforeEach, describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import { getMyAttemptsApi, listSubmissionsApi } from "./attempts"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
}))

const mockClient = vi.mocked(apiClient)

describe("getMyAttemptsApi", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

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

  it("truyền đầy đủ examKind, skill, search vào URLSearchParams", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        items: [],
        pagination: { total: 0, page: 2, limit: 10, totalPages: 1 },
      },
    })

    await getMyAttemptsApi({
      page: 2,
      limit: 10,
      status: "submitted",
      examKind: "practice",
      skill: "reading",
      search: "Cambridge 18",
    })

    expect(mockClient).toHaveBeenCalledWith(
      "/api/attempts/my?page=2&limit=10&status=submitted&examKind=practice&skill=reading&search=Cambridge+18"
    )
  })

  it("gọi endpoint gốc khi không truyền bộ lọc", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        items: [],
        pagination: { total: 0, page: 1, limit: 20, totalPages: 1 },
      },
    })

    await getMyAttemptsApi()

    expect(mockClient).toHaveBeenCalledWith("/api/attempts/my")
  })
})

describe("listSubmissionsApi", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("truyền gradingStatus khi khác 'all' và bỏ qua khi 'all'", async () => {
    mockClient.mockResolvedValue({
      data: {
        items: [],
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 1,
      },
    })

    await listSubmissionsApi({ page: 1, gradingStatus: "pending_writing" })
    expect(mockClient).toHaveBeenNthCalledWith(
      1,
      "/api/attempts/submissions?page=1&gradingStatus=pending_writing"
    )

    await listSubmissionsApi({ page: 1, gradingStatus: "graded" })
    expect(mockClient).toHaveBeenNthCalledWith(
      2,
      "/api/attempts/submissions?page=1&gradingStatus=graded"
    )

    await listSubmissionsApi({ page: 1, gradingStatus: "all" })
    expect(mockClient).toHaveBeenNthCalledWith(3, "/api/attempts/submissions?page=1")
  })
})
