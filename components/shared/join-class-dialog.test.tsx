import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { JoinClassDialog } from "./join-class-dialog"
import { ApiError } from "@/lib/api/client"
import { toast } from "sonner"

const mockMutateAsync = vi.fn()
let mockIsPending = false

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@/hooks/use-classes", () => ({
  useJoinClassMutation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: mockIsPending,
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

describe("JoinClassDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsPending = false
  })

  afterEach(() => {
    cleanup()
  })

  it("chế độ uncontrolled mở qua trigger, chuẩn hóa mã, gọi onJoined, hiện toast có tên lớp và tự đóng", async () => {
    mockMutateAsync.mockResolvedValueOnce({
      classId: "cls-1",
      name: "IELTS Foundation",
      message: "ok",
    })
    const onJoined = vi.fn()

    render(
      <JoinClassDialog
        trigger={<button type="button">Vào lớp</button>}
        onJoined={onJoined}
      />
    )

    expect(screen.queryByRole("dialog")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Vào lớp" }))
    expect(screen.getByRole("dialog")).toBeTruthy()

    const input = screen.getByPlaceholderText("VD: INTER2") as HTMLInputElement
    fireEvent.change(input, { target: { value: "fo und1" } })
    expect(input.value).toBe("FOUND1")

    fireEvent.submit(input.closest("form")!)

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith("FOUND1")
    })
    expect(toast.success).toHaveBeenCalledWith("Tham gia lớp học thành công!", {
      description: 'Đã vào lớp "IELTS Foundation" (Mã: FOUND1)',
    })
    expect(onJoined).toHaveBeenCalledWith({
      classId: "cls-1",
      name: "IELTS Foundation",
      message: "ok",
    })
    expect(screen.queryByRole("dialog")).toBeNull()

    // Mở lại phải reset input trống
    fireEvent.click(screen.getByRole("button", { name: "Vào lớp" }))
    expect((screen.getByPlaceholderText("VD: INTER2") as HTMLInputElement).value).toBe("")
  })

  it("chế độ controlled hỗ trợ open/onOpenChange, đóng khi bấm Hủy và reset state khi mở lại", () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(
      <JoinClassDialog open onOpenChange={onOpenChange} />
    )

    const input = screen.getByPlaceholderText("VD: INTER2") as HTMLInputElement
    fireEvent.change(input, { target: { value: "AB1" } })
    fireEvent.submit(input.closest("form")!)
    expect(screen.getByText("Mã lớp có 6 ký tự, do giáo viên cung cấp.")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Hủy" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)

    rerender(<JoinClassDialog open={false} onOpenChange={onOpenChange} />)
    rerender(<JoinClassDialog open onOpenChange={onOpenChange} />)

    expect((screen.getByPlaceholderText("VD: INTER2") as HTMLInputElement).value).toBe("")
    expect(screen.queryByText("Mã lớp có 6 ký tự, do giáo viên cung cấp.")).toBeNull()
  })

  it("từ chối mã ngắn hơn 5 ký tự và không gọi mutateAsync", () => {
    render(<JoinClassDialog open onOpenChange={vi.fn()} />)

    const input = screen.getByPlaceholderText("VD: INTER2")
    fireEvent.change(input, { target: { value: "ab 1" } })
    fireEvent.submit(input.closest("form")!)

    expect(screen.getByText("Mã lớp có 6 ký tự, do giáo viên cung cấp.")).toBeTruthy()
    expect(mockMutateAsync).not.toHaveBeenCalled()
  })

  it("xử lý lỗi CLASS_CODE_INVALID, STUDENT_ALREADY_IN_CLASS, lỗi khác và xóa lỗi khi sửa input", async () => {
    const onOpenChange = vi.fn()
    render(<JoinClassDialog open onOpenChange={onOpenChange} />)

    const input = screen.getByPlaceholderText("VD: INTER2")

    mockMutateAsync.mockRejectedValueOnce(new ApiError(404, "CLASS_CODE_INVALID", ""))
    fireEvent.change(input, { target: { value: "WRONG1" } })
    fireEvent.submit(input.closest("form")!)
    expect(
      await screen.findByText("Mã lớp không đúng. Kiểm tra lại với giáo viên.")
    ).toBeTruthy()
    expect(onOpenChange).not.toHaveBeenCalled()

    // Sửa input phải xóa thông báo lỗi
    fireEvent.change(input, { target: { value: "WRONG2" } })
    expect(
      screen.queryByText("Mã lớp không đúng. Kiểm tra lại với giáo viên.")
    ).toBeNull()

    mockMutateAsync.mockRejectedValueOnce(new ApiError(409, "STUDENT_ALREADY_IN_CLASS", ""))
    fireEvent.submit(input.closest("form")!)
    expect(await screen.findByText("Bạn đã tham gia lớp học này rồi!")).toBeTruthy()

    mockMutateAsync.mockRejectedValueOnce(new Error("Network down"))
    fireEvent.submit(input.closest("form")!)
    expect(await screen.findByText("Không thể tham gia lớp. Thử lại sau.")).toBeTruthy()
    expect(screen.getByRole("dialog")).toBeTruthy()
  })

  it("vô hiệu hóa input và các nút khi đang gửi yêu cầu (isPending)", () => {
    mockIsPending = true
    render(<JoinClassDialog open onOpenChange={vi.fn()} />)

    const input = screen.getByPlaceholderText("VD: INTER2") as HTMLInputElement
    const cancelBtn = screen.getByRole("button", { name: "Hủy" }) as HTMLButtonElement
    const submitBtn = screen.getByRole("button", { name: /Đang tham gia/ }) as HTMLButtonElement

    expect(input.disabled).toBe(true)
    expect(cancelBtn.disabled).toBe(true)
    expect(submitBtn.disabled).toBe(true)
  })

  it("chặn submit trùng trong cùng một tick khi bấm/gửi form liên tiếp", async () => {
    let resolveSubmit!: (value: { classId: string; name: string; message: string }) => void
    mockMutateAsync.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve
        })
    )
    const onJoined = vi.fn()
    const onOpenChange = vi.fn()

    render(<JoinClassDialog open onOpenChange={onOpenChange} onJoined={onJoined} />)

    const input = screen.getByPlaceholderText("VD: INTER2")
    fireEvent.change(input, { target: { value: "FOUND1" } })
    const form = input.closest("form")!

    // Gọi submit 2 lần đồng bộ trong cùng tick
    fireEvent.submit(form)
    fireEvent.submit(form)

    expect(mockMutateAsync).toHaveBeenCalledTimes(1)
    expect(mockMutateAsync).toHaveBeenCalledWith("FOUND1")

    resolveSubmit({
      classId: "cls-1",
      name: "IELTS Foundation",
      message: "ok",
    })

    await waitFor(() => {
      expect(onJoined).toHaveBeenCalledTimes(1)
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
