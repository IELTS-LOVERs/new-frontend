import * as React from "react"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import AdminUsersPage from "./page"

const mockUseUsersQuery = vi.fn()
const mockCreateMutate = vi.fn()
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()
const mockClipboardWriteText = vi.fn()

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (def: string) => ({ defaultValue: def }),
  },
  parseAsInteger: {
    withDefault: (def: number) => ({ defaultValue: def }),
  },
  useQueryState: (
    _key: string,
    parser: { defaultValue: string | number }
  ) => {
    const [val, setVal] = React.useState(parser.defaultValue)
    return [
      val,
      (next: string | number | null) =>
        setVal(next === null ? parser.defaultValue : next),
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
    isPending: false,
    mutate: mockCreateMutate,
  }),
  useUpdateUserStatusMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useResetUserPasswordMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useRevokeUserSessionsMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useApproveUserMutation: () => ({ isPending: false, mutate: vi.fn() }),
  useUpdateUserTierMutation: () => ({ isPending: false, mutate: vi.fn() }),
}))

beforeEach(() => {
  mockUseUsersQuery.mockReset()
  mockCreateMutate.mockReset()
  mockToastSuccess.mockReset()
  mockToastError.mockReset()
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
  cleanup()
})

describe("AdminUsersPage", () => {
  it("uses global meta.summary for all 4 StatCards and pending badge without a separate pendingQuery", () => {
    render(<AdminUsersPage />)

    // Single query per render (no redundant pendingQuery with status: "pending", limit: 1)
    for (const call of mockUseUsersQuery.mock.calls) {
      expect(call[0]).not.toEqual({ status: "pending", limit: 1 })
    }

    // StatCard global summary values (even though filtered items only has 1 teacher & meta.total = 1)
    expect(screen.getByText("42")).toBeTruthy()
    expect(screen.getByText("5")).toBeTruthy()
    expect(screen.getByText("3")).toBeTruthy()
    // 7 appears in both the StatCard and the "Chờ duyệt" filter pill badge
    expect(screen.getAllByText("7").length).toBeGreaterThanOrEqual(2)
    // Pagination footer still shows filtered meta.total
    expect(screen.getByText(/1 người dùng/)).toBeTruthy()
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
    fireEvent.change(screen.getByLabelText(/Email/i), {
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
    fireEvent.change(screen.getByLabelText(/Email/i), {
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
      "Không thể tự động sao chép, vui lòng copy thủ công."
    )
    expect(mockToastSuccess).not.toHaveBeenCalledWith("Đã sao chép mật khẩu tạm thời")

    // Close CreateTeacherDialog and open ResetPasswordDialog
    fireEvent.click(screen.getByRole("button", { name: /^Hủy$/i }))
    mockToastError.mockClear()
    mockToastSuccess.mockClear()

    fireEvent.click(screen.getByRole("button", { name: /Đặt lại mật khẩu/i }))
    fireEvent.click(screen.getByRole("button", { name: /^Copy$/i }))

    expect(mockToastError).toHaveBeenCalledWith(
      "Không thể tự động sao chép, vui lòng copy thủ công."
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
          "Không thể tự động sao chép, vui lòng copy thủ công."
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
      fireEvent.click(screen.getByRole("button", { name: /^Copy$/i }))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith(
          "Không thể tự động sao chép, vui lòng copy thủ công."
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
})
