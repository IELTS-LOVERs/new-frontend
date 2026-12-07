import * as React from "react"
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import AdminUsersPage from "./page"

const mockUseUsersQuery = vi.fn()
const mockCreateMutate = vi.fn()
const mockResetMutate = vi.fn()
const mockRevokeMutate = vi.fn()
const mockApproveMutate = vi.fn()
const mockUpdateTierMutate = vi.fn()
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()
const mockClipboardWriteText = vi.fn()
const mockSetQueryState = vi.fn()

let mockQueryStateDefaults: Record<string, string | number> = {}
let mockCreatePending = false
let mockResetPending = false
let mockRevokePending = false
let mockAsyncCommitMode = false
let mockPremiumEnabled = false
const pendingAsyncCommits: Array<() => void> = []
const mockExternalSetters: Record<string, (val: string | number) => void> = {}

vi.mock("@/lib/feature-flags", () => ({
  get ENABLE_PREMIUM_TIERS() {
    return mockPremiumEnabled
  },
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (def: string) => ({ defaultValue: def }),
  },
  parseAsInteger: {
    withDefault: (def: number) => ({ defaultValue: def }),
  },
  useQueryState: (
    key: string,
    parser: { defaultValue: string | number }
  ) => {
    const initial =
      key in mockQueryStateDefaults ? mockQueryStateDefaults[key] : parser.defaultValue
    const [val, setVal] = React.useState(initial)
    React.useEffect(() => {
      mockExternalSetters[key] = (next: string | number) => setVal(next)
      return () => {
        delete mockExternalSetters[key]
      }
    }, [key])
    return [
      val,
      (next: string | number | null) => {
        mockSetQueryState(key, next)
        const resolved = next === null ? parser.defaultValue : next
        if (mockAsyncCommitMode) {
          pendingAsyncCommits.push(() => setVal(resolved))
        } else {
          setVal(resolved)
        }
      },
    ]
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

vi.mock("@/components/ui/alert-dialog", () => {
  const AlertDialogContext = React.createContext<{
    onOpenChange?: (open: boolean) => void
  }>({})
  return {
    AlertDialog: ({
      open,
      onOpenChange,
      children,
    }: {
      open: boolean
      onOpenChange?: (open: boolean) => void
      children: React.ReactNode
    }) =>
      open ? (
        <AlertDialogContext.Provider value={{ onOpenChange }}>
          <div role="alertdialog">{children}</div>
        </AlertDialogContext.Provider>
      ) : null,
    AlertDialogContent: ({ children }: { children: React.ReactNode }) => (
      <div>{children}</div>
    ),
    AlertDialogHeader: ({ children }: { children: React.ReactNode }) => (
      <div>{children}</div>
    ),
    AlertDialogTitle: ({ children }: { children: React.ReactNode }) => (
      <h2>{children}</h2>
    ),
    AlertDialogDescription: ({ children }: { children: React.ReactNode }) => (
      <p>{children}</p>
    ),
    AlertDialogFooter: ({ children }: { children: React.ReactNode }) => (
      <div>{children}</div>
    ),
    AlertDialogAction: ({
      children,
      onClick,
      disabled,
    }: {
      children: React.ReactNode
      onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
      disabled?: boolean
    }) => (
      <button type="button" disabled={disabled} onClick={onClick}>
        {children}
      </button>
    ),
    AlertDialogCancel: ({
      children,
      onClick,
      disabled,
    }: {
      children: React.ReactNode
      onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
      disabled?: boolean
    }) => {
      const ctx = React.useContext(AlertDialogContext)
      return (
        <button
          type="button"
          disabled={disabled}
          onClick={(e) => {
            onClick?.(e)
            ctx.onOpenChange?.(false)
          }}
        >
          {children}
        </button>
      )
    },
  }
})

vi.mock("@/components/ui/select", () => ({
  Select: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectGroup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectValue: ({ placeholder }: { placeholder?: string }) => <span>{placeholder}</span>,
  SelectContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectItem: ({ value, children }: { value: string; children: React.ReactNode }) => (
    <div data-value={value}>{children}</div>
  ),
}))

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuGroup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({
    children,
    onClick,
  }: {
    children: React.ReactNode
    onClick?: () => void
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  DropdownMenuSeparator: () => <hr />,
}))

vi.mock("@/components/shared/user-lifecycle-dialogs", () => ({
  DeleteUserAlertDialog: () => null,
  RejectUserDialog: () => null,
  StudentWarningsDialog: () => null,
}))

vi.mock("@/hooks/use-admin", () => ({
  useUsersQuery: (...args: unknown[]) => mockUseUsersQuery(...args),
  useCreateUserMutation: () => ({
    isPending: mockCreatePending,
    mutate: mockCreateMutate,
  }),
  useUpdateUserStatusMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useResetUserPasswordMutation: () => ({
    isPending: mockResetPending,
    mutate: mockResetMutate,
  }),
  useRevokeUserSessionsMutation: () => ({
    isPending: mockRevokePending,
    mutate: mockRevokeMutate,
  }),
  useApproveUserMutation: () => ({ isPending: false, mutate: mockApproveMutate }),
  useUpdateUserTierMutation: () => ({ isPending: false, mutate: mockUpdateTierMutate }),
  useTeacherProfileQuery: () => ({
    isLoading: false,
    isError: false,
    data: {
      mode: "full",
      assignedClassIds: [],
      assignedStudentIds: [],
      assignedClasses: [],
      assignedStudents: [],
      canGradeWriting: true,
      canGradeSpeaking: true,
      canGradePaidRequests: false,
      updatedAt: null,
    },
    refetch: vi.fn(),
  }),
  useUpdateTeacherProfileMutation: () => ({ isPending: false, mutate: vi.fn() }),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: () => ({
    isLoading: false,
    isError: false,
    data: [],
    refetch: vi.fn(),
  }),
}))

beforeEach(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
  if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {}
  }

  mockQueryStateDefaults = {}
  mockCreatePending = false
  mockResetPending = false
  mockRevokePending = false
  mockAsyncCommitMode = false
  mockPremiumEnabled = false
  pendingAsyncCommits.length = 0
  mockUseUsersQuery.mockReset()
  mockCreateMutate.mockReset()
  mockResetMutate.mockReset()
  mockRevokeMutate.mockReset()
  mockApproveMutate.mockReset()
  mockUpdateTierMutate.mockReset()
  mockToastSuccess.mockReset()
  mockToastError.mockReset()
  mockSetQueryState.mockReset()
  mockClipboardWriteText.mockReset().mockResolvedValue(undefined)

  Object.defineProperty(navigator, "clipboard", {
    value: { writeText: mockClipboardWriteText },
    configurable: true,
  })

  mockUseUsersQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    data: {
      items: [
        {
          id: "u-teacher-1",
          email: "gv1@example.com",
          fullName: "Nguyễn Thị Hoa",
          role: "teacher",
          status: "active",
          createdAt: "2026-11-01T00:00:00Z",
        },
      ],
      meta: {
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 2,
        summary: {
          total: 42,
          byRole: { student: 35, teacher: 5, admin: 2 },
          byStatus: { pending: 7, active: 30, inactive: 1, suspended: 3, rejected: 1 },
        },
      },
    },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  vi.useRealTimers()
  cleanup()
})

describe("AdminUsersPage", () => {
  it("uses global meta.summary for all 4 StatCards and renders WorkspaceHeader without redundant pendingQuery", () => {
    render(<AdminUsersPage />)

    for (const call of mockUseUsersQuery.mock.calls) {
      expect(call[0]).not.toEqual({ status: "pending", limit: 1 })
    }

    expect(screen.getByRole("heading", { level: 1, name: "Quản lý người dùng" })).toBeTruthy()
    const adminLink = screen.getByRole("link", { name: "Quản trị" })
    expect(adminLink.getAttribute("href")).toBe("/admin")

    expect(screen.getByTestId("users-table")).toBeTruthy()
    expect(screen.getByTestId("users-mobile-cards")).toBeTruthy()
    expect(screen.getByText("42")).toBeTruthy()
    expect(screen.getByText("Tài khoản đã kích hoạt")).toBeTruthy()
    expect(screen.getByText("30")).toBeTruthy()
    expect(screen.getByText("3")).toBeTruthy()
    expect(screen.getAllByText("7").length).toBeGreaterThanOrEqual(2)
    expect(
      screen.getByText((_, node) => node?.tagName === "P" && /1 người dùng/.test(node.textContent ?? ""))
    ).toBeTruthy()
  })

  it("opens CreateTeacherDialog on ?action=create arrival and clears URL param on close", () => {
    mockQueryStateDefaults = { action: "create" }
    render(<AdminUsersPage />)

    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(screen.getByRole("heading", { name: "Tạo tài khoản giáo viên" })).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /^Hủy$/i }))
    expect(mockSetQueryState).toHaveBeenCalledWith("action", null)
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("switches canonical ToggleGroup filter tabs (Chờ duyệt, Học sinh, Giáo viên, Tạm khóa, Tất cả)", () => {
    render(<AdminUsersPage />)

    fireEvent.click(screen.getByTestId("users-filter-tab-pending"))
    expect(mockSetQueryState).toHaveBeenCalledWith("status", "pending")
    expect(mockUseUsersQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: "pending" })
    )

    fireEvent.click(screen.getByTestId("users-filter-tab-student"))
    expect(mockSetQueryState).toHaveBeenCalledWith("role", "student")
    expect(mockUseUsersQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ role: "student" })
    )

    fireEvent.click(screen.getByTestId("users-filter-tab-suspended"))
    expect(mockSetQueryState).toHaveBeenCalledWith("status", "suspended")
    expect(mockUseUsersQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: "suspended" })
    )
  })

  it("uses Vietnamese Tài khoản Cơ bản / Nâng cao copy for tier toggle and pending quick-approve", () => {
    mockPremiumEnabled = true
    mockUseUsersQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: {
        items: [
          {
            id: "u-stu-1",
            email: "sv1@example.com",
            fullName: "Trần Minh",
            role: "student",
            status: "active",
            accountTier: "free",
            createdAt: "2026-11-01T00:00:00Z",
          },
          {
            id: "u-pend-1",
            email: "sv2@example.com",
            fullName: "Lê Lan",
            role: "student",
            status: "pending",
            createdAt: "2026-11-02T00:00:00Z",
          },
        ],
        meta: { total: 2, page: 1, limit: 20, totalPages: 1 },
      },
    })

    render(<AdminUsersPage />)

    expect(screen.getAllByText("Cơ bản").length).toBeGreaterThanOrEqual(2)
    const upgradeBtns = screen.getAllByRole("button", {
      name: /Nâng cấp Tài khoản Nâng cao/i,
    })
    fireEvent.click(upgradeBtns[0])
    expect(mockUpdateTierMutate).toHaveBeenCalledWith(
      { id: "u-stu-1", accountTier: "premium" },
      expect.any(Object)
    )
    const [, tierCb] = mockUpdateTierMutate.mock.calls[0] as [
      unknown,
      { onSuccess: () => void }
    ]
    act(() => tierCb.onSuccess())
    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Đã chuyển Trần Minh sang Tài khoản Nâng cao"
    )

    const approvePremiumBtns = screen.getAllByRole("button", { name: /^Nâng cao$/i })
    fireEvent.click(approvePremiumBtns[0])
    expect(mockApproveMutate).toHaveBeenCalledWith(
      { id: "u-pend-1", accountTier: "premium" },
      expect.any(Object)
    )
  })

  it("syncs search query to URL after 300ms debounce and respects initial ?search= param", () => {
    mockQueryStateDefaults = { search: "hoa" }
    render(<AdminUsersPage />)

    const searchInput = screen.getByLabelText(/Tìm theo tên hoặc email/i) as HTMLInputElement
    expect(searchInput.value).toBe("hoa")
    expect(mockUseUsersQuery).toHaveBeenCalledWith(
      expect.objectContaining({ search: "hoa" })
    )

    vi.useFakeTimers()
    fireEvent.change(searchInput, { target: { value: "  minh  " } })
    expect(mockSetQueryState).not.toHaveBeenCalledWith("search", "minh")

    act(() => {
      vi.advanceTimersByTime(300)
    })

    expect(mockSetQueryState).toHaveBeenCalledWith("search", "minh")
    expect(mockSetQueryState).toHaveBeenCalledWith("page", null)
    expect(mockUseUsersQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: "minh" })
    )
  })

  it("CreateTeacherDialog pre-fills >= 8-char password, supports regenerate/copy, validates length, and avoids fake email claims", async () => {
    render(<AdminUsersPage />)

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản giáo viên/i }))

    expect(
      screen.getByText(/Tài khoản giáo viên được kích hoạt ngay sau khi tạo/i)
    ).toBeTruthy()
    expect(screen.queryByText(/nhận email kích hoạt/i)).toBeNull()

    const passwordInput = screen.getByLabelText(/Mật khẩu tạm thời/i) as HTMLInputElement
    const initialPassword = passwordInput.value
    expect(initialPassword.length).toBeGreaterThanOrEqual(8)

    fireEvent.click(screen.getByRole("button", { name: /Sao chép/i }))
    expect(mockClipboardWriteText).toHaveBeenCalledWith(initialPassword)
    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith("Đã sao chép mật khẩu tạm thời")
    })

    fireEvent.click(screen.getByRole("button", { name: /Tạo lại/i }))
    expect(passwordInput.value.length).toBeGreaterThanOrEqual(8)

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), {
      target: { value: "Trần Minh" },
    })
    fireEvent.change(screen.getByLabelText(/^Email$/i), {
      target: { value: "minh@ieltslovers.com" },
    })
    fireEvent.change(passwordInput, { target: { value: "short7" } })

    fireEvent.click(screen.getByRole("button", { name: /^Tạo tài khoản$/i }))
    expect(mockCreateMutate).not.toHaveBeenCalled()
    expect(mockToastError).toHaveBeenCalledWith("Mật khẩu tạm thời tối thiểu 8 ký tự")

    fireEvent.change(passwordInput, { target: { value: "TeacherPass123" } })
    fireEvent.click(screen.getByRole("button", { name: /^Tạo tài khoản$/i }))

    expect(mockCreateMutate).toHaveBeenCalledTimes(1)
    const [payload, callbacks] = mockCreateMutate.mock.calls[0] as [
      Record<string, unknown>,
      { onSuccess: () => void }
    ]
    expect(payload).toEqual({
      email: "minh@ieltslovers.com",
      fullName: "Trần Minh",
      phone: undefined,
      role: "teacher",
      password: "TeacherPass123",
    })

    mockToastSuccess.mockClear()
    act(() => {
      callbacks.onSuccess()
    })
    expect(mockToastSuccess).toHaveBeenCalledTimes(1)
    const [toastTitle, toastOpts] = mockToastSuccess.mock.calls[0] as [
      string,
      { description?: string }
    ]
    expect(toastTitle).toContain("Trần Minh")
    expect(toastOpts?.description ?? "").not.toContain("đã được gửi tới")
  })

  it("rejects whitespace-only and leading/trailing whitespace passwords in CreateTeacherDialog", () => {
    render(<AdminUsersPage />)

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản giáo viên/i }))
    fireEvent.change(screen.getByLabelText(/Họ và tên/i), {
      target: { value: "Trần Minh" },
    })
    fireEvent.change(screen.getByLabelText(/^Email$/i), {
      target: { value: "minh@ieltslovers.com" },
    })
    const passwordInput = screen.getByLabelText(/Mật khẩu tạm thời/i) as HTMLInputElement

    fireEvent.change(passwordInput, { target: { value: "        " } })
    fireEvent.click(screen.getByRole("button", { name: /^Tạo tài khoản$/i }))

    expect(mockCreateMutate).not.toHaveBeenCalled()
    expect(mockToastError).toHaveBeenCalledWith("Mật khẩu tạm thời tối thiểu 8 ký tự")

    mockToastError.mockClear()

    fireEvent.change(passwordInput, { target: { value: " Pass1234 " } })
    fireEvent.click(screen.getByRole("button", { name: /^Tạo tài khoản$/i }))

    expect(mockCreateMutate).not.toHaveBeenCalled()
    expect(mockToastError).toHaveBeenCalledWith(
      "Mật khẩu không được chứa khoảng trắng ở đầu hoặc cuối"
    )
  })

  it("ResetPasswordDialog supports edit, regenerate, validation, session warning, submit, and error handling", () => {
    render(<AdminUsersPage />)

    fireEvent.click(screen.getAllByRole("button", { name: /Đặt lại mật khẩu/i })[0])

    const dialog = screen.getByRole("dialog")
    expect(
      within(dialog).getByText(/đăng xuất người dùng khỏi tất cả thiết bị/i)
    ).toBeTruthy()
    expect(within(dialog).getByText(/gv1@example\.com/i)).toBeTruthy()

    const passwordInput = screen.getByLabelText(/Mật khẩu mới/i) as HTMLInputElement
    expect(passwordInput.value.length).toBeGreaterThanOrEqual(8)

    fireEvent.click(screen.getByRole("button", { name: /Tạo lại/i }))
    expect(passwordInput.value.length).toBeGreaterThanOrEqual(8)

    fireEvent.change(passwordInput, { target: { value: "short7" } })
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận đặt lại/i }))
    expect(mockResetMutate).not.toHaveBeenCalled()
    expect(mockToastError).toHaveBeenCalledWith("Mật khẩu mới tối thiểu 8 ký tự")

    mockToastError.mockClear()
    fireEvent.change(passwordInput, { target: { value: "        " } })
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận đặt lại/i }))
    expect(mockResetMutate).not.toHaveBeenCalled()
    expect(mockToastError).toHaveBeenCalledWith("Mật khẩu mới tối thiểu 8 ký tự")

    mockToastError.mockClear()
    fireEvent.change(passwordInput, { target: { value: " Pass1234 " } })
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận đặt lại/i }))
    expect(mockResetMutate).not.toHaveBeenCalled()
    expect(mockToastError).toHaveBeenCalledWith(
      "Mật khẩu không được chứa khoảng trắng ở đầu hoặc cuối"
    )

    fireEvent.change(passwordInput, { target: { value: "NewStrongPass1" } })
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận đặt lại/i }))

    expect(mockResetMutate).toHaveBeenCalledTimes(1)
    const [payload, callbacks] = mockResetMutate.mock.calls[0] as [
      { id: string; newPassword: string },
      { onSuccess: () => void; onError: (err: unknown) => void }
    ]
    expect(payload).toEqual({ id: "u-teacher-1", newPassword: "NewStrongPass1" })

    act(() => callbacks.onError(new ApiError(500, "ERR", "Lỗi đặt lại")))
    expect(mockToastError).toHaveBeenCalledWith("Lỗi đặt lại")
    expect(screen.getByRole("dialog")).toBeTruthy()

    act(() => callbacks.onSuccess())
    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Đã đặt lại mật khẩu cho Nguyễn Thị Hoa",
      expect.objectContaining({
        description: expect.stringContaining("đăng xuất khỏi mọi thiết bị"),
      })
    )
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("RevokeSessionsDialog confirms, handles pending/toast/error, and cancels cleanly", () => {
    render(<AdminUsersPage />)

    fireEvent.click(screen.getAllByRole("button", { name: /Đăng xuất mọi thiết bị/i })[0])
    const initialDialog = screen.getByRole("alertdialog")
    expect(initialDialog).toBeTruthy()
    expect(within(initialDialog).getByText(/gv1@example\.com/)).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /^Hủy$/i }))
    expect(mockRevokeMutate).not.toHaveBeenCalled()
    expect(screen.queryByRole("alertdialog")).toBeNull()

    fireEvent.click(screen.getAllByRole("button", { name: /Đăng xuất mọi thiết bị/i })[0])
    const dialog = screen.getByRole("alertdialog")
    const confirmBtn = Array.from(dialog.querySelectorAll("button")).find((btn) =>
      /Đăng xuất mọi thiết bị/i.test(btn.textContent ?? "")
    )
    expect(confirmBtn).toBeTruthy()
    fireEvent.click(confirmBtn!)

    expect(mockRevokeMutate).toHaveBeenCalledTimes(1)
    const [userId, callbacks] = mockRevokeMutate.mock.calls[0] as [
      string,
      { onSuccess: (msg: string) => void; onError: (err: unknown) => void }
    ]
    expect(userId).toBe("u-teacher-1")

    act(() => callbacks.onError(new ApiError(500, "ERR", "Lỗi thu hồi phiên")))
    expect(mockToastError).toHaveBeenCalledWith("Lỗi thu hồi phiên")
    expect(screen.getByRole("alertdialog")).toBeTruthy()

    act(() => callbacks.onSuccess("Đã đăng xuất người dùng khỏi mọi thiết bị"))
    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Đã đăng xuất người dùng khỏi mọi thiết bị"
    )
    expect(screen.queryByRole("alertdialog")).toBeNull()
  })

  it("RevokeSessionsDialog disables buttons and shows pending label while isPending is true", () => {
    mockRevokePending = true
    render(<AdminUsersPage />)

    fireEvent.click(screen.getAllByRole("button", { name: /Đăng xuất mọi thiết bị/i })[0])
    const cancelBtn = screen.getByRole("button", { name: /^Hủy$/i }) as HTMLButtonElement
    const submittingBtn = screen.getByRole("button", {
      name: /Đang đăng xuất\.\.\./i,
    }) as HTMLButtonElement

    expect(cancelBtn.disabled).toBe(true)
    expect(submittingBtn.disabled).toBe(true)
  })

  it("shows error and never toast.success when navigator.clipboard is undefined", () => {
    Object.defineProperty(navigator, "clipboard", {
      value: undefined,
      configurable: true,
    })

    render(<AdminUsersPage />)

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản giáo viên/i }))
    fireEvent.click(screen.getByRole("button", { name: /Sao chép/i }))

    expect(mockToastError).toHaveBeenCalledWith(
      "Không thể tự động sao chép, vui lòng sao chép thủ công."
    )
    expect(mockToastSuccess).not.toHaveBeenCalledWith("Đã sao chép mật khẩu tạm thời")

    fireEvent.click(screen.getByRole("button", { name: /^Hủy$/i }))
    mockToastError.mockClear()
    mockToastSuccess.mockClear()

    fireEvent.click(screen.getAllByRole("button", { name: /Đặt lại mật khẩu/i })[0])
    fireEvent.click(screen.getByRole("button", { name: /^Sao chép$/i }))

    expect(mockToastError).toHaveBeenCalledWith(
      "Không thể tự động sao chép, vui lòng sao chép thủ công."
    )
    expect(mockToastSuccess).not.toHaveBeenCalledWith("Đã sao chép mật khẩu mới")
  })

  it("shows error and never toast.success when navigator.clipboard.writeText rejects", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
    mockClipboardWriteText.mockRejectedValue(new Error("Clipboard permission denied"))

    try {
      render(<AdminUsersPage />)

      fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản giáo viên/i }))
      fireEvent.click(screen.getByRole("button", { name: /Sao chép/i }))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith(
          "Không thể tự động sao chép, vui lòng sao chép thủ công."
        )
      })
      expect(mockToastSuccess).not.toHaveBeenCalledWith("Đã sao chép mật khẩu tạm thời")

      fireEvent.click(screen.getByRole("button", { name: /^Hủy$/i }))
      mockToastError.mockClear()
      mockToastSuccess.mockClear()

      fireEvent.click(screen.getAllByRole("button", { name: /Đặt lại mật khẩu/i })[0])
      fireEvent.click(screen.getByRole("button", { name: /^Sao chép$/i }))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith(
          "Không thể tự động sao chép, vui lòng sao chép thủ công."
        )
      })
      expect(mockToastSuccess).not.toHaveBeenCalledWith("Đã sao chép mật khẩu mới")
    } finally {
      warnSpy.mockRestore()
    }
  })

  it("blocks duplicate form submit and disables inputs when isPending is true", () => {
    mockCreatePending = true
    mockResetPending = true
    render(<AdminUsersPage />)

    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản giáo viên/i }))
    const createDialog = screen.getByRole("dialog")
    const fullNameInput = within(createDialog).getByLabelText(/Họ và tên/i) as HTMLInputElement
    const emailInput = within(createDialog).getByLabelText(/^Email$/i) as HTMLInputElement
    const createPwInput = within(createDialog).getByLabelText(
      /Mật khẩu tạm thời/i
    ) as HTMLInputElement

    expect(fullNameInput.disabled).toBe(true)
    expect(emailInput.disabled).toBe(true)
    expect(createPwInput.disabled).toBe(true)

    const createForm = createDialog.querySelector("form")
    expect(createForm).toBeTruthy()
    fireEvent.submit(createForm!)
    expect(mockCreateMutate).not.toHaveBeenCalled()

    cleanup()
    render(<AdminUsersPage />)

    fireEvent.click(screen.getAllByRole("button", { name: /Đặt lại mật khẩu/i })[0])
    const resetDialog = screen.getByRole("dialog")
    const resetPwInput = within(resetDialog).getByLabelText(
      /Mật khẩu mới/i
    ) as HTMLInputElement
    expect(resetPwInput.disabled).toBe(true)

    const resetForm = resetDialog.querySelector("form")
    expect(resetForm).toBeTruthy()
    fireEvent.submit(resetForm!)
    expect(mockResetMutate).not.toHaveBeenCalled()
  })

  it("disables ResetPasswordDialog Copy button when password is empty", () => {
    render(<AdminUsersPage />)

    fireEvent.click(screen.getAllByRole("button", { name: /Đặt lại mật khẩu/i })[0])
    const resetPwInput = screen.getByLabelText(/Mật khẩu mới/i) as HTMLInputElement
    const copyBtn = screen.getByRole("button", { name: /^Sao chép$/i }) as HTMLButtonElement
    expect(copyBtn.disabled).toBe(false)

    fireEvent.change(resetPwInput, { target: { value: "" } })
    expect(copyBtn.disabled).toBe(true)
  })

  it("preserves active typing on async setSearch commit, keeps trailing space, and syncs external URL navigation", () => {
    mockAsyncCommitMode = true
    render(<AdminUsersPage />)

    const searchInput = screen.getByLabelText(/Tìm theo tên hoặc email/i) as HTMLInputElement
    vi.useFakeTimers()

    fireEvent.change(searchInput, { target: { value: "a" } })
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(mockSetQueryState).toHaveBeenCalledWith("search", "a")

    fireEvent.change(searchInput, { target: { value: "ab" } })
    expect(searchInput.value).toBe("ab")

    act(() => {
      pendingAsyncCommits.splice(0, pendingAsyncCommits.length).forEach((fn) => fn())
    })
    expect(searchInput.value).toBe("ab")

    act(() => {
      vi.advanceTimersByTime(300)
      pendingAsyncCommits.splice(0, pendingAsyncCommits.length).forEach((fn) => fn())
    })

    fireEvent.change(searchInput, { target: { value: "minh " } })
    act(() => {
      vi.advanceTimersByTime(300)
      pendingAsyncCommits.splice(0, pendingAsyncCommits.length).forEach((fn) => fn())
    })
    expect(mockSetQueryState).toHaveBeenCalledWith("search", "minh")
    expect(searchInput.value).toBe("minh ")

    act(() => {
      mockExternalSetters.search("ielts")
    })
    expect(searchInput.value).toBe("ielts")
  })

  it("clamps ?page=-2 to 1 and closes CreateTeacherDialog when external navigation removes ?action=create", () => {
    mockQueryStateDefaults = { page: -2, action: "create" }
    render(<AdminUsersPage />)

    expect(mockUseUsersQuery).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 })
    )
    expect(screen.getByRole("dialog")).toBeTruthy()

    act(() => {
      mockExternalSetters.action("")
    })
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("shows Phân quyền giáo viên menu action only for teachers and opens TeacherPermissionDialog", () => {
    mockUseUsersQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      data: {
        items: [
          {
            id: "u-teacher-1",
            email: "gv1@example.com",
            fullName: "Nguyễn Thị Hoa",
            role: "teacher",
            status: "active",
            teacherProfile: {
              mode: "grader",
              assignedClassIds: [],
              assignedStudentIds: [],
              canGradeWriting: true,
              canGradeSpeaking: true,
            },
            createdAt: "2026-11-01T00:00:00Z",
          },
          {
            id: "u-stu-1",
            email: "sv1@example.com",
            fullName: "Trần Minh",
            role: "student",
            status: "active",
            createdAt: "2026-11-01T00:00:00Z",
          },
        ],
        meta: { total: 2, page: 1, limit: 20, totalPages: 1 },
      },
    })

    render(<AdminUsersPage />)

    // Desktop table + mobile cards each render one button per teacher row (2 total), 0 for student
    const permButtons = screen.getAllByRole("button", { name: /Phân quyền giáo viên/i })
    expect(permButtons).toHaveLength(2)

    fireEvent.click(permButtons[0])
    const dialog = screen.getByRole("dialog")
    expect(within(dialog).getByRole("heading", { name: /Phân quyền giáo viên/i })).toBeTruthy()
    expect(within(dialog).getByText(/Nguyễn Thị Hoa/)).toBeTruthy()
  })
})
