import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import TeacherStudentsPage from "./page"
import { useClassesQuery } from "@/hooks/use-classes"
import {
  useAddStudentsToClassMutation,
  useApproveUserMutation,
  useRegisteredStudentsQuery,
  useUpdateStudentStatusMutation,
  useUpdateUserTierMutation,
} from "@/hooks/use-students"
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

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: vi.fn(),
}))

vi.mock("@/hooks/use-students", () => ({
  useRegisteredStudentsQuery: vi.fn(),
  useAddStudentsToClassMutation: vi.fn(),
  useApproveUserMutation: vi.fn(),
  useUpdateUserTierMutation: vi.fn(),
  useUpdateStudentStatusMutation: vi.fn(),
}))

vi.mock("@/components/shared/user-lifecycle-dialogs", () => ({
  DeleteUserAlertDialog: () => null,
  RejectUserDialog: () => null,
  StudentWarningsDialog: () => null,
}))

vi.mock("@/features/students/components/student-tracking-edit-dialog", () => ({
  StudentTrackingEditDialog: () => null,
}))

vi.mock("@/features/students/components/student-foundation-spreadsheet", () => ({
  StudentFoundationSpreadsheet: () => <div data-testid="spreadsheet" />,
}))

describe("TeacherStudentsPage (/teacher/students)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useClassesQuery).mockReturnValue({
      data: [{ id: "cls-1", name: "IELTS 6.5", code: "C1", studentsCount: 10 }],
    } as unknown as ReturnType<typeof useClassesQuery>)

    vi.mocked(useRegisteredStudentsQuery).mockReturnValue({
      data: {
        items: [
          {
            id: "st-1",
            email: "hv@example.com",
            fullName: "Nguyen Van A",
            role: "student",
            status: "active",
            classes: [{ id: "cls-1", name: "IELTS 6.5", code: "C1" }],
            warningCount: 1,
          },
        ],
        meta: { total: 1, page: 1, limit: 20, totalPages: 1, upcomingExamCount: 0 },
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useRegisteredStudentsQuery>)

    vi.mocked(useAddStudentsToClassMutation).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useAddStudentsToClassMutation>)
    vi.mocked(useApproveUserMutation).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useApproveUserMutation>)
    vi.mocked(useUpdateUserTierMutation).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useUpdateUserTierMutation>)
    vi.mocked(useUpdateStudentStatusMutation).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useUpdateStudentStatusMutation>)
  })

  afterEach(() => {
    useAuthStore.setState({ user: null, accessToken: null, isAuthenticated: false })
    cleanup()
  })

  it("chế độ grader: ẩn thao tác sửa/duyệt/cảnh cáo/chọn hàng loạt, tắt pending/unassigned queries và xử lý thiếu SĐT", () => {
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

    render(<TeacherStudentsPage />)

    expect(useRegisteredStudentsQuery).toHaveBeenCalledWith({ status: "pending", limit: 1 }, false)
    expect(useRegisteredStudentsQuery).toHaveBeenCalledWith({ unassigned: true, limit: 1 }, false)
    expect(screen.queryByRole("checkbox", { name: /Chọn tất cả/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Thao tác với Nguyen Van A/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Chưa vào lớp/i })).toBeNull()
    expect(screen.queryByText(/Bảng điểm cột mốc/i)).toBeNull()
    expect(screen.getByRole("link", { name: /Tiến độ/i }).getAttribute("href")).toBe(
      "/teacher/students/st-1/progress"
    )
    expect(screen.queryByText("Chưa có số điện thoại")).toBeNull()
  })
})
