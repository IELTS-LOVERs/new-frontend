import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import TeacherAssignmentsPage from "./page"
import { useClassesQuery } from "@/hooks/use-classes"
import {
  useDeleteAssignmentMutation,
  useTeacherAssignmentsQuery,
  useUpdateAssignmentMutation,
} from "@/hooks/use-assignments"

const queryStore = new Map<string, string | number | null>()
const setQueryCalls: Array<{ key: string; value: string | number | null; options?: unknown }> = []

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (fallback: string) => ({ defaultValue: fallback }),
  },
  parseAsInteger: {
    withDefault: (fallback: number) => ({ defaultValue: fallback }),
  },
  useQueryState: (key: string, parser?: { defaultValue?: string | number }) => {
    const initial = queryStore.has(key)
      ? (queryStore.get(key) ?? parser?.defaultValue ?? "")
      : (parser?.defaultValue ?? "")
    const [val, setVal] = React.useState<string | number>(initial)
    const setter = React.useCallback(
      (next: string | number | null, options?: unknown) => {
        setQueryCalls.push({ key, value: next, options })
        const resolved = next ?? parser?.defaultValue ?? ""
        queryStore.set(key, next)
        setVal(resolved)
        return Promise.resolve(new URLSearchParams())
      },
      [key, parser?.defaultValue]
    )
    return [val, setter] as const
  },
}))

vi.mock("@/lib/api/assignments", () => ({
  exportAssignmentCsvApi: vi.fn(),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: vi.fn(),
}))

vi.mock("@/hooks/use-assignments", () => ({
  useTeacherAssignmentsQuery: vi.fn(),
  useUpdateAssignmentMutation: vi.fn(),
  useDeleteAssignmentMutation: vi.fn(),
}))

vi.mock("@/components/shared/assign-dialog", () => ({
  AssignDialog: ({
    open,
    onOpenChange,
    initialClassId,
  }: {
    open: boolean
    onOpenChange: (open: boolean) => void
    initialClassId?: string
  }) =>
    open ? (
      <div
        data-testid="assign-dialog"
        data-initial-class-id={initialClassId ?? ""}
      >
        <button type="button" onClick={() => onOpenChange(false)}>
          Đóng giao bài
        </button>
      </div>
    ) : null,
}))

describe("TeacherAssignmentsPage (/teacher/assignments)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    queryStore.clear()
    setQueryCalls.length = 0

    vi.mocked(useClassesQuery).mockReturnValue({
      data: [
        { id: "class-1", name: "IELTS 6.0", code: "C1", studentsCount: 10 },
        { id: "class-2", name: "IELTS 7.0", code: "C2", studentsCount: 12 },
      ],
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useClassesQuery>)

    vi.mocked(useTeacherAssignmentsQuery).mockReturnValue({
      data: { items: [], meta: { page: 1, limit: 20, total: 0, totalPages: 1 } },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useTeacherAssignmentsQuery>)

    vi.mocked(useUpdateAssignmentMutation).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useUpdateAssignmentMutation>)

    vi.mocked(useDeleteAssignmentMutation).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useDeleteAssignmentMutation>)
  })

  afterEach(() => {
    cleanup()
  })

  it("tự mở AssignDialog với initialClassId='class-2' khi tới từ ?action=assign&classId=class-2, xoá action và giữ nguyên classId", () => {
    queryStore.set("action", "assign")
    queryStore.set("classId", "class-2")

    render(<TeacherAssignmentsPage />)

    const dialog = screen.getByTestId("assign-dialog")
    expect(dialog.getAttribute("data-initial-class-id")).toBe("class-2")
    expect(useTeacherAssignmentsQuery).toHaveBeenCalledWith(
      expect.objectContaining({ classId: "class-2" })
    )
    expect(setQueryCalls).toContainEqual({
      key: "action",
      value: null,
      options: { history: "replace" },
    })
    expect(setQueryCalls.some((c) => c.key === "classId")).toBe(false)

    // Đóng dialog không tự mở lại
    fireEvent.click(screen.getByRole("button", { name: "Đóng giao bài" }))
    expect(screen.queryByTestId("assign-dialog")).toBeNull()
  })

  it("mở AssignDialog với initialClassId rỗng khi ?action=assign không kèm classId", () => {
    queryStore.set("action", "assign")

    render(<TeacherAssignmentsPage />)

    const dialog = screen.getByTestId("assign-dialog")
    expect(dialog.getAttribute("data-initial-class-id")).toBe("")
    expect(setQueryCalls).toContainEqual({
      key: "action",
      value: null,
      options: { history: "replace" },
    })
  })

  it("truyền initialClassId=undefined khi ?action=assign&classId=nonexistent-id không khớp danh sách lớp", () => {
    queryStore.set("action", "assign")
    queryStore.set("classId", "nonexistent-id")

    render(<TeacherAssignmentsPage />)

    const dialog = screen.getByTestId("assign-dialog")
    expect(dialog.getAttribute("data-initial-class-id")).toBe("")
    expect(useTeacherAssignmentsQuery).toHaveBeenCalledWith(
      expect.objectContaining({ classId: undefined })
    )
    expect(setQueryCalls).toContainEqual({
      key: "action",
      value: null,
      options: { history: "replace" },
    })
  })
})
