import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { StudentProgressView } from "./student-progress-view"
import type { StudentProgressAnalytics } from "@/lib/api/types"

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("@/components/shared/charts", () => ({
  LineChart: () => <div data-testid="line-chart" />,
}))

vi.mock("@/features/practice/components/practice-heatmap", () => ({
  PracticeHeatmap: () => <div data-testid="practice-heatmap" />,
}))

const emptyAnalytics: StudentProgressAnalytics = {
  studentId: "stu-1",
  student: {
    id: "stu-1",
    fullName: "Minh Anh",
    email: "minhanh@example.com",
  },
  targetBand: 7.0,
  deltaFromTarget: null,
  latest: { overall: null, listening: null, reading: null, writing: null },
  points: [],
}

describe("StudentProgressView", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders /student/practice and /student/exams CTAs in empty state and header for student viewer", () => {
    render(
      <StudentProgressView
        analytics={emptyAnalytics}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        viewer="student"
      />
    )

    const practiceHeaderLink = screen.getByRole("link", { name: "Kho luyện tập" })
    const practiceEmptyLink = screen.getByRole("link", { name: "Luyện tập theo kỹ năng" })
    const examsHeaderLink = screen.getByRole("link", { name: "Bài thi được giao" })
    const examsEmptyLink = screen.getByRole("link", { name: "Xem bài thi được giao" })
    const resultsLink = screen.getByRole("link", { name: "Xem bảng điểm" })

    expect(practiceHeaderLink.getAttribute("href")).toBe("/student/practice")
    expect(practiceEmptyLink.getAttribute("href")).toBe("/student/practice")
    expect(examsHeaderLink.getAttribute("href")).toBe("/student/exams")
    expect(examsEmptyLink.getAttribute("href")).toBe("/student/exams")
    expect(resultsLink.getAttribute("href")).toBe("/student/results")
  })

  it("hides student CTAs and preserves backHref when viewer === 'teacher'", () => {
    render(
      <StudentProgressView
        analytics={emptyAnalytics}
        isLoading={false}
        error={null}
        onRetry={vi.fn()}
        viewer="teacher"
        backHref="/teacher/students"
        backLabel="Danh sách học viên"
      />
    )

    expect(screen.queryByRole("link", { name: /Kho luyện tập/i })).toBeNull()
    expect(screen.queryByRole("link", { name: /Luyện tập theo kỹ năng/i })).toBeNull()
    expect(screen.queryByRole("link", { name: /Xem bảng điểm/i })).toBeNull()
    const backLink = screen.getByRole("link", { name: /Danh sách học viên/i })
    expect(backLink.getAttribute("href")).toBe("/teacher/students")
  })
})
