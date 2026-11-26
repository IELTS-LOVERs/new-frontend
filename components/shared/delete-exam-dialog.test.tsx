import * as React from "react"
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import { ApiError } from "@/lib/api/client"
import { DeleteExamDialog, type DeleteExamTarget } from "./delete-exam-dialog"

const mutateAsync = vi.fn()
const cloneMutateAsync = vi.fn()
const getTeacherExamDetailApi = vi.fn()
let currentRole: "teacher" | "admin" = "teacher"
let deletePending = false
let clonePending = false

vi.mock("@/hooks/use-exams", () => ({
  useDeleteExamMutation: () => ({ mutateAsync, isPending: deletePending }),
  useCloneExamMutation: () => ({ mutateAsync: cloneMutateAsync, isPending: clonePending }),
}))

vi.mock("@/lib/api/exams", () => ({
  getTeacherExamDetailApi: (examId: string) => getTeacherExamDetailApi(examId),
}))

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (state: { user: { role: string } }) => unknown) =>
    selector({ user: { role: currentRole } }),
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock("@/components/ui/alert-dialog", () => {
  const passthrough = (props: Record<string, unknown>) =>
    props.children as React.ReactNode
  let latestOnOpenChange: ((open: boolean) => void) | undefined
  return {
    AlertDialog: ({
      onOpenChange,
      children,
    }: {
      onOpenChange?: (open: boolean) => void
      children?: React.ReactNode
    }) => {
      latestOnOpenChange = onOpenChange
      return <>{children}</>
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
    AlertDialogHeader: passthrough,
    AlertDialogFooter: passthrough,
    AlertDialogTitle: ({ children }: { children?: React.ReactNode }) => (
      <h2>{children}</h2>
    ),
    AlertDialogDescription: passthrough,
    AlertDialogCancel: ({
      children,
      onClick,
      ...props
    }: React.ComponentProps<"button">) => (
      <button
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
    }: React.ComponentProps<"button">) => <button {...props}>{children}</button>,
  }
})

const exam = (overrides: Partial<DeleteExamTarget> = {}): DeleteExamTarget => ({
  id: "e1",
  title: "IELTS Mock 01",
  status: "draft",
  hasAttempts: false,
  hasAssignments: false,
  ...overrides,
})

function setup(target: DeleteExamTarget, entityLabel?: string) {
  const onOpenChange = vi.fn()
  const view = render(
    <DeleteExamDialog
      exam={target}
      open
      onOpenChange={onOpenChange}
      entityLabel={entityLabel}
    />
  )
  return { onOpenChange, ...view }
}

function buttonByText(container: HTMLElement, text: string): HTMLButtonElement {
  const match = Array.from(container.querySelectorAll("button")).find(
    (button) => button.textContent?.trim() === text
  )
  if (!match) throw new Error(`Không tìm thấy nút "${text}"`)
  return match
}

describe("DeleteExamDialog", () => {
  beforeEach(() => {
    currentRole = "teacher"
    deletePending = false
    clonePending = false
    mutateAsync.mockReset()
    cloneMutateAsync.mockReset()
    getTeacherExamDetailApi.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("xoá thường khi đề nháp chưa có bài làm", async () => {
    mutateAsync.mockResolvedValueOnce({
      message: "ok",
      deletedAssignments: 2,
      deletedAttempts: 0,
    })
    const { container, onOpenChange } = setup(exam())

    fireEvent.click(buttonByText(container, "Xoá"))

    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({ id: "e1", force: false })
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("chặn giáo viên xoá đề đã có bài làm và chỉ gợi ý nhân bản", () => {
    const { container } = setup(exam({ status: "closed", hasAttempts: true }))

    expect(container.textContent).toContain("Không thể xoá đề thi")
    expect(container.textContent).toContain(
      "đã có học sinh làm bài nên không thể xoá"
    )
    expect(() => buttonByText(container, "Xoá")).toThrow()
  })

  it("nhân bản đề từ dialog khi bị chặn vì đã có bài làm", async () => {
    cloneMutateAsync.mockResolvedValueOnce({ id: "e2" })
    const { container, onOpenChange } = setup(
      exam({ status: "closed", hasAttempts: true })
    )

    fireEvent.click(buttonByText(container, "Nhân bản để tạo bản mới"))

    await waitFor(() => expect(cloneMutateAsync).toHaveBeenCalledWith("e1"))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it("chặn giáo viên xoá đề đã xuất bản", () => {
    const { container } = setup(exam({ status: "published" }))

    expect(container.textContent).toContain(
      "đã xuất bản nên không thể xoá trực tiếp"
    )
    expect(() => buttonByText(container, "Xoá")).toThrow()
  })

  it("bắt admin gõ đúng tên đề trước khi xoá cứng", async () => {
    currentRole = "admin"
    mutateAsync.mockResolvedValueOnce({
      message: "ok",
      deletedAssignments: 0,
      deletedAttempts: 3,
    })
    const { container } = setup(exam({ status: "published", hasAttempts: true }))

    const input = container.querySelector("input") as HTMLInputElement
    expect(input).not.toBeNull()
    const confirm = buttonByText(container, "Xoá vĩnh viễn")
    expect(confirm.disabled).toBe(true)

    fireEvent.change(input, { target: { value: "IELTS Mock 0" } })
    expect(confirm.disabled).toBe(true)

    fireEvent.change(input, { target: { value: "IELTS Mock 01" } })
    await waitFor(() => expect(confirm.disabled).toBe(false))

    fireEvent.click(confirm)
    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({ id: "e1", force: true })
    )
  })

  it("admin xoá cứng được khi có học sinh đang làm bài và báo số bài bị dừng", async () => {
    currentRole = "admin"
    mutateAsync.mockResolvedValueOnce({
      message: "ok",
      deletedAssignments: 0,
      deletedAttempts: 1,
      deletedActiveAttempts: 1,
    })
    const { container } = setup(exam({ status: "published", hasAttempts: true }))

    expect(container.textContent).toContain("sẽ bị dừng ngay lập tức")

    const input = container.querySelector("input") as HTMLInputElement
    fireEvent.change(input, { target: { value: "IELTS Mock 01" } })
    fireEvent.click(buttonByText(container, "Xoá vĩnh viễn"))

    await waitFor(() =>
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith(
        "Đã xoá đề thi",
        expect.objectContaining({
          description: expect.stringContaining("1 bài làm đang thực hiện"),
        })
      )
    )
  })

  it("cảnh báo đề đã giao cho lớp sẽ xoá kèm bài tập", () => {
    const { container } = setup(exam({ status: "closed", hasAssignments: true }))

    expect(container.textContent).toContain(
      "Các bài tập đã giao kèm đề thi này cũng sẽ bị xoá theo"
    )
  })

  it("dùng nhãn bài luyện tập cho trang practice", () => {
    const { container } = setup(
      exam({ status: "published", hasAttempts: true }),
      "bài luyện tập"
    )

    expect(container.textContent).toContain("Không thể xoá bài luyện tập")
  })

  it("tự động kiểm tra cờ qua getTeacherExamDetailApi khi thiếu hasAttempts/hasAssignments", async () => {
    getTeacherExamDetailApi.mockResolvedValueOnce({
      id: "e1",
      hasAttempts: false,
      hasAssignments: false,
    })
    mutateAsync.mockResolvedValueOnce({
      message: "ok",
      deletedAssignments: 0,
      deletedAttempts: 0,
    })

    const { container } = setup(
      exam({ hasAttempts: undefined, hasAssignments: undefined })
    )

    await waitFor(() =>
      expect(getTeacherExamDetailApi).toHaveBeenCalledWith("e1")
    )
    const confirm = await waitFor(() => buttonByText(container, "Xoá"))
    expect(confirm.disabled).toBe(false)

    fireEvent.click(confirm)
    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({ id: "e1", force: false })
    )
  })

  it("hiển thị lỗi inline và nút Thử lại khi kiểm tra chi tiết đề thất bại rồi khôi phục", async () => {
    getTeacherExamDetailApi.mockRejectedValueOnce(
      new ApiError(500, "INTERNAL_ERROR", "Không tải được chi tiết đề")
    )

    const { container } = setup(
      exam({ hasAttempts: undefined, hasAssignments: undefined })
    )

    await waitFor(() =>
      expect(container.textContent).toContain("Không tải được chi tiết đề")
    )
    const failedBtn = buttonByText(container, "Không thể kiểm tra")
    expect(failedBtn.disabled).toBe(true)

    getTeacherExamDetailApi.mockResolvedValueOnce({
      id: "e1",
      hasAttempts: false,
      hasAssignments: false,
    })

    fireEvent.click(buttonByText(container, "Thử lại"))

    await waitFor(() =>
      expect(getTeacherExamDetailApi).toHaveBeenCalledTimes(2)
    )
    await waitFor(() => {
      const btn = buttonByText(container, "Xoá")
      expect(btn.disabled).toBe(false)
    })
  })

  it("hiển thị cảnh báo bài tập đã giao khi getTeacherExamDetailApi trả hasAssignments=true", async () => {
    getTeacherExamDetailApi.mockResolvedValueOnce({
      id: "e1",
      hasAttempts: false,
      hasAssignments: true,
    })

    const { container } = setup(
      exam({ status: "closed", hasAttempts: undefined, hasAssignments: undefined })
    )

    await waitFor(() =>
      expect(container.textContent).toContain("và các bài tập đã giao")
    )
    const warning = Array.from(container.querySelectorAll("p")).find((p) =>
      p.textContent?.includes("Đã được giao cho lớp")
    )
    expect(warning).toBeTruthy()
    expect(warning?.className).toContain("text-[var(--warning)]")
  })

  it("chặn ESC, nút Huỷ và ô xác nhận khi đang xoá hoặc đang nhân bản", () => {
    currentRole = "admin"
    deletePending = true

    const { container, onOpenChange } = setup(
      exam({ status: "published", hasAttempts: true })
    )

    const dialog = container.querySelector('[role="alertdialog"]') as HTMLElement
    fireEvent.keyDown(dialog, { key: "Escape" })
    expect(onOpenChange).not.toHaveBeenCalled()

    const cancelBtn = buttonByText(container, "Huỷ")
    expect(cancelBtn.disabled).toBe(true)

    const input = container.querySelector("input") as HTMLInputElement
    expect(input.disabled).toBe(true)

    deletePending = false
    clonePending = true
    currentRole = "teacher"
    cleanup()
    const second = setup(exam({ status: "closed", hasAttempts: true }))
    expect(buttonByText(second.container, "Đóng").disabled).toBe(true)
    fireEvent.keyDown(
      second.container.querySelector('[role="alertdialog"]') as HTMLElement,
      { key: "Escape" }
    )
    expect(second.onOpenChange).not.toHaveBeenCalled()
  })
})
