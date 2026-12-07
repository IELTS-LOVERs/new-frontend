import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import TeacherDashboardPage from "./page"
import { useTeacherDashboardQuery } from "@/hooks/use-dashboard"
import { useAuthStore } from "@/stores/auth.store"

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("@/hooks/use-dashboard", () => ({
  useTeacherDashboardQuery: vi.fn(),
}))

vi.mock("@/components/shared/student-warnings-dialog", () => ({
  StudentWarningsDialog: () => null,
}))

vi.mock("./_components/teacher-recent-submissions-table", () => ({
  TeacherRecentSubmissionsTable: () => <div data-testid="recent-submissions" />,
}))

describe("TeacherDashboardPage (/teacher)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useTeacherDashboardQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useTeacherDashboardQuery>)
  })

  afterEach(() => {
    useAuthStore.setState({ user: null, accessToken: null, isAuthenticated: false })
    cleanup()
  })

  it("D6: gates useTeacherDashboardQuery (enabled=false) and shows link to /teacher/submissions when grader", () => {
    useAuthStore.setState({
      user: {
        id: "grader-1",
        email: "grader@example.com",
        fullName: "Trợ giảng An",
        role: "teacher",
        status: "active",
        teacherProfile: { mode: "grader" },
      } as unknown as ReturnType<typeof useAuthStore.getState>["user"],
    })

    render(<TeacherDashboardPage />)

    expect(useTeacherDashboardQuery).toHaveBeenCalledWith(false, undefined)
    const link = screen.getByRole("link", { name: /Bài nộp & Chấm điểm/i })
    expect(link.getAttribute("href")).toBe("/teacher/submissions")
  })

  it("calls useTeacherDashboardQuery with enabled=true for full teacher", () => {
    useAuthStore.setState({
      user: {
        id: "teacher-1",
        email: "full@example.com",
        fullName: "Cô Hoa",
        role: "teacher",
        status: "active",
        teacherProfile: { mode: "full" },
      } as unknown as ReturnType<typeof useAuthStore.getState>["user"],
    })

    render(<TeacherDashboardPage />)

    expect(useTeacherDashboardQuery).toHaveBeenCalledWith(true, undefined)
  })
})
