import { describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import {
  getAdminDashboardApi,
  getApiHealthApi,
  getMaterialsSummaryApi,
} from "./dashboard"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
}))

const mockClient = vi.mocked(apiClient)

describe("getMaterialsSummaryApi", () => {
  it("gọi GET /api/dashboard/materials-summary và trả về số lượng học liệu", async () => {
    const summary = {
      examsCount: 12,
      practicesCount: 8,
      questionsCount: 45,
      collectionsCount: 4,
      mediaCount: 19,
    }
    mockClient.mockResolvedValueOnce({ data: summary })

    const result = await getMaterialsSummaryApi()

    expect(mockClient).toHaveBeenCalledWith("/api/dashboard/materials-summary")
    expect(result).toEqual(summary)
  })
})

describe("getAdminDashboardApi", () => {
  it("gọi GET /api/dashboard/admin và trả về thống kê quản trị", async () => {
    const stats = {
      totalClasses: 6,
      totalStudents: 120,
      pendingGradingCount: 4,
      averageScore: 6.5,
      recentSubmissions: [],
      totalUsers: 135,
      pendingUsersCount: 3,
      activeUsersCount: 130,
      teachersCount: 12,
      studentsCount: 120,
      suspiciousAttemptsCount: 2,
    }
    mockClient.mockResolvedValueOnce({ data: stats })

    const result = await getAdminDashboardApi()

    expect(mockClient).toHaveBeenCalledWith("/api/dashboard/admin")
    expect(result).toEqual(stats)
  })
})

describe("getApiHealthApi", () => {
  it("gọi GET /api/health và trả về trạng thái dịch vụ", async () => {
    const health = { status: "ok", timestamp: "2026-11-27T19:00:00.000Z" }
    mockClient.mockResolvedValueOnce({ data: health })

    const result = await getApiHealthApi()

    expect(mockClient).toHaveBeenCalledWith("/api/health")
    expect(result).toEqual(health)
  })
})
