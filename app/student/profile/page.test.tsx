import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import StudentProfilePage from "./page"

import { ApiError } from "@/lib/api/client"
import { toast } from "sonner"

const mockMutateAsync = vi.fn()
const mockUpdateMeMutateAsync = vi.fn()
const mockChangePasswordMutateAsync = vi.fn()
const mockUseClassesQuery = vi.fn()
const mockSetUser = vi.fn()
let mockMeAvatarMediaId: string | null = null
let mockUpdateMeIsPending = false

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: () => ({
    user: {
      id: "stu-1",
      fullName: "Minh Anh",
      email: "minhanh@example.com",
      role: "student",
      targetBand: 7.0,
    },
    setUser: mockSetUser,
  }),
}))

vi.mock("@/hooks/use-auth", () => ({
  useMeQuery: () => ({
    isLoading: false,
    isError: false,
    data: {
      id: "stu-1",
      fullName: "Minh Anh",
      email: "minhanh@example.com",
      role: "student",
      targetBand: 7.0,
      avatarMediaId: mockMeAvatarMediaId,
    },
    refetch: vi.fn(),
  }),
  useUpdateMeMutation: () => ({
    isPending: mockUpdateMeIsPending,
    mutateAsync: mockUpdateMeMutateAsync,
  }),
  useChangePasswordMutation: () => ({
    isPending: false,
    mutateAsync: mockChangePasswordMutateAsync,
  }),
}))

vi.mock("@/components/ui/alert-dialog", () => {
  const AlertCtx = React.createContext<{
    open: boolean
    onOpenChange?: (open: boolean) => void
  }>({ open: false })

  return {
    AlertDialog: ({
      open,
      onOpenChange,
      children,
    }: {
      open: boolean
      onOpenChange?: (open: boolean) => void
      children: React.ReactNode
    }) => (
      <AlertCtx.Provider value={{ open, onOpenChange }}>
        {children}
      </AlertCtx.Provider>
    ),
    AlertDialogContent: ({ children }: { children: React.ReactNode }) => {
      const ctx = React.useContext(AlertCtx)
      return ctx.open ? (
        <div role="alertdialog">
          <button
            type="button"
            data-testid="alertdialog-escape"
            onClick={() => ctx.onOpenChange?.(false)}
          >
            Escape
          </button>
          {children}
        </div>
      ) : null
    },
    AlertDialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    AlertDialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    AlertDialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    AlertDialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
    AlertDialogCancel: ({
      children,
      disabled,
    }: {
      children: React.ReactNode
      disabled?: boolean
    }) => {
      const ctx = React.useContext(AlertCtx)
      return (
        <button
          type="button"
          disabled={disabled}
          onClick={() => ctx.onOpenChange?.(false)}
        >
          {children}
        </button>
      )
    },
    AlertDialogAction: ({
      children,
      disabled,
      onClick,
    }: {
      children: React.ReactNode
      disabled?: boolean
      onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
    }) => (
      <button type="button" disabled={disabled} onClick={onClick}>
        {children}
      </button>
    ),
  }
})

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: (...args: unknown[]) => mockUseClassesQuery(...args),
  useJoinClassMutation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
}))

vi.mock("@/components/ui/dialog", () => {
  const DialogContext = React.createContext<{
    open: boolean
    onOpenChange?: (open: boolean) => void
  }>({ open: false })

  return {
    Dialog: ({
      open,
      onOpenChange,
      children,
    }: {
      open: boolean
      onOpenChange?: (open: boolean) => void
      children: React.ReactNode
    }) => (
      <DialogContext.Provider value={{ open, onOpenChange }}>
        {children}
      </DialogContext.Provider>
    ),
    DialogTrigger: ({
      children,
    }: {
      asChild?: boolean
      children: React.ReactElement<{ onClick?: () => void }>
    }) => {
      const ctx = React.useContext(DialogContext)
      return React.cloneElement(children, {
        onClick: () => ctx.onOpenChange?.(true),
      })
    },
    DialogContent: ({ children }: { children: React.ReactNode }) => {
      const ctx = React.useContext(DialogContext)
      return ctx.open ? <div role="dialog">{children}</div> : null
    },
    DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  }
})

describe("StudentProfilePage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockMeAvatarMediaId = null
    mockUpdateMeIsPending = false
    mockUseClassesQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("opens shared JoinClassDialog with custom title/description and submits class code", async () => {
    mockMutateAsync.mockResolvedValueOnce({
      classId: "cls-1",
      name: "Intermediate",
      message: "ok",
    })

    render(<StudentProfilePage />)

    expect(screen.queryByRole("dialog")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: /Tham gia/i }))

    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(screen.getByText("Tham gia lớp học")).toBeTruthy()
    expect(
      screen.getByText("Nhập mã lớp 6 ký tự do giáo viên cung cấp.")
    ).toBeTruthy()

    const input = screen.getByPlaceholderText("VD: INTER2")
    fireEvent.change(input, { target: { value: "INTER2" } })
    fireEvent.submit(input.closest("form")!)

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith("INTER2")
    })
  })

  it("renders id='password' anchor on Change Password card", () => {
    const { container } = render(<StudentProfilePage />)

    const passwordCard = container.querySelector("#password")
    expect(passwordCard).toBeTruthy()
    expect(passwordCard?.textContent).toContain("Đổi mật khẩu")
  })

  it("renders 'Lớp của tôi' as clickable links, empty state, and error retry", () => {
    const refetch = vi.fn()
    mockUseClassesQuery.mockReturnValueOnce({
      isLoading: false,
      isError: false,
      data: [
        {
          id: "cls-1",
          name: "IELTS 7.0",
          code: "IELTS7",
          studentsCount: 18,
        },
      ],
      refetch,
    })

    const { unmount } = render(<StudentProfilePage />)
    const classLink = screen.getByRole("link", { name: /IELTS 7\.0/i })
    expect(classLink.getAttribute("href")).toBe("/student/classes/cls-1")
    expect(screen.getByText("18 học sinh")).toBeTruthy()
    expect(screen.getByText("IELTS7")).toBeTruthy()
    unmount()

    mockUseClassesQuery.mockReturnValueOnce({
      isLoading: false,
      isError: false,
      data: [],
      refetch,
    })
    const emptyRender = render(<StudentProfilePage />)
    expect(screen.getByText("Bạn chưa tham gia lớp học nào.")).toBeTruthy()
    emptyRender.unmount()

    mockUseClassesQuery.mockReturnValueOnce({
      isLoading: false,
      isError: true,
      error: new ApiError(500, "INTERNAL", "Lỗi tải lớp"),
      data: undefined,
      refetch,
    })
    render(<StudentProfilePage />)
    expect(screen.getByText("Lỗi tải lớp")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it("submits profile form with fullName, phone, and targetBand", async () => {
    mockUpdateMeMutateAsync.mockResolvedValueOnce({})
    render(<StudentProfilePage />)

    fireEvent.change(screen.getByLabelText("Họ và tên"), {
      target: { value: "Nguyễn Minh Anh" },
    })
    fireEvent.change(screen.getByLabelText("Số điện thoại"), {
      target: { value: "0912345678" },
    })
    fireEvent.click(screen.getByRole("button", { name: /Lưu thay đổi/i }))

    await waitFor(() => {
      expect(mockUpdateMeMutateAsync).toHaveBeenCalledWith({
        fullName: "Nguyễn Minh Anh",
        phone: "0912345678",
        targetBand: 7,
      })
    })
  })

  it("validates minimum 8-char password and displays inline OLD_PASSWORD_INCORRECT error", async () => {
    render(<StudentProfilePage />)

    fireEvent.change(screen.getByLabelText("Mật khẩu hiện tại"), {
      target: { value: "old-pass" },
    })
    fireEvent.change(screen.getByLabelText("Mật khẩu mới"), {
      target: { value: "short" },
    })
    fireEvent.click(screen.getByRole("button", { name: /Đổi mật khẩu/i }))

    expect(toast.error).toHaveBeenCalledWith("Mật khẩu mới cần tối thiểu 8 ký tự")
    expect(mockChangePasswordMutateAsync).not.toHaveBeenCalled()

    mockChangePasswordMutateAsync.mockRejectedValueOnce(
      new ApiError(400, "OLD_PASSWORD_INCORRECT", "Mật khẩu cũ không đúng.")
    )
    fireEvent.change(screen.getByLabelText("Mật khẩu mới"), {
      target: { value: "newpassword123" },
    })
    fireEvent.click(screen.getByRole("button", { name: /Đổi mật khẩu/i }))

    await waitFor(() => {
      expect(screen.getByText("Mật khẩu cũ không đúng.")).toBeTruthy()
    })
  })

  it("opens AlertDialog before removing avatar and blocks close/cancel while pending", async () => {
    mockMeAvatarMediaId = "media-avatar-1"
    mockUpdateMeMutateAsync.mockResolvedValueOnce({})

    const { rerender } = render(<StudentProfilePage />)

    fireEvent.click(screen.getByRole("button", { name: /Xoá ảnh/i }))
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(mockUpdateMeMutateAsync).not.toHaveBeenCalled()

    // Cancel closes dialog when not pending
    fireEvent.click(screen.getByRole("button", { name: "Hủy" }))
    expect(screen.queryByRole("alertdialog")).toBeNull()

    // Re-open and simulate pending guard
    fireEvent.click(screen.getByRole("button", { name: /Xoá ảnh/i }))
    mockUpdateMeIsPending = true
    rerender(<StudentProfilePage />)

    const cancelBtn = screen.getByRole("button", { name: "Hủy" }) as HTMLButtonElement
    expect(cancelBtn.disabled).toBe(true)
    fireEvent.click(screen.getByTestId("alertdialog-escape"))
    expect(screen.getByRole("alertdialog")).toBeTruthy()

    // Confirm removal when settled
    mockUpdateMeIsPending = false
    rerender(<StudentProfilePage />)
    const dialogButtons = screen.getAllByRole("button", { name: /Xoá ảnh/i })
    fireEvent.click(dialogButtons[dialogButtons.length - 1])

    await waitFor(() => {
      expect(mockUpdateMeMutateAsync).toHaveBeenCalledWith({ avatarMediaId: null })
    })
  })
})
