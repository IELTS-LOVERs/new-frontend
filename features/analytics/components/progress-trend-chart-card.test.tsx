import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { StudentProgressAnalytics } from "@/lib/api/types"
import { StudentProgressTrend } from "./progress-trend-chart-card"

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

afterEach(() => {
  cleanup()
})

const analyticsWithMockAndSpeaking: StudentProgressAnalytics = {
  studentId: "stu-1",
  student: { id: "stu-1", fullName: "Minh Anh", email: "minhanh@ielts.vn" },
  targetBand: 7.5,
  deltaFromTarget: 0,
  latest: { overall: 8.0, listening: 8.5, reading: 7.5, writing: 7.5 },
  rollingMockBand: {
    overall: 7.5,
    listening: 8.0,
    reading: 8.0,
    writing: 7.0,
    speaking: 7.0,
    mockAttemptsCount: 3,
  },
  points: [
    {
      attemptId: "att-1",
      examId: "ex-1",
      examTitle: "Mock 1",
      submittedAt: "2026-11-15T10:00:00Z",
      listening: 7.5,
      reading: 7.5,
      writing: 6.5,
      overall: 7.0,
      examKind: "mock",
    },
    {
      attemptId: "att-2",
      examId: "ex-2",
      examTitle: "Mock 2",
      submittedAt: "2026-11-20T10:00:00Z",
      listening: 7.5,
      reading: 8.5,
      writing: 7.0,
      overall: 7.5,
      examKind: "mock",
    },
    {
      attemptId: "att-3",
      examId: "ex-3",
      examTitle: "Mock 3",
      submittedAt: "2026-11-28T10:00:00Z",
      listening: 8.5,
      reading: 7.5,
      writing: 7.5,
      overall: 8.0,
      examKind: "mock",
    },
  ],
  speakingEvaluations: [
    {
      id: "spk-1",
      evaluatedAt: "2026-11-20T09:00:00Z",
      criteria: { fc: 6.5, lr: 6.5, gra: 6.5, p: 6.5 },
      overallBand: 6.5,
      sessionLabel: "Speaking 1",
    },
    {
      id: "spk-2",
      evaluatedAt: "2026-11-27T09:00:00Z",
      criteria: { fc: 7.0, lr: 7.5, gra: 7.0, p: 6.5 },
      overallBand: 7.0,
      sessionLabel: "Speaking 2",
    },
  ],
}

describe("StudentProgressTrend", () => {
  it("keeps Mock band series continuous without duplicate dates or Speaking-only null gaps", () => {
    const { container } = render(
      <StudentProgressTrend analytics={analyticsWithMockAndSpeaking} targetBand={7.5} />
    )

    const xTicks = Array.from(
      container.querySelectorAll('[data-slot="area-trend-xtick"]')
    ).map((el) => el.textContent)
    expect(xTicks).toEqual(["15/11", "20/11", "28/11"])

    const paths = container.querySelectorAll('[data-slot="area-trend-path"]')
    expect(paths).toHaveLength(1)

    fireEvent.click(screen.getByRole("tab", { name: /Speaking/i }))
    const speakingTicks = Array.from(
      container.querySelectorAll('[data-slot="area-trend-xtick"]')
    ).map((el) => el.textContent)
    expect(speakingTicks).toEqual(["20/11", "27/11"])
    expect(container.querySelectorAll('[data-slot="area-trend-path"]')).toHaveLength(1)
  })
})
