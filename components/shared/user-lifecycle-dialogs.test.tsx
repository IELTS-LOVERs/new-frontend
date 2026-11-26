import * as React from "react"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import { ApiError } from "@/lib/api/client"
import { ERROR_CODE_VI_MAP } from "@/lib/api/error-messages"
import { DeleteUserAlertDialog, RejectUserDialog } from "./user-lifecycle-dialogs"

const mockRejectMutate = vi.fn()
const mockDeleteMutate = vi.fn()
let rejectPending = false
let deletePending = false

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock("@/hooks/use-students", () => ({
  useRejectUserMutation: () => ({ mutate: mockRejectMutate, isPending: rejectPending }),
  useDeleteUserMutation: () => ({ mutate: mockDeleteMutate, isPending: deletePending }),
  useIssueStudentWarningMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteStudentWarningMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useStudentWarningsQuery: () => ({ isLoading: false, data: [] }),
}))

vi.mock("@/components/ui/alert-dialog", () => {
  let latestOnOpenChange: ((open: boolean) => void) | undefined
  return {
    AlertDialog: ({
      open,
      onOpenChange,
      children,
    }: {
      open: boolean
      onOpenChange?: (open: boolean) => void
      children?: React.ReactNode
    }) => {
      latestOnOpenChange = onOpenChange
      return open ? <div data-testid="alert-dialog-root">{children}</div> : null
    },
    AlertDialogContent: ({
      onEscapeKeyDown,
      children,
    }: {
      onEscapeKeyDown?: (event: { preventDefault: () => void }) => void
      children?: React.ReactNode
    }) => (
      <div
        role="alertdialog"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            let prevented = false
            onEscapeKeyDown?.({
              preventDefault: () => {
                prevented = true
              },
            })
            if (!prevented) latestOnOpenChange?.(false)
          }
        }}
      >
        {children}
      </div>
    ),
    AlertDialogHeader: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
    AlertDialogFooter: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
    AlertDialogTitle: ({ children }: { children?: React.ReactNode }) => <h2>{children}</h2>,
    AlertDialogDescription: ({ children }: { children?: React.ReactNode }) => <p>{children}</p>,
    AlertDialogCancel: ({
      children,
      onClick,
      ...props
    }: React.ComponentProps<"button"> & { size?: string }) => (
      <button
        type="button"
        {...props}
        onClick={(e) => {
          onClick?.(e)
          if (!props.disabled) latestOnOpenChange?.(false)
        }}
      >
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
  }
})

const TARGET_USER = {
  id: "u-1",
  fullName: "Phạm Lan",
  email: "lan@example.com",
}

describe("RejectUserDialog", () => {
  beforeEach(() => {
    rejectPending = false
    deletePending = false
    mockRejectMutate.mockReset()
    mockDeleteMutate.mockReset()
    vi.mocked(toast.success).mockReset()
    vi.mocked(toast.error).mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("renders as alertdialog, resets reason on Cancel, and stays open on error with Vietnamese toast", () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(
      <RejectUserDialog user={TARGET_USER} onOpenChange={onOpenChange} />
    )

    expect(screen.getByRole("alertdialog")).toBeTruthy()
    const textarea = screen.getByLabelText(/Lý do từ chối/i) as HTMLTextAreaElement
    fireEvent.change(textarea, { target: { value: "Sai lớp" } })
    expect(textarea.value).toBe("Sai lớp")

    fireEvent.click(screen.getByRole("button", { name: "Huỷ" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)

    // Reopen and confirm error path keeps dialog open and formats error
    rerender(<RejectUserDialog user={TARGET_USER} onOpenChange={onOpenChange} />)
    onOpenChange.mockReset()
    expect((screen.getByLabelText(/Lý do từ chối/i) as HTMLTextAreaElement).value).toBe("")

    fireEvent.change(screen.getByLabelText(/Lý do từ chối/i), {
      target: { value: "Chưa đóng học phí" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận từ chối" }))

    expect(mockRejectMutate).toHaveBeenCalledTimes(1)
    const [payload, callbacks] = mockRejectMutate.mock.calls[0] as [
      { id: string; reason?: string },
      { onSuccess: () => void; onError: (err: unknown) => void }
    ]
    expect(payload).toEqual({ id: "u-1", reason: "Chưa đóng học phí" })

    act(() => callbacks.onError(new ApiError(403, "FORBIDDEN", "Forbidden")))
    expect(toast.error).toHaveBeenCalledWith(ERROR_CODE_VI_MAP.FORBIDDEN)
    expect(onOpenChange).not.toHaveBeenCalledWith(false)

    act(() => callbacks.onSuccess())
    expect(toast.success).toHaveBeenCalledWith("Đã từ chối đăng ký của Phạm Lan")
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("blocks ESC, Cancel, and Textarea while rejectMutation.isPending is true", () => {
    rejectPending = true
    const onOpenChange = vi.fn()
    render(<RejectUserDialog user={TARGET_USER} onOpenChange={onOpenChange} />)

    const dialog = screen.getByRole("alertdialog")
    fireEvent.keyDown(dialog, { key: "Escape" })
    expect(onOpenChange).not.toHaveBeenCalled()

    expect((screen.getByRole("button", { name: "Huỷ" }) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByLabelText(/Lý do từ chối/i) as HTMLTextAreaElement).disabled).toBe(true)
  })
})

describe("DeleteUserAlertDialog", () => {
  beforeEach(() => {
    deletePending = false
    mockDeleteMutate.mockReset()
    vi.mocked(toast.error).mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("blocks ESC and Cancel while deleteMutation.isPending is true and formats error on failure", () => {
    const onOpenChange = vi.fn()
    deletePending = true
    const { rerender } = render(
      <DeleteUserAlertDialog user={TARGET_USER} onOpenChange={onOpenChange} />
    )

    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" })
    expect(onOpenChange).not.toHaveBeenCalled()
    expect((screen.getByRole("button", { name: "Huỷ" }) as HTMLButtonElement).disabled).toBe(true)

    deletePending = false
    rerender(<DeleteUserAlertDialog user={TARGET_USER} onOpenChange={onOpenChange} />)
    fireEvent.click(screen.getByRole("button", { name: "Xoá tài khoản" }))

    const [, callbacks] = mockDeleteMutate.mock.calls[0] as [
      string,
      { onError: (err: unknown) => void }
    ]
    act(() => callbacks.onError(new TypeError("Failed to fetch")))
    expect(toast.error).toHaveBeenCalledWith(ERROR_CODE_VI_MAP.NETWORK_ERROR)
  })
})
