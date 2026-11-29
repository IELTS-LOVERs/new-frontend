import { describe, expect, it } from "vitest"
import type { AdminDashboardStats } from "@/lib/api/dashboard"
import {
  computeAdminDashboardKpis,
  formatEventBreakdown,
  formatRecentSubmissionScore,
} from "./admin-overview-helpers"

describe("admin-overview-helpers", () => {
  it("computes KPIs safely when AdminDashboardStats is undefined or partial", () => {
    expect(computeAdminDashboardKpis(undefined)).toEqual({
      totalUsers: 0,
      studentsCount: 0,
      teachersCount: 0,
      activeUsersCount: 0,
      pendingUsersCount: 0,
      totalClasses: 0,
      totalStudents: 0,
      pendingGradingCount: 0,
      averageScoreText: "—",
      suspiciousAttemptsCount: 0,
    })

    const partial = {
      totalUsers: 42,
      studentsCount: 35,
      teachersCount: 5,
      activeUsersCount: 30,
      pendingUsersCount: 7,
      totalClasses: 4,
      totalStudents: 38,
      pendingGradingCount: 3,
      averageScore: 6.5,
      suspiciousAttemptsCount: 2,
      recentSubmissions: [],
    } satisfies AdminDashboardStats

    expect(computeAdminDashboardKpis(partial)).toEqual({
      totalUsers: 42,
      studentsCount: 35,
      teachersCount: 5,
      activeUsersCount: 30,
      pendingUsersCount: 7,
      totalClasses: 4,
      totalStudents: 38,
      pendingGradingCount: 3,
      averageScoreText: "6.5",
      suspiciousAttemptsCount: 2,
    })
  })

  it("formats event breakdowns sorted descending and capped at maxItems", () => {
    expect(formatEventBreakdown(undefined)).toEqual([])
    expect(
      formatEventBreakdown({ TAB_SWITCH: 4, PASTE: 2, COPY: 0, FULLSCREEN_EXIT: 5 }, 2)
    ).toEqual([
      { type: "FULLSCREEN_EXIT", label: "Thoát toàn màn hình", count: 5 },
      { type: "TAB_SWITCH", label: "Rời tab", count: 4 },
    ])
  })

  it("formats recent submission scores for band and raw modes", () => {
    expect(
      formatRecentSubmissionScore({
        attemptId: "1",
        studentId: "s1",
        studentName: "An",
        examTitle: "Mock 1",
        submittedAt: null,
        overallBand: 7.5,
        suspicious: false,
        examKind: "mock",
        scoringMode: "band",
      })
    ).toBe("Band 7.5")

    expect(
      formatRecentSubmissionScore({
        attemptId: "2",
        studentId: "s2",
        studentName: "Bình",
        examTitle: "Practice 1",
        submittedAt: null,
        overallBand: null,
        suspicious: false,
        examKind: "practice",
        scoringMode: "raw",
        correctCount: 32,
        totalPoints: 40,
        percentage: 80,
      })
    ).toBe("32/40 (80%)")
  })
})
