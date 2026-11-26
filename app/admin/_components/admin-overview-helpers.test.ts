import { describe, expect, it } from "vitest"
import type { UsersSummary } from "@/lib/api/users"
import { computeAdminOverviewKpis } from "./admin-overview-helpers"

describe("admin-overview-helpers", () => {
  it("handles partial or missing summary.byRole and summary.byStatus safely", () => {
    const partialSummary = {
      total: 12,
    } as unknown as UsersSummary

    expect(
      computeAdminOverviewKpis({
        summary: partialSummary,
        pendingTotal: 4,
        pendingItemsLength: 2,
        examsTotal: 8,
        examsItemsLength: 5,
        suspiciousCount: 1,
      })
    ).toEqual({
      totalUsers: 12,
      studentCount: 0,
      teacherCount: 0,
      adminCount: 0,
      pendingCount: 4,
      suspendedCount: 0,
      totalClasses: 0,
      totalStudents: 0,
      totalExams: 8,
      pendingGradingCount: 0,
      averageScoreText: "—",
      suspiciousCount: 1,
    })

    expect(
      computeAdminOverviewKpis({
        summary: undefined,
        pendingTotal: undefined,
        pendingItemsLength: 3,
        examsTotal: undefined,
        examsItemsLength: 6,
        suspiciousCount: 0,
      })
    ).toMatchObject({
      totalUsers: 0,
      studentCount: 0,
      teacherCount: 0,
      adminCount: 0,
      pendingCount: 3,
      suspendedCount: 0,
      totalExams: 6,
    })
  })
})
