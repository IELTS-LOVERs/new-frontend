import * as React from "react"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/client"

const mockUseUsersQuery = vi.fn()
const mockUseAntiCheatTriageQuery = vi.fn()
const mockUseApproveUserMutation = vi.fn()
const mockUseRejectUserMutation = vi.fn()
const mockUseAdminDashboardQuery = vi.fn()
const mockUseApiHealthQuery = vi.fn()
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
  useAdminDashboardQuery: (...args: unknown[]) => mockUseAdminDashboardQuery(...args),
  useApiHealthQuery: (...args: unknown[]) => mockUseApiHealthQuery(...args),
  useUsersQuery: (...args: unknown[]) => mockUseUsersQuery(...args),
  useAntiCheatTriageQuery: (...args: unknown[]) =>
    mockUseAntiCheatTriageQuery(...args),
  useApproveUserMutation: () => mockUseApproveUserMutation(),
}))

vi.mock("@/hooks/use-students", () => ({
  useRejectUserMutation: () => mockUseRejectUserMutation(),
  useDeleteStudentWarningMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useDeleteUserMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useIssueStudentWarningMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useStudentWarningsQuery: () => ({ isLoading: false, data: [] }),
}))

import AdminOverviewPage from "./page"

const mockApproveMutate = vi.fn()
const mockRejectMutate = vi.fn()
const mockUsersRefetch = vi.fn()
const mockDashboardRefetch = vi.fn()
const mockSuspiciousRefetch = vi.fn()
const mockHealthRefetch = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  mockPremiumEnabled = false
  mockUseApproveUserMutation.mockReturnValue({ isPending: false, mutate: mockApproveMutate })
  mockUseRejectUserMutation.mockReturnValue({ isPending: false, mutate: mockRejectMutate })
  mockUseUsersQuery.mockReturnValue({
    refetch: mockUsersRefetch,
    data: { items: [{
      id: "u-pend-1", email: "lan.pham@example.com", fullName: "Phạm Lan", role: "student", status: "pending",
      pendingClassCode: "IELTS-7A", createdAt: "2026-01-01T08:00:00Z",
    }], meta: { total: 12 } },
  })
  mockUseAdminDashboardQuery.mockReturnValue({
    refetch: mockDashboardRefetch,
    data: {
      pendingUsersCount: 12,
      operationsHealth: {
        learningHealth: {
          studentDau: 8, studentWau: 24, teacherWau: 5, wauDeltaPct: 20, stickinessPct: 33,
          weeklyVelocity: [{ weekKey: "2026-11-23", label: "23/11", mockCount: 6, practiceCount: 10, activeStudents: 8 }],
        },
        bottlenecks: {
          pendingUsersOver24h: 4,
          writingSlaBacklog: { totalPending: 5, over48h: 2,
            byTeacher: [{ teacherId: "T1", teacherName: "Cô Anh", under24h: 1, between24And48h: 2, over48h: 2, total: 5, oldestWaitingHours: 62 }],
          },
          staleClasses: [], inactiveTeachers: [],
        },
        storageStats: {
          mediaCount: 3, totalStorageBytes: 3072, audioBytes: 2048, imageBytes: 1024, orphanedPendingCount: 0, orphanedPendingBytes: 0,
        },
      },
    },
  })
  mockUseAntiCheatTriageQuery.mockReturnValue({
    refetch: mockSuspiciousRefetch, data: { items: [], meta: { total: 2 } },
  })
  mockUseApiHealthQuery.mockReturnValue({
    refetch: mockHealthRefetch, data: { status: "ok", services: {
      api: { status: "ok" }, database: { status: "ok", latencyMs: 4 }, storage: { status: "down" },
    } },
  })
})

afterEach(cleanup)

describe("AdminOverviewPage", () => {
  it("uses the operations payload, oldest pending accounts and pending high-risk triage", () => {
    render(<AdminOverviewPage />)
    expect(mockUseAdminDashboardQuery).toHaveBeenCalledOnce()
    expect(mockUseUsersQuery).toHaveBeenCalledWith({ status: "pending", limit: 6, sort: "created_asc" })
    expect(mockUseAntiCheatTriageQuery).toHaveBeenCalledWith({ riskTier: "high", reviewStatus: "pending", limit: 5 })
    expect(screen.getByRole("heading", { name: "Tổng quan hệ thống" })).toBeTruthy()
    expect(screen.getByTestId("admin-kpi-grid").textContent).toContain("Gắn kết 33%")
    expect(screen.getByText("Cô Anh")).toBeTruthy()
    expect(screen.getByText("4 ms")).toBeTruthy()
    expect(screen.getByText("Gián đoạn")).toBeTruthy()
    expect(screen.getByText(/Quá hạn · Chờ/)).toBeTruthy()
    expect(screen.getAllByRole("link").every((link) => !(link.getAttribute("href") ?? "").startsWith("/teacher/"))).toBe(true)
    expect(screen.queryByText(/Điểm TB Mock|Bài nộp gần đây/)).toBeNull()
  })

  it("shows loading separately from an empty priority queue", () => {
    mockUseUsersQuery.mockReturnValue({ isLoading: true, refetch: mockUsersRefetch })
    render(<AdminOverviewPage />)
    expect(screen.queryByText("Không có tài khoản chờ duyệt")).toBeNull()
    expect(screen.getByTestId("admin-api-health")).toBeTruthy()
  })

  it("shows the queue error and retries while operational data remains available", () => {
    mockUseUsersQuery.mockReturnValue({ isError: true, error: new ApiError(500, "SERVER_ERROR", "Không lấy được hàng đợi"), refetch: mockUsersRefetch })
    render(<AdminOverviewPage />)
    expect(screen.getByText("Không lấy được hàng đợi")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }))
    expect(mockUsersRefetch).toHaveBeenCalledOnce()
    expect(screen.getByText("Cô Anh")).toBeTruthy()
  })

  it("shows the empty approval queue when the request succeeds without items", () => {
    mockUseUsersQuery.mockReturnValue({ data: { items: [] }, refetch: mockUsersRefetch })
    render(<AdminOverviewPage />)
    expect(screen.getByText("Không có tài khoản chờ duyệt")).toBeTruthy()
  })

  it("supports 1-click approve when ENABLE_PREMIUM_TIERS is false and handles reject dialog", () => {
    mockPremiumEnabled = false
    render(<AdminOverviewPage />)

    const approveBtn = screen.getByRole("button", { name: /^Duyệt tài khoản$/i })
    expect(screen.queryByRole("button", { name: /^Nâng cao$/i })).toBeNull()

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

  it("renders Cơ bản and Nâng cao quick-approve buttons when ENABLE_PREMIUM_TIERS is true", () => {
    mockPremiumEnabled = true
    render(<AdminOverviewPage />)

    expect(screen.getByRole("button", { name: /^Cơ bản$/i })).toBeTruthy()
    const premiumBtn = screen.getByRole("button", { name: /^Nâng cao$/i })

    fireEvent.click(premiumBtn)
    expect(mockApproveMutate).toHaveBeenCalledTimes(1)
    const [payload, callbacks] = mockApproveMutate.mock.calls[0] as [
      { id: string; accountTier: string },
      { onSuccess: () => void }
    ]
    expect(payload).toEqual({ id: "u-pend-1", accountTier: "premium" })

    act(() => callbacks.onSuccess())
    expect(mockToastSuccess).toHaveBeenCalledWith("Đã duyệt Phạm Lan (Tài khoản Nâng cao)")
  })
})

