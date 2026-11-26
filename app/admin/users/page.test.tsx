import * as React from "react"
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import AdminUsersPage from "./page"

const mockUseUsersQuery = vi.fn()
const mockCreateMutate = vi.fn()
const mockResetMutate = vi.fn()
const mockRevokeMutate = vi.fn()
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()
const mockClipboardWriteText = vi.fn()
const mockSetQueryState = vi.fn()

let mockQueryStateDefaults: Record<string, string | number> = {}
let mockCreatePending = false
let mockResetPending = false
let mockRevokePending = false
let mockAsyncCommitMode = false
const pendingAsyncCommits: Array<() => void> = []
const mockExternalSetters: Record<string, (val: string | number) => void> = {}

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
  useApproveUserMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useUpdateUserTierMutation: () => ({ isPending: false, mutate: vi.fn() }),
}))

beforeEach(() => {
  mockQueryStateDefaults = {}
  mockCreatePending = false
  mockResetPending = false
  mockRevokePending = false
  mockAsyncCommitMode = false
  pendingAsyncCommits.length = 0
  mockUseUsersQuery.mockReset()
  mockCreateMutate.mockReset()
  mockResetMutate.mockReset()
  mockRevokeMutate.mockReset()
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
  it("uses global meta.summary for all 4 StatCards and pending badge without a separate pendingQuery", () => {
    render(<AdminUsersPage />)

    // Single query per render (no redundant pendingQuery with status: "pending", limit: 1)
    for (const call of mockUseUsersQuery.mock.calls) {
      expect(call[0]).not.toEqual({ status: "pending", limit: 1 })
    }

    // Breadcrumb links back to /admin
    const adminLink = screen.getByRole("link", { name: "Quản trị" })
    expect(adminLink.getAttribute("href")).toBe("/admin")

    // StatCard global summary values (even though filtered items only has 1 teacher & meta.total = 1)
    expect(screen.getByText("42")).toBeTruthy()
    expect(screen.getByText("5")).toBeTruthy()
    expect(screen.getByText("3")).toBeTruthy()
    // 7 appears in both the StatCard and the "Chờ duyệt" filter pill badge
    expect(screen.getAllByText("7").length).toBeGreaterThanOrEqual(2)
    // Pagination footer still shows filtered meta.total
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

  it("renders inactive status filter pill and filters by status=inactive", () => {
    render(<AdminUsersPage />)

    const inactiveBtn = screen.getByRole("button", { name: "Ngừng hoạt động" })
    fireEvent.click(inactiveBtn)

    expect(mockSetQueryState).toHaveBeenCalledWith("status", "inactive")
    expect(mockSetQueryState).toHaveBeenCalledWith("page", null)
    expect(mockUseUsersQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: "inactive" })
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
    for (const call of mockUseUsersQuery.mock.calls) {
      expect(call[0]).not.toEqual({ status: "pending", limit: 1 })
    }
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

    // Copy initial password
    fireEvent.click(screen.getByRole("button", { name: /Sao chép/i }))
    expect(mockClipboardWriteText).toHaveBeenCalledWith(initialPassword)
    await waitFor(() => {
      expect(mockToastSuccess).toHaveBeenCalledWith("Đã sao chép mật khẩu tạm thời")
    })

    // Regenerate password
    fireEvent.click(screen.getByRole("button", { name: /Tạo lại/i }))
    expect(passwordInput.value.length).toBeGreaterThanOrEqual(8)

    // Fill name & email, set short password (< 8 chars) -> blocked without mutation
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

    // Set valid custom password and submit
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

    // Trigger onSuccess and verify honest non-email toast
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

    // 8 spaces (whitespace-only)
    fireEvent.change(passwordInput, { target: { value: "        " } })
    fireEvent.click(screen.getByRole("button", { name: /^Tạo tài khoản$/i }))

    expect(mockCreateMutate).not.toHaveBeenCalled()
    expect(mockToastError).toHaveBeenCalledWith("Mật khẩu tạm thời tối thiểu 8 ký tự")

    mockToastError.mockClear()

    // Leading/trailing whitespace around >= 8-char password
    fireEvent.change(passwordInput, { target: { value: " Pass1234 " } })
    fireEvent.click(screen.getByRole("button", { name: /^Tạo tài khoản$/i }))

    expect(mockCreateMutate).not.toHaveBeenCalled()
    expect(mockToastError).toHaveBeenCalledWith(
      "Mật khẩu không được chứa khoảng trắng ở đầu hoặc cuối"
    )
  })

  it("ResetPasswordDialog supports edit, regenerate, validation, session warning, submit, and error handling", () => {
    render(<AdminUsersPage />)

    fireEvent.click(screen.getByRole("button", { name: /Đặt lại mật khẩu/i }))

    const dialog = screen.getByRole("dialog")
    expect(
      within(dialog).getByText(/đăng xuất người dùng khỏi tất cả thiết bị/i)
    ).toBeTruthy()
    expect(within(dialog).getByText(/gv1@example\.com/i)).toBeTruthy()

    const passwordInput = screen.getByLabelText(/Mật khẩu mới/i) as HTMLInputElement
    expect(passwordInput.value.length).toBeGreaterThanOrEqual(8)

    fireEvent.click(screen.getByRole("button", { name: /Tạo lại/i }))
    expect(passwordInput.value.length).toBeGreaterThanOrEqual(8)

    // Invalid short password -> blocked
    fireEvent.change(passwordInput, { target: { value: "short7" } })
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận đặt lại/i }))
    expect(mockResetMutate).not.toHaveBeenCalled()
    expect(mockToastError).toHaveBeenCalledWith("Mật khẩu mới tối thiểu 8 ký tự")

    // Invalid whitespace-only -> blocked
    mockToastError.mockClear()
    fireEvent.change(passwordInput, { target: { value: "        " } })
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận đặt lại/i }))
    expect(mockResetMutate).not.toHaveBeenCalled()
    expect(mockToastError).toHaveBeenCalledWith("Mật khẩu mới tối thiểu 8 ký tự")

    // Invalid leading/trailing spaces -> blocked
    mockToastError.mockClear()
    fireEvent.change(passwordInput, { target: { value: " Pass1234 " } })
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận đặt lại/i }))
    expect(mockResetMutate).not.toHaveBeenCalled()
    expect(mockToastError).toHaveBeenCalledWith(
      "Mật khẩu không được chứa khoảng trắng ở đầu hoặc cuối"
    )

    // Valid custom password -> submits
    fireEvent.change(passwordInput, { target: { value: "NewStrongPass1" } })
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận đặt lại/i }))

    expect(mockResetMutate).toHaveBeenCalledTimes(1)
    const [payload, callbacks] = mockResetMutate.mock.calls[0] as [
      { id: string; newPassword: string },
      { onSuccess: () => void; onError: (err: unknown) => void }
    ]
    expect(payload).toEqual({ id: "u-teacher-1", newPassword: "NewStrongPass1" })

    // Error keeps dialog open
    act(() => callbacks.onError(new ApiError(500, "ERR", "Lỗi đặt lại")))
    expect(mockToastError).toHaveBeenCalledWith("Lỗi đặt lại")
    expect(screen.getByRole("dialog")).toBeTruthy()

    // Success shows toast with session-revocation description and closes dialog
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

    fireEvent.click(screen.getByRole("button", { name: /Đăng xuất mọi thiết bị/i }))
    const initialDialog = screen.getByRole("alertdialog")
    expect(initialDialog).toBeTruthy()
    expect(within(initialDialog).getByText(/gv1@example\.com/)).toBeTruthy()

    // Cancel closes without calling mutation
    fireEvent.click(screen.getByRole("button", { name: /^Hủy$/i }))
    expect(mockRevokeMutate).not.toHaveBeenCalled()
    expect(screen.queryByRole("alertdialog")).toBeNull()

    // Reopen and confirm
    fireEvent.click(screen.getByRole("button", { name: /Đăng xuất mọi thiết bị/i }))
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

    fireEvent.click(screen.getByRole("button", { name: /Đăng xuất mọi thiết bị/i }))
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

    // CreateTeacherDialog copy button
    fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản giáo viên/i }))
    fireEvent.click(screen.getByRole("button", { name: /Sao chép/i }))

    expect(mockToastError).toHaveBeenCalledWith(
      "Không thể tự động sao chép, vui lòng sao chép thủ công."
    )
    expect(mockToastSuccess).not.toHaveBeenCalledWith("Đã sao chép mật khẩu tạm thời")

    // Close CreateTeacherDialog and open ResetPasswordDialog
    fireEvent.click(screen.getByRole("button", { name: /^Hủy$/i }))
    mockToastError.mockClear()
    mockToastSuccess.mockClear()

    fireEvent.click(screen.getByRole("button", { name: /Đặt lại mật khẩu/i }))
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

      // CreateTeacherDialog copy button
      fireEvent.click(screen.getByRole("button", { name: /Tạo tài khoản giáo viên/i }))
      fireEvent.click(screen.getByRole("button", { name: /Sao chép/i }))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith(
          "Không thể tự động sao chép, vui lòng sao chép thủ công."
        )
      })
      expect(mockToastSuccess).not.toHaveBeenCalledWith("Đã sao chép mật khẩu tạm thời")
      expect(warnSpy).toHaveBeenCalledWith(
        "Clipboard write failed:",
        expect.any(Error)
      )

      // Close CreateTeacherDialog and open ResetPasswordDialog
      fireEvent.click(screen.getByRole("button", { name: /^Hủy$/i }))
      mockToastError.mockClear()
      mockToastSuccess.mockClear()
      warnSpy.mockClear()

      fireEvent.click(screen.getByRole("button", { name: /Đặt lại mật khẩu/i }))
      fireEvent.click(screen.getByRole("button", { name: /^Sao chép$/i }))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith(
          "Không thể tự động sao chép, vui lòng sao chép thủ công."
        )
      })
      expect(mockToastSuccess).not.toHaveBeenCalledWith("Đã sao chép mật khẩu mới")
      expect(warnSpy).toHaveBeenCalledWith(
        "Clipboard write failed:",
        expect.any(Error)
      )
    } finally {
      warnSpy.mockRestore()
    }
  })

  it("blocks duplicate form submit and disables inputs when isPending is true in CreateTeacherDialog and ResetPasswordDialog", () => {
    mockCreatePending = true
    mockResetPending = true
    render(<AdminUsersPage />)

    // CreateTeacherDialog while pending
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

    // ResetPasswordDialog while pending
    mockResetPending = false
    cleanup()
    mockResetPending = true
    render(<AdminUsersPage />)

    fireEvent.click(screen.getByRole("button", { name: /Đặt lại mật khẩu/i }))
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

    fireEvent.click(screen.getByRole("button", { name: /Đặt lại mật khẩu/i }))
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

    // User types "a" -> debounce fires setSearch("a") asynchronously -> user continues typing "ab"
    fireEvent.change(searchInput, { target: { value: "a" } })
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(mockSetQueryState).toHaveBeenCalledWith("search", "a")

    fireEvent.change(searchInput, { target: { value: "ab" } })
    expect(searchInput.value).toBe("ab")

    // Async commit for "a" lands -> must NOT clobber "ab"
    act(() => {
      pendingAsyncCommits.splice(0, pendingAsyncCommits.length).forEach((fn) => fn())
    })
    expect(searchInput.value).toBe("ab")

    // Let "ab" commit, then type "minh " with trailing space and let it commit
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

    // Genuine external URL navigation (e.g. browser Back/Forward) updates searchInput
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
})
