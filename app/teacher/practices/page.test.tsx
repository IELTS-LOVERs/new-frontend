import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import TeacherPracticesPage from "./page"
import type { ExamListItem } from "@/lib/api/types"

const mockUseExamsQuery = vi.fn()
const mockCloneMutateAsync = vi.fn()
const mockPublishExamApi = vi.fn()
const mockCloseExamApi = vi.fn()
const mockReopenExamApi = vi.fn()
const mockInvalidateQueries = vi.fn()
const mockQueryStates = new Map<string, string | number>()

function makeParser<T extends string | number>(defaultValue: T) {
  return {
    defaultValue,
    withOptions: () => makeParser(defaultValue),
  }
}

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (def: string) => makeParser(def),
  },
  parseAsInteger: {
    withDefault: (def: number) => makeParser(def),
  },
  useQueryState: (key: string, parser: { defaultValue: string | number }) => {
    const [val, setVal] = React.useState(
      mockQueryStates.get(key) ?? parser.defaultValue
    )
    return [
      val,
      (next: string | number | null) => {
        const resolved = next === null ? parser.defaultValue : next
        mockQueryStates.set(key, resolved)
        setVal(resolved)
      },
    ]
  },
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({
    invalidateQueries: mockInvalidateQueries,
  }),
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}))

vi.mock("@/stores/auth.store", () => ({
  useAuthStore: (selector: (s: { user: { role: string } }) => unknown) =>
    selector({ user: { role: "teacher" } }),
}))

vi.mock("@/hooks/use-exams", () => ({
  useExamsQuery: (...args: unknown[]) => mockUseExamsQuery(...args),
  useCloneExamMutation: () => ({
    mutateAsync: mockCloneMutateAsync,
    isPending: false,
  }),
}))

vi.mock("@/lib/api/exams", () => ({
  publishExamApi: (...args: unknown[]) => mockPublishExamApi(...args),
  closeExamApi: (...args: unknown[]) => mockCloseExamApi(...args),
  reopenExamApi: (...args: unknown[]) => mockReopenExamApi(...args),
}))

vi.mock("@/components/shared/delete-exam-dialog", () => ({
  DeleteExamDialog: () => null,
}))

vi.mock("@/components/shared/edit-exam-button", () => ({
  EditExamButton: () => <button type="button">Chỉnh sửa</button>,
}))

vi.mock("@/features/exams/components/exam-curriculum-dialog", () => ({
  ExamCurriculumDialog: ({
    open,
    examId,
    examTitle,
  }: {
    open: boolean
    examId: string
    examTitle?: string
  }) =>
    open ? (
      <div role="dialog">
        CurriculumDialog:{examId}:{examTitle}
      </div>
    ) : null,
}))

const SelectContext = React.createContext<{
  value?: string
  onValueChange?: (v: string) => void
}>({})

vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: {
    value?: string
    onValueChange?: (v: string) => void
    children: React.ReactNode
  }) => (
    <SelectContext.Provider value={{ value, onValueChange }}>
      <div>{children}</div>
    </SelectContext.Provider>
  ),
  SelectTrigger: ({
    children,
    "aria-label": ariaLabel,
  }: {
    children: React.ReactNode
    "aria-label"?: string
  }) => {
    const ctx = React.useContext(SelectContext)
    return (
      <div data-testid={`trigger-${ariaLabel ?? "select"}`} data-value={ctx.value}>
        {children}
      </div>
    )
  },
  SelectValue: ({ placeholder }: { placeholder?: string }) => <span>{placeholder}</span>,
  SelectContent: ({ children }: { children: React.ReactNode }) => {
    const ctx = React.useContext(SelectContext)
    return (
      <select
        aria-label="select-mock"
        value={ctx.value}
        onChange={(e) => ctx.onValueChange?.(e.target.value)}
      >
        {children}
      </select>
    )
  },
  SelectItem: ({ value, children }: { value: string; children: React.ReactNode }) => (
    <option value={value}>{children}</option>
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

const TabsContext = React.createContext<{
  value?: string
  onValueChange?: (v: string) => void
}>({})

vi.mock("@/components/ui/tabs", () => ({
  Tabs: ({
    value,
    onValueChange,
    children,
  }: {
    value?: string
    onValueChange?: (v: string) => void
    children: React.ReactNode
  }) => (
    <TabsContext.Provider value={{ value, onValueChange }}>
      <div>{children}</div>
    </TabsContext.Provider>
  ),
  TabsList: ({ children }: { children: React.ReactNode }) => (
    <div role="tablist">{children}</div>
  ),
  TabsTrigger: ({
    value,
    children,
  }: {
    value: string
    children: React.ReactNode
  }) => {
    const ctx = React.useContext(TabsContext)
    return (
      <button
        type="button"
        role="tab"
        aria-selected={ctx.value === value}
        onClick={() => ctx.onValueChange?.(value)}
      >
        {children}
      </button>
    )
  },
}))

function makePracticeItem(overrides: Partial<ExamListItem> = {}): ExamListItem {
  return {
    id: "prac-1",
    title: "Cam 18 Test 1 Passage 1",
    durationMinutes: 20,
    status: "draft",
    kind: "practice",
    skills: ["reading"],
    curriculum: { collectionName: "Cam 18", testNumber: 1, part: 1 },
    createdAt: "2026-11-20T00:00:00Z",
    attemptsCount: 0,
    ...overrides,
  }
}

describe("TeacherPracticesPage (/teacher/practices)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockQueryStates.clear()
    mockCloneMutateAsync.mockResolvedValue({ id: "cloned-1" })
    mockPublishExamApi.mockResolvedValue({ id: "prac-1", status: "published" })
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [makePracticeItem()],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      },
      refetch: vi.fn(),
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("hiển thị breadcrumb, TeacherAuthoringNav và nút 'Quản lý cây bộ đề'", () => {
    render(<TeacherPracticesPage />)

    expect(screen.getByRole("link", { name: "Tổng quan" }).getAttribute("href")).toBe(
      "/teacher"
    )
    expect(screen.getByRole("link", { name: /Kho đề thi/i }).getAttribute("href")).toBe(
      "/teacher/exams"
    )
    expect(
      screen.getByRole("link", { name: /Quản lý cây bộ đề/i }).getAttribute("href")
    ).toBe("/teacher/collections")
    expect(
      screen.getByRole("link", { name: /Tạo bài luyện tập mới/i }).getAttribute("href")
    ).toBe("/teacher/exams/new?kind=practice")
  })

  it("hiển thị trạng thái lỗi kèm nút 'Thử lại' gọi refetch", () => {
    const refetch = vi.fn()
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("Network error"),
      data: undefined,
      refetch,
    })

    render(<TeacherPracticesPage />)

    expect(screen.getByText("Không tải được danh sách bài luyện tập")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it("phân biệt empty state mặc định vs empty state khi đang lọc (kèm nút Xoá bộ lọc)", () => {
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [], meta: { page: 1, limit: 20, total: 0, totalPages: 1 } },
      refetch: vi.fn(),
    })

    render(<TeacherPracticesPage />)
    expect(screen.getByText("Chưa có bài luyện tập nào")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Tạo bài luyện tập ngay/i })).toBeTruthy()

    // Đổi sang tab Listening -> hasActiveFilters = true -> empty state lọc
    fireEvent.click(screen.getByRole("button", { name: "Listening" }))
    expect(screen.getByText("Không tìm thấy bài luyện tập phù hợp")).toBeTruthy()

    const clearBtns = screen.getAllByRole("button", { name: "Xoá bộ lọc" })
    fireEvent.click(clearBtns[clearBtns.length - 1])
    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ skill: "reading", kind: "practice" }),
      true
    )
  })

  it("hỗ trợ gom nhóm theo bộ đề, mở 'Xếp vị trí Bộ đề (Metadata)' và nhân bản/xuất bản", async () => {
    render(<TeacherPracticesPage />)

    // Bật hiển thị theo nhóm bộ đề
    fireEvent.click(screen.getByRole("button", { name: /Hiển thị theo nhóm bộ đề/i }))
    expect(screen.getByText("1 bài")).toBeTruthy()

    // Mở ExamCurriculumDialog với đúng item
    fireEvent.click(
      screen.getByRole("button", { name: "Xếp vị trí Bộ đề (Metadata)" })
    )
    expect(screen.getByRole("dialog").textContent).toContain(
      "CurriculumDialog:prac-1:Cam 18 Test 1 Passage 1"
    )

    // Nhân bản & xuất bản
    fireEvent.click(screen.getByRole("button", { name: "Nhân bản bài này" }))
    await waitFor(() => {
      expect(mockCloneMutateAsync).toHaveBeenCalledWith("prac-1")
    })

    fireEvent.click(screen.getByRole("button", { name: "Xuất bản ngay" }))
    await waitFor(() => {
      expect(mockPublishExamApi).toHaveBeenCalledWith("prac-1")
    })
  })

  it("hỗ trợ lọc theo tab trạng thái, nhóm bộ đề (group) và sắp xếp (sort)", () => {
    render(<TeacherPracticesPage />)

    fireEvent.click(screen.getByRole("tab", { name: "Đã xuất bản" }))
    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: "published",
        kind: "practice",
        page: 1,
      }),
      true
    )

    const selects = screen.getAllByLabelText("select-mock")
    const groupSelect = selects[0]
    const sortSelect = selects[1]

    fireEvent.change(groupSelect, { target: { value: "Cambridge" } })
    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        collectionName: "Cambridge",
        page: 1,
      }),
      true
    )

    fireEvent.change(sortSelect, { target: { value: "title_asc" } })
    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({
        sort: "title_asc",
        page: 1,
      }),
      true
    )
  })

  it("chuẩn hoá tham số URL không hợp lệ (skill, status, sort, page) trước khi gọi useExamsQuery", () => {
    mockQueryStates.set("skill", "speaking")
    mockQueryStates.set("status", "unknown")
    mockQueryStates.set("sort", "bogus")
    mockQueryStates.set("page", 0)

    render(<TeacherPracticesPage />)

    expect(mockUseExamsQuery).toHaveBeenCalledWith(
      {
        status: undefined,
        kind: "practice",
        skill: "reading",
        collectionName: undefined,
        search: undefined,
        sort: "date_desc",
        page: 1,
        limit: 20,
      },
      true
    )
    expect(screen.getByRole("tab", { name: "Tất cả" }).getAttribute("aria-selected")).toBe("true")
  })

  it("hiển thị nút 'Xoá bộ lọc' bên cạnh 'Thử lại' trên thẻ lỗi khi đang có bộ lọc", async () => {
    mockQueryStates.set("status", "closed")
    const refetch = vi.fn()
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("Network error"),
      data: undefined,
      refetch,
    })

    render(<TeacherPracticesPage />)

    expect(screen.getByRole("button", { name: /Thử lại/i })).toBeTruthy()
    const clearButtons = screen.getAllByRole("button", { name: "Xoá bộ lọc" })
    expect(clearButtons.length).toBeGreaterThanOrEqual(2)

    fireEvent.click(clearButtons[clearButtons.length - 1])
    await waitFor(() => {
      expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
        {
          status: undefined,
          kind: "practice",
          skill: "reading",
          collectionName: undefined,
          search: undefined,
          sort: "date_desc",
          page: 1,
          limit: 20,
        },
        true
      )
    })
  })
})
