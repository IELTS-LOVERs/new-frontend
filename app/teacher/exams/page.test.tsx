import * as React from "react"
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import TeacherExamsPage from "./page"
import type { ExamListItem } from "@/lib/api/types"

const mockUseExamsQuery = vi.fn()
const mockCloneMutateAsync = vi.fn()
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
    invalidateQueries: vi.fn(),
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
  useCloseExamMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useReopenExamMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))

vi.mock("@/components/shared/assign-dialog", () => ({
  AssignDialog: ({ open }: { open: boolean }) =>
    open ? <div role="dialog">AssignDialog</div> : null,
}))

vi.mock("@/components/shared/delete-exam-dialog", () => ({
  DeleteExamDialog: () => null,
}))

vi.mock("@/components/shared/edit-exam-button", () => ({
  EditExamButton: () => <button type="button">Chỉnh sửa</button>,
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
  SelectGroup: ({ children }: { children: React.ReactNode }) => <>{children}</>,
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

function makeExamItem(overrides: Partial<ExamListItem> = {}): ExamListItem {
  return {
    id: "exam-1",
    title: "IELTS Mock Test 01",
    durationMinutes: 165,
    status: "published",
    kind: "mock",
    skills: ["listening", "reading"],
    createdAt: "2026-11-20T00:00:00Z",
    attemptsCount: 3,
    activeAttemptsCount: 1,
    ...overrides,
  }
}

describe("TeacherExamsPage (/teacher/exams)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockQueryStates.clear()
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [makeExamItem()],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      },
      refetch: vi.fn(),
    })
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("mặc định truy vấn kind='mock' và hiển thị TeacherAuthoringNav đầy đủ", () => {
    render(<TeacherExamsPage />)

    expect(mockUseExamsQuery).toHaveBeenCalledWith({
      status: undefined,
      kind: "mock",
      skill: undefined,
      search: undefined,
      page: 1,
      limit: 20,
    })

    const nav = screen.getByRole("navigation", {
      name: "Phân hệ biên soạn học liệu",
    })
    expect(within(nav).getByRole("link", { name: /Kho đề thi/i }).getAttribute("href")).toBe(
      "/teacher/exams"
    )
    expect(within(nav).getByRole("link", { name: /Bài luyện tập/i }).getAttribute("href")).toBe(
      "/teacher/practices"
    )
    expect(within(nav).getByRole("link", { name: /^Bộ đề/i }).getAttribute("href")).toBe(
      "/teacher/collections"
    )
    const questionLinks = screen.getAllByRole("link", {
      name: /Ngân hàng câu hỏi/i,
    })
    expect(questionLinks.length).toBe(2)
    expect(questionLinks[0].getAttribute("href")).toBe("/teacher/questions")
  })

  it("đồng bộ bộ lọc kind, skill và search (debounce) vào useExamsQuery", async () => {
    vi.useFakeTimers()
    render(<TeacherExamsPage />)

    const selects = screen.getAllByLabelText("select-mock")
    const kindSelect = selects[0]
    const skillSelect = selects[1]

    fireEvent.change(kindSelect, { target: { value: "all" } })
    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: undefined, page: 1 })
    )

    fireEvent.change(skillSelect, { target: { value: "reading" } })
    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ skill: "reading", page: 1 })
    )

    const searchInput = screen.getByLabelText("Tìm kiếm đề thi")
    fireEvent.change(searchInput, { target: { value: "Cambridge 18" } })

    act(() => {
      vi.advanceTimersByTime(350)
    })

    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: "Cambridge 18", page: 1 })
    )
  })

  it("chặn nút 'Giao bài' trên dòng bài luyện tập đã xuất bản và giữ 'Giao bài' cho đề thi mock", () => {
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          makeExamItem({ id: "mock-1", title: "Mock 01", kind: "mock", status: "published" }),
          makeExamItem({
            id: "prac-1",
            title: "Practice Reading Passage 1",
            kind: "practice",
            status: "published",
          }),
        ],
        meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
      },
      refetch: vi.fn(),
    })

    render(<TeacherExamsPage />)

    // Chỉ có 1 nút Giao bài cho mock-1, không có cho prac-1
    const assignButtons = screen.getAllByRole("button", { name: /Giao bài/i })
    expect(assignButtons).toHaveLength(1)
    expect(screen.getByText("Luyện tập")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Xếp vào Bộ đề/i }).getAttribute("href")).toBe(
      "/teacher/collections"
    )
  })

  it("khi kind='practice' đổi CTA chính sang '/teacher/exams/new?kind=practice' và hỗ trợ xoá bộ lọc ở trạng thái rỗng", async () => {
    mockUseExamsQuery.mockImplementation((params: { kind?: string }) => ({
      isLoading: false,
      isError: false,
      data: {
        items: params.kind === "practice" ? [] : [makeExamItem()],
        meta: { page: 1, limit: 20, total: params.kind === "practice" ? 0 : 1, totalPages: 1 },
      },
      refetch: vi.fn(),
    }))

    render(<TeacherExamsPage />)

    const kindSelect = screen.getAllByLabelText("select-mock")[0]
    fireEvent.change(kindSelect, { target: { value: "practice" } })

    const primaryCta = screen.getByRole("link", { name: /Tạo bài luyện tập/i })
    expect(primaryCta.getAttribute("href")).toBe("/teacher/exams/new?kind=practice")
    expect(screen.getByText("Không tìm thấy đề phù hợp")).toBeTruthy()

    const clearButtons = screen.getAllByRole("button", { name: "Xoá bộ lọc" })
    fireEvent.click(clearButtons[clearButtons.length - 1])

    await waitFor(() => {
      expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({ kind: "mock", status: undefined, skill: undefined })
      )
    })
  })

  it("chuẩn hoá tham số URL không hợp lệ (status, page, kind, skill) trước khi gọi useExamsQuery", () => {
    mockQueryStates.set("status", "unknown")
    mockQueryStates.set("page", -1)
    mockQueryStates.set("kind", "bogus")
    mockQueryStates.set("skill", "speaking")

    render(<TeacherExamsPage />)

    expect(mockUseExamsQuery).toHaveBeenCalledWith({
      status: undefined,
      kind: "mock",
      skill: undefined,
      search: undefined,
      page: 1,
      limit: 20,
    })
    expect(screen.getByRole("tab", { name: "Tất cả" }).getAttribute("aria-selected")).toBe("true")
  })

  it("hiển thị nút 'Xoá bộ lọc' bên cạnh 'Thử lại' trên thẻ lỗi khi đang có bộ lọc", async () => {
    mockQueryStates.set("status", "draft")
    const refetch = vi.fn()
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("Server error"),
      data: undefined,
      refetch,
    })

    render(<TeacherExamsPage />)

    expect(screen.getByText("Không tải được danh sách đề thi")).toBeTruthy()
    expect(screen.getByRole("button", { name: /Thử lại/i })).toBeTruthy()
    const clearButtons = screen.getAllByRole("button", { name: "Xoá bộ lọc" })
    expect(clearButtons.length).toBeGreaterThanOrEqual(2)

    fireEvent.click(clearButtons[clearButtons.length - 1])
    await waitFor(() => {
      expect(mockUseExamsQuery).toHaveBeenLastCalledWith({
        status: undefined,
        kind: "mock",
        skill: undefined,
        search: undefined,
        page: 1,
        limit: 20,
      })
    })
  })

  it("không hiển thị 'Xoá bộ lọc' trên thẻ lỗi khi không có bộ lọc đang bật", () => {
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("Server error"),
      data: undefined,
      refetch: vi.fn(),
    })

    render(<TeacherExamsPage />)

    expect(screen.getByRole("button", { name: /Thử lại/i })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Xoá bộ lọc" })).toBeNull()
  })
})
