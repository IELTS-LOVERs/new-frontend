import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import { ApiError } from "@/lib/api/client"
import { AssignDialog } from "./assign-dialog"
import { useExamsQuery } from "@/hooks/use-exams"
import { useClassesQuery, useClassDetailQuery } from "@/hooks/use-classes"

const mockPush = vi.fn()
const mockMutateAsync = vi.fn()
const mockBulkMutateAsync = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}))

vi.mock("@/hooks/use-exams", () => ({
  useExamsQuery: vi.fn(),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: vi.fn(),
  useClassDetailQuery: vi.fn(),
}))

vi.mock("@/hooks/use-assignments", () => ({
  useCreateAssignmentMutation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
  useBulkCreateAssignmentMutation: () => ({
    mutateAsync: mockBulkMutateAsync,
    isPending: false,
  }),
}))

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}))

vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    disabled,
    children,
  }: {
    value?: string
    onValueChange?: (v: string) => void
    disabled?: boolean
    children: React.ReactNode
  }) => (
    <select
      value={value}
      disabled={disabled}
      onChange={(e) => onValueChange?.(e.target.value)}
    >
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectGroup: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectItem: ({
    value,
    children,
  }: {
    value: string
    children: React.ReactNode
  }) => <option value={value}>{children}</option>,
}))

const mockExams = [
  { id: "e1", title: "IELTS Mock 01", status: "published", kind: "mock", durationMinutes: 60, sectionsCount: 3 },
  { id: "e2", title: "IELTS Mock 02", status: "published", kind: "mock", durationMinutes: 60, sectionsCount: 3 },
]

const mockClasses = [
  { id: "c1", name: "IELTS 7.0", code: "CLS01", studentsCount: 3 },
  { id: "c2", name: "IELTS 6.5", code: "CLS02", studentsCount: 5 },
]

const mockRoster = [
  { id: "s1", fullName: "Student 1", email: "s1@example.com" },
  { id: "s2", fullName: "Student 2", email: "s2@example.com" },
  { id: "s3", fullName: "Student 3", email: "s3@example.com" },
]

describe("AssignDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockMutateAsync.mockReset()
    mockBulkMutateAsync.mockReset()
    vi.mocked(useExamsQuery).mockReturnValue({
      isLoading: false,
      data: { items: mockExams },
    } as unknown as ReturnType<typeof useExamsQuery>)
    vi.mocked(useClassesQuery).mockReturnValue({
      isLoading: false,
      data: mockClasses,
    } as unknown as ReturnType<typeof useClassesQuery>)
    vi.mocked(useClassDetailQuery).mockReturnValue({
      isLoading: false,
      data: { id: "c1", name: "IELTS 7.0", students: mockRoster },
    } as unknown as ReturnType<typeof useClassDetailQuery>)
  })

  afterEach(() => {
    cleanup()
  })

  it("gọi useExamsQuery với limit: 100 để không bị cắt danh sách đề", () => {
    render(<AssignDialog open onOpenChange={vi.fn()} />)
    expect(useExamsQuery).toHaveBeenCalledWith({
      status: "published",
      limit: 100,
    })
  })

  it("tự chọn đề và lớp đầu tiên sau khi query tải xong và gọi createAssignmentApi khi chọn 1 lớp", async () => {
    vi.mocked(useExamsQuery).mockReturnValue({
      isLoading: true,
      data: undefined,
    } as unknown as ReturnType<typeof useExamsQuery>)
    vi.mocked(useClassesQuery).mockReturnValue({
      isLoading: true,
      data: undefined,
    } as unknown as ReturnType<typeof useClassesQuery>)
    mockMutateAsync.mockResolvedValueOnce({ id: "a1" })

    const onOpenChange = vi.fn()
    const { rerender } = render(<AssignDialog open onOpenChange={onOpenChange} />)

    vi.mocked(useExamsQuery).mockReturnValue({
      isLoading: false,
      data: { items: mockExams },
    } as unknown as ReturnType<typeof useExamsQuery>)
    vi.mocked(useClassesQuery).mockReturnValue({
      isLoading: false,
      data: mockClasses,
    } as unknown as ReturnType<typeof useClassesQuery>)

    rerender(<AssignDialog open onOpenChange={onOpenChange} />)

    const selects = screen.getAllByRole("combobox") as HTMLSelectElement[]
    expect(selects[0].value).toBe("e1")

    const class1Checkbox = screen.getByRole("checkbox", { name: /IELTS 7\.0/ })
    const class2Checkbox = screen.getByRole("checkbox", { name: /IELTS 6\.5/ })
    expect(class1Checkbox.getAttribute("aria-checked")).toBe("true")
    expect(class2Checkbox.getAttribute("aria-checked")).toBe("false")

    fireEvent.click(screen.getByRole("button", { name: /Giao bài/ }))

    await waitFor(() =>
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          examId: "e1",
          classId: "c1",
        })
      )
    )
    expect(mockBulkMutateAsync).not.toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("gọi bulkCreateAssignmentsApi (POST /api/assignments/bulk) 1 lần duy nhất khi chọn nhiều lớp", async () => {
    mockBulkMutateAsync.mockResolvedValueOnce({
      createdCount: 2,
      assignments: [{ id: "a1" }, { id: "a2" }],
    })
    const onOpenChange = vi.fn()
    render(<AssignDialog open onOpenChange={onOpenChange} />)

    const class2Checkbox = screen.getByRole("checkbox", { name: /IELTS 6\.5/ })
    fireEvent.click(class2Checkbox)

    expect(class2Checkbox.getAttribute("aria-checked")).toBe("true")
    expect(screen.getByText("2 lớp")).toBeTruthy()
    expect(screen.getAllByText(/8 học sinh/).length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole("button", { name: /Giao bài/ }))

    await waitFor(() =>
      expect(mockBulkMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          examId: "e1",
          classIds: ["c1", "c2"],
          maxAttempts: 1,
          shuffleQuestions: false,
          showScoreAfterSubmit: true,
        })
      )
    )
    expect(mockMutateAsync).not.toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("báo lỗi validation khi bỏ chọn toàn bộ lớp học", async () => {
    render(<AssignDialog open onOpenChange={vi.fn()} />)

    fireEvent.click(screen.getByRole("checkbox", { name: /IELTS 7\.0/ }))
    fireEvent.click(screen.getByRole("button", { name: /Giao bài/ }))

    expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
      "Vui lòng chọn ít nhất một lớp học"
    )
    expect(mockMutateAsync).not.toHaveBeenCalled()
    expect(mockBulkMutateAsync).not.toHaveBeenCalled()
  })

  it("báo lỗi validation và không gọi API khi bỏ trống hạn nộp ở chế độ có hạn", async () => {
    const { container } = render(<AssignDialog open onOpenChange={vi.fn()} />)

    const deadlineInput = container.querySelector(
      'input[type="datetime-local"]'
    ) as HTMLInputElement
    fireEvent.change(deadlineInput, { target: { value: "" } })
    fireEvent.click(screen.getByRole("button", { name: /Giao bài/ }))

    expect(vi.mocked(toast.error)).toHaveBeenCalledWith(
      "Vui lòng chọn hạn nộp hợp lệ"
    )
    expect(mockMutateAsync).not.toHaveBeenCalled()
  })

  it("dừng ngay khi gặp EXAM_NOT_PUBLISHED ở học sinh đầu tiên, không báo sai 2/3 thành công và giữ dialog mở", async () => {
    mockMutateAsync.mockRejectedValueOnce(
      new ApiError(400, "EXAM_NOT_PUBLISHED", "Đề chưa xuất bản")
    )
    const onOpenChange = vi.fn()
    render(<AssignDialog open onOpenChange={onOpenChange} />)

    fireEvent.click(screen.getByRole("radio", { name: "Học sinh cụ thể" }))
    fireEvent.click(screen.getByRole("button", { name: "Chọn tất cả" }))
    fireEvent.click(screen.getByRole("button", { name: /Giao bài/ }))

    await waitFor(() => expect(mockMutateAsync).toHaveBeenCalledTimes(1))
    expect(vi.mocked(toast.error)).toHaveBeenCalledWith("Đề chưa xuất bản")
    expect(vi.mocked(toast.warning)).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
  })

  it("đếm chính xác số học sinh thành công khi có lỗi một phần và đóng dialog", async () => {
    mockMutateAsync
      .mockResolvedValueOnce({ id: "a1" })
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({ id: "a3" })

    const onOpenChange = vi.fn()
    render(<AssignDialog open onOpenChange={onOpenChange} />)

    fireEvent.click(screen.getByRole("radio", { name: "Học sinh cụ thể" }))
    fireEvent.click(screen.getByRole("button", { name: "Chọn tất cả" }))
    fireEvent.click(screen.getByRole("button", { name: /Giao bài/ }))

    await waitFor(() => expect(mockMutateAsync).toHaveBeenCalledTimes(3))
    await waitFor(() =>
      expect(vi.mocked(toast.warning)).toHaveBeenCalledWith(
        "Đã giao 2/3 học sinh. Một số học sinh bị lỗi."
      )
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
