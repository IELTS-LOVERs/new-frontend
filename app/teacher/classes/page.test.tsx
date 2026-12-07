import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import TeacherClassesPage from "./page"
import { useClassesQuery, useDeleteClassMutation } from "@/hooks/use-classes"
import type { ClassSummary } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"

const queryStore = new Map<string, string | null>()
const setQueryCalls: Array<{ key: string; value: string | null; options?: unknown }> = []

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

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
  useQueryState: (key: string, parser?: { defaultValue?: string }) => {
    const initial = queryStore.has(key)
      ? (queryStore.get(key) ?? parser?.defaultValue ?? "")
      : (parser?.defaultValue ?? "")
    const [val, setVal] = React.useState<string>(initial)
    const setter = React.useCallback(
      (next: string | null, options?: unknown) => {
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

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: vi.fn(),
  useDeleteClassMutation: vi.fn(),
  useCreateClassMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateClassMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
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

const SAMPLE_CLASSES: ClassSummary[] = [
  {
    id: "class-1",
    name: "IELTS 6.5 Intensive",
    code: "IELTS65",
    description: "Lớp luyện thi buổi tối",
    studentsCount: 18,
    assignmentsCount: 4,
  },
]

describe("TeacherClassesPage (/teacher/classes)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    queryStore.clear()
    setQueryCalls.length = 0

    vi.mocked(useClassesQuery).mockReturnValue({
      data: SAMPLE_CLASSES,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useClassesQuery>)

    vi.mocked(useDeleteClassMutation).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof useDeleteClassMutation>)
  })

  afterEach(() => {
    useAuthStore.setState({ user: null, accessToken: null, isAuthenticated: false })
    cleanup()
  })

  it("tự mở CreateClassDialog một lần khi truy cập ?action=create, xoá action với history replace và không mở lại khi đóng", () => {
    queryStore.set("action", "create")

    render(<TeacherClassesPage />)

    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(screen.getByLabelText(/Tên lớp học/i)).toBeTruthy()
    expect(setQueryCalls).toContainEqual({
      key: "action",
      value: null,
      options: { history: "replace" },
    })

    fireEvent.click(screen.getByRole("button", { name: "Hủy" }))
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("mở CreateClassDialog khi bấm nút 'Tạo lớp học mới'", () => {
    render(<TeacherClassesPage />)

    expect(screen.queryByRole("dialog")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: /Tạo lớp học mới/i }))
    expect(screen.getByRole("dialog")).toBeTruthy()
  })

  it("bấm 'Giao bài' mở AssignDialog ngay tại chỗ với initialClassId='class-1' và giữ link 'Báo cáo tuần' trong menu", () => {
    render(<TeacherClassesPage />)

    const assignButtons = screen.getAllByRole("button", { name: "Giao bài" })
    fireEvent.click(assignButtons[0])

    const dialog = screen.getByTestId("assign-dialog")
    expect(dialog.getAttribute("data-initial-class-id")).toBe("class-1")

    fireEvent.click(screen.getByRole("button", { name: "Đóng giao bài" }))
    expect(screen.queryByTestId("assign-dialog")).toBeNull()

    const menuButtons = screen.getAllByRole("button", { name: "Thao tác" })
    fireEvent.pointerDown(menuButtons[0])
    fireEvent.click(menuButtons[0])

    const reportLink = screen.getByRole("menuitem", { name: /Báo cáo tuần/i })
    expect(reportLink.getAttribute("href")).toBe("/teacher/classes/class-1/reports")
  })

  it("hiển thị trạng thái lỗi kèm nút 'Thử lại' gọi refetch()", () => {
    const refetchMock = vi.fn()
    vi.mocked(useClassesQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Network error"),
      refetch: refetchMock,
    } as unknown as ReturnType<typeof useClassesQuery>)

    render(<TeacherClassesPage />)

    expect(screen.getByText("Không thể tải danh sách lớp học")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(refetchMock).toHaveBeenCalledTimes(1)
  })

  it("ẩn các thao tác tạo/giao bài/sửa/xoá lớp khi giáo viên ở chế độ grader", () => {
    useAuthStore.setState({
      user: {
        id: "grader-1",
        email: "grader@example.com",
        fullName: "Trợ giảng An",
        role: "teacher",
        status: "active",
        teacherProfile: { mode: "grader" },
      } as unknown as ReturnType<typeof useAuthStore.getState>["user"],
    })
    queryStore.set("action", "create")

    render(<TeacherClassesPage />)

    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.queryByRole("button", { name: /Tạo lớp học mới/i })).toBeNull()
    expect(screen.queryByRole("button", { name: "Giao bài" })).toBeNull()
    expect(screen.getAllByRole("link", { name: "Chi tiết" }).length).toBeGreaterThan(0)
  })
})
