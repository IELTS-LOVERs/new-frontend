import * as React from "react"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/client"

const mockUseUsersQuery = vi.fn()
const mockUseSuspiciousAttemptsQuery = vi.fn()
const mockUseApproveUserMutation = vi.fn()
const mockUseRejectUserMutation = vi.fn()
const mockUseTeacherDashboardQuery = vi.fn()
const mockUseClassesQuery = vi.fn()
const mockUseExamsQuery = vi.fn()
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()

let mockPremiumEnabled = false

vi.mock("@/lib/feature-flags", () => ({
  get ENABLE_PREMIUM_TIERS() {
    return mockPremiumEnabled
  },
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
}))

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="alertdialog">{children}</div> : null,
  AlertDialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  AlertDialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogCancel: ({
    children,
    ...props
  }: React.ComponentProps<"button"> & { variant?: string; size?: string }) => (
    <button type="button" {...props}>
      {children}
    </button>
  ),
  AlertDialogAction: ({
    children,
    ...props
  }: React.ComponentProps<"button"> & { variant?: string; size?: string }) => (
    <button type="button" {...props}>
      {children}
    </button>
  ),
}))

vi.mock("@/hooks/use-admin", () => ({
  useUsersQuery: (...args: unknown[]) => mockUseUsersQuery(...args),
  useSuspiciousAttemptsQuery: (...args: unknown[]) =>
    mockUseSuspiciousAttemptsQuery(...args),
  useApproveUserMutation: () => mockUseApproveUserMutation(),
}))

vi.mock("@/hooks/use-students", () => ({
  useRejectUserMutation: () => mockUseRejectUserMutation(),
  useDeleteStudentWarningMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useDeleteUserMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useIssueStudentWarningMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useStudentWarningsQuery: () => ({ isLoading: false, data: [] }),
}))

vi.mock("@/hooks/use-dashboard", () => ({
  useTeacherDashboardQuery: (...args: unknown[]) => mockUseTeacherDashboardQuery(...args),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: (...args: unknown[]) => mockUseClassesQuery(...args),
}))

vi.mock("@/hooks/use-exams", () => ({
  useExamsQuery: (...args: unknown[]) => mockUseExamsQuery(...args),
}))

import AdminOverviewPage from "./page"

const mockApproveMutate = vi.fn()
const mockRejectMutate = vi.fn()
const mockUsersRefetch = vi.fn()
const mockDashboardRefetch = vi.fn()
const mockSuspiciousRefetch = vi.fn()
const mockClassesRefetch = vi.fn()
const mockExamsRefetch = vi.fn()

beforeEach(() => {
  mockPremiumEnabled = false
  mockToastSuccess.mockReset()
  mockToastError.mockReset()
  mockApproveMutate.mockReset()
  mockRejectMutate.mockReset()
  mockUsersRefetch.mockReset()
  mockDashboardRefetch.mockReset()
  mockSuspiciousRefetch.mockReset()
  mockClassesRefetch.mockReset()
  mockExamsRefetch.mockReset()

  mockUseApproveUserMutation.mockReturnValue({
    isPending: false,
    mutate: mockApproveMutate,
  })
  mockUseRejectUserMutation.mockReturnValue({
    isPending: false,
    mutate: mockRejectMutate,
  })

  mockUseUsersQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    error: null,
    refetch: mockUsersRefetch,
    data: {
      items: [
        {
          id: "u-pend-1",
          email: "lan.pham@example.com",
          fullName: "Phạm Lan",
          role: "student",
          status: "pending",
          pendingClassCode: "IELTS-7A",
          createdAt: "2026-11-20T08:00:00Z",
        },
      ],
      meta: {
        total: 12,
        page: 1,
        limit: 10,
        totalPages: 2,
        summary: {
          total: 42,
          byRole: { student: 35, teacher: 5, admin: 2 },
          byStatus: { pending: 7, active: 30, inactive: 1, suspended: 3, rejected: 1 },
        },
      },
    },
  })

  mockUseTeacherDashboardQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    error: null,
    refetch: mockDashboardRefetch,
    data: {
      totalClasses: 4,
      totalStudents: 38,
      pendingGradingCount: 3,
      averageScore: 6.5,
      recentSubmissions: [
        {
          attemptId: "att-1",
          studentId: "stu-1",
          studentName: "Trần An",
          examTitle: "Cambridge 18 Test 1",
          submittedAt: "2026-11-25T10:00:00Z",
          overallBand: 7.0,
          suspicious: false,
          examKind: "mock",
          scoringMode: "band",
        },
        {
          attemptId: "att-2",
          studentId: "stu-2",
          studentName: "Lê Minh",
          examTitle: "Reading Passage 2 Practice",
          submittedAt: "2026-11-25T11:00:00Z",
          overallBand: null,
          suspicious: true,
          examKind: "practice",
          scoringMode: "raw",
          correctCount: 30,
          totalPoints: 40,
          percentage: 75,
        },
      ],
    },
  })

  mockUseSuspiciousAttemptsQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    error: null,
    refetch: mockSuspiciousRefetch,
    data: [
      {
        attemptId: "att-sus-1",
        studentName: "Nguyễn Bảo",
        examTitle: "Mock Test 03",
        submittedAt: "2026-11-25T09:30:00Z",
        totalEvents: 5,
        eventsByType: { TAB_SWITCH: 3, COPY: 2 },
      },
    ],
  })

  mockUseClassesQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    error: null,
    refetch: mockClassesRefetch,
    data: [
      {
        id: "cls-1",
        name: "IELTS Intensive 7.0",
        code: "INT70",
        studentsCount: 18,
        assignmentsCount: 4,
      },
      {
        id: "cls-2",
        name: "Foundation 5.5",
        code: "FND55",
        studentsCount: 20,
        assignmentsCount: 2,
      },
    ],
  })

  mockUseExamsQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    error: null,
    refetch: mockExamsRefetch,
    data: {
      items: [
        {
          id: "exam-1",
          title: "IELTS Academic Full Test 01",
          durationMinutes: 165,
          status: "published",
          createdAt: "2026-11-18T00:00:00Z",
          kind: "mock",
        },
      ],
      meta: { total: 12, page: 1, limit: 5, totalPages: 3 },
    },
  })
})

afterEach(() => {
  cleanup()
})

describe("AdminOverviewPage", () => {
  it("renders KPIs, all 6 quick-action links, and monitoring feeds from the 5 queries", () => {
    render(<AdminOverviewPage />)

    expect(mockUseUsersQuery).toHaveBeenCalledWith({ status: "pending", limit: 10 })
    expect(mockUseTeacherDashboardQuery).toHaveBeenCalledTimes(1)
    expect(mockUseSuspiciousAttemptsQuery).toHaveBeenCalledWith(10)
    expect(mockUseClassesQuery).toHaveBeenCalledTimes(1)
    expect(mockUseExamsQuery).toHaveBeenCalledWith({ limit: 5 })

    expect(screen.getByRole("heading", { level: 1, name: "Tổng quan hệ thống" })).toBeTruthy()
    expect(screen.getByText("42")).toBeTruthy()
    expect(screen.getByText(/35 HS · 5 GV · 2 QTV/)).toBeTruthy()
    expect(screen.getByText(/2 lớp học · 38 học viên/)).toBeTruthy()
    expect(screen.getByText("12")).toBeTruthy()
    expect(screen.getByText(/Điểm TB Mock: 6.5/)).toBeTruthy()
    expect(screen.getByText(/3 bài Writing chờ chấm/)).toBeTruthy()

    // All 6 quick action links exist
    const hrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"))
    expect(hrefs).toContain("/admin/users")
    expect(hrefs).toContain("/admin/users?action=create")
    expect(hrefs).toContain("/admin/users?status=pending")
    expect(hrefs).toContain("/teacher/submissions?tab=suspicious")
    expect(hrefs).toContain("/teacher/classes")
    expect(hrefs).toContain("/teacher/exams")

    // Monitoring items & deep links
    expect(screen.getByText("Phạm Lan")).toBeTruthy()
    expect(screen.getByText("Xem tất cả (12)")).toBeTruthy()
    expect(screen.getByText("Nguyễn Bảo")).toBeTruthy()
    expect(screen.getByText("Rời tab: 3")).toBeTruthy()
    expect(hrefs).toContain("/teacher/submissions/att-sus-1?tab=log")

    expect(screen.getByText("Trần An")).toBeTruthy()
    expect(screen.getByText("Band 7.0")).toBeTruthy()
    expect(screen.getByText("30/40 (75%)")).toBeTruthy()
    expect(screen.getByText("IELTS Academic Full Test 01")).toBeTruthy()
    expect(screen.getByText("IELTS Intensive 7.0")).toBeTruthy()
  })

  it("renders header and quick actions immediately with independent loading skeletons and no false empty states", () => {
    mockUseUsersQuery.mockReturnValue({ isLoading: true, isError: false, refetch: mockUsersRefetch })
    mockUseTeacherDashboardQuery.mockReturnValue({
      isLoading: true,
      isError: false,
      refetch: mockDashboardRefetch,
    })
    mockUseSuspiciousAttemptsQuery.mockReturnValue({
      isLoading: true,
      isError: false,
      refetch: mockSuspiciousRefetch,
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: true,
      isError: false,
      refetch: mockClassesRefetch,
    })
    mockUseExamsQuery.mockReturnValue({ isLoading: true, isError: false, refetch: mockExamsRefetch })

    render(<AdminOverviewPage />)

    expect(screen.getByRole("heading", { level: 1, name: "Tổng quan hệ thống" })).toBeTruthy()
    expect(screen.getByText("Thao tác nhanh")).toBeTruthy()
    expect(screen.queryByText("Không có tài khoản chờ duyệt")).toBeNull()
    expect(screen.queryByText("Chưa có cảnh báo bất thường")).toBeNull()
    expect(screen.queryByText("Chưa có bài nộp nào")).toBeNull()
  })

  it("shows per-section QueryError and retry without false empty states or blocking other sections", () => {
    mockUseSuspiciousAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new ApiError(500, "SERVER_ERROR", "Lỗi dịch vụ anti-cheat"),
      refetch: mockSuspiciousRefetch,
    })

    render(<AdminOverviewPage />)

    // Anti-cheat shows error + retry, never false EmptyState
    expect(screen.queryByText("Chưa có cảnh báo bất thường")).toBeNull()
    expect(screen.getByText("Lỗi dịch vụ anti-cheat")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(mockSuspiciousRefetch).toHaveBeenCalledTimes(1)

    // Other sections remain usable
    expect(screen.getByText("Phạm Lan")).toBeTruthy()
    expect(screen.getByText("Trần An")).toBeTruthy()
  })

  it("renders independent errors for users, dashboard, exams, and classes", () => {
    mockUseUsersQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("fail users"),
      refetch: mockUsersRefetch,
    })
    mockUseTeacherDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("fail dashboard"),
      refetch: mockDashboardRefetch,
    })
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("fail exams"),
      refetch: mockExamsRefetch,
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("fail classes"),
      refetch: mockClassesRefetch,
    })

    render(<AdminOverviewPage />)

    expect(screen.getByText("Không tải được danh sách tài khoản chờ duyệt.")).toBeTruthy()
    expect(screen.getByText("Không tải được danh sách bài nộp gần đây.")).toBeTruthy()
    expect(screen.getByText("Không tải được danh sách đề thi.")).toBeTruthy()
    expect(screen.getByText("Không tải được danh sách lớp học.")).toBeTruthy()
    expect(screen.queryByText("Không có tài khoản chờ duyệt")).toBeNull()

    const retryButtons = screen.getAllByRole("button", { name: /Thử lại/i })
    expect(retryButtons).toHaveLength(4)
    retryButtons.forEach((btn) => fireEvent.click(btn))
    expect(mockUsersRefetch).toHaveBeenCalledTimes(1)
    expect(mockDashboardRefetch).toHaveBeenCalledTimes(1)
    expect(mockExamsRefetch).toHaveBeenCalledTimes(1)
    expect(mockClassesRefetch).toHaveBeenCalledTimes(1)
  })

  it("renders Vietnamese empty states when all sections succeed with empty arrays", () => {
    mockUseUsersQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockUsersRefetch,
      data: {
        items: [],
        meta: {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 0,
          summary: {
            total: 10,
            byRole: { student: 8, teacher: 1, admin: 1 },
            byStatus: { pending: 0, active: 10, inactive: 0, suspended: 0, rejected: 0 },
          },
        },
      },
    })
    mockUseTeacherDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockDashboardRefetch,
      data: {
        totalClasses: 0,
        totalStudents: 0,
        pendingGradingCount: 0,
        averageScore: null,
        recentSubmissions: [],
      },
    })
    mockUseSuspiciousAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockSuspiciousRefetch,
      data: [],
    })
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockClassesRefetch,
      data: [],
    })
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockExamsRefetch,
      data: { items: [], meta: { total: 0, page: 1, limit: 5, totalPages: 0 } },
    })

    render(<AdminOverviewPage />)

    expect(screen.getByText("Không có tài khoản chờ duyệt")).toBeTruthy()
    expect(screen.getByText("Chưa có cảnh báo bất thường")).toBeTruthy()
    expect(screen.getByText("Chưa có bài nộp nào")).toBeTruthy()
    expect(screen.getByText("Chưa có đề thi hoặc bài luyện tập")).toBeTruthy()
    expect(screen.getByText("Chưa có lớp học nào")).toBeTruthy()
    expect(screen.getByText(/Điểm TB Mock: —/)).toBeTruthy()
  })

  it("supports 1-click approve when ENABLE_PREMIUM_TIERS is false and handles reject dialog", () => {
    mockPremiumEnabled = false
    render(<AdminOverviewPage />)

    const approveBtn = screen.getByRole("button", { name: /^Duyệt$/i })
    expect(screen.queryByRole("button", { name: /^Pro$/i })).toBeNull()

    fireEvent.click(approveBtn)
    expect(mockApproveMutate).toHaveBeenCalledTimes(1)
    const [payload, callbacks] = mockApproveMutate.mock.calls[0] as [
      { id: string; accountTier: string },
      { onSuccess: () => void; onError: (err: unknown) => void }
    ]
    expect(payload).toEqual({ id: "u-pend-1", accountTier: "free" })

    act(() => callbacks.onSuccess())
    expect(mockToastSuccess).toHaveBeenCalledWith("Đã duyệt tài khoản Phạm Lan")

    act(() => callbacks.onError(new ApiError(400, "BAD_REQUEST", "Lỗi duyệt")))
    expect(mockToastError).toHaveBeenCalledWith("Lỗi duyệt")

    // Reject flow
    fireEvent.click(screen.getByRole("button", { name: /Từ chối Phạm Lan/i }))
    expect(screen.getByRole("alertdialog")).toBeTruthy()

    fireEvent.change(screen.getByLabelText(/Lý do từ chối/i), {
      target: { value: "Chưa đăng ký lớp" },
    })
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận từ chối/i }))
    expect(mockRejectMutate).toHaveBeenCalledWith(
      { id: "u-pend-1", reason: "Chưa đăng ký lớp" },
      expect.any(Object)
    )
  })

  it("renders Free and Pro quick-approve buttons when ENABLE_PREMIUM_TIERS is true", () => {
    mockPremiumEnabled = true
    render(<AdminOverviewPage />)

    expect(screen.getByRole("button", { name: /^Free$/i })).toBeTruthy()
    const proBtn = screen.getByRole("button", { name: /^Pro$/i })

    fireEvent.click(proBtn)
    expect(mockApproveMutate).toHaveBeenCalledTimes(1)
    const [payload, callbacks] = mockApproveMutate.mock.calls[0] as [
      { id: string; accountTier: string },
      { onSuccess: () => void }
    ]
    expect(payload).toEqual({ id: "u-pend-1", accountTier: "premium" })

    act(() => callbacks.onSuccess())
    expect(mockToastSuccess).toHaveBeenCalledWith("Đã duyệt Phạm Lan (Premium)")
  })

  it("handles nullable averageScore and submittedAt safely", () => {
    mockUseTeacherDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockDashboardRefetch,
      data: {
        totalClasses: 1,
        totalStudents: 5,
        pendingGradingCount: 0,
        averageScore: null,
        recentSubmissions: [
          {
            attemptId: "att-null",
            studentId: "stu-null",
            studentName: "Học viên Mới",
            examTitle: "Đề kiểm tra",
            submittedAt: null,
            overallBand: null,
            suspicious: false,
            examKind: "mock",
            scoringMode: "band",
          },
        ],
      },
    })

    render(<AdminOverviewPage />)

    expect(screen.getByText(/Điểm TB Mock: —/)).toBeTruthy()
    expect(screen.getByText("Học viên Mới")).toBeTruthy()
  })

  it("shows — học viên instead of 0 học viên when dashboardQuery fails while classesQuery succeeds", () => {
    mockUseTeacherDashboardQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("dashboard down"),
      refetch: mockDashboardRefetch,
    })

    render(<AdminOverviewPage />)

    expect(screen.getByText(/2 lớp học · — học viên/)).toBeTruthy()
    expect(screen.queryByText(/\b0 học viên/)).toBeNull()
  })
})
