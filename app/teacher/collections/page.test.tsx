import * as React from "react"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import CollectionsManagementPage from "./page"
import type { CollectionDetailResponse, CollectionTreeNode } from "@/lib/api/types"

const mockReplace = vi.fn()
const mockUseCollectionTreeQuery = vi.fn()
const mockUseCollectionDetailQuery = vi.fn()
const mockUseExamsQuery = vi.fn()
let mockUrlColId: string | null = null

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => ({
    get: (key: string) => (key === "c" ? mockUrlColId : null),
  }),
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

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock("@dnd-kit/core", () => ({
  DndContext: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  KeyboardSensor: vi.fn(),
  PointerSensor: vi.fn(),
  closestCenter: vi.fn(),
  useSensor: vi.fn(),
  useSensors: () => [],
}))

vi.mock("@dnd-kit/sortable", () => ({
  SortableContext: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  sortableKeyboardCoordinates: vi.fn(),
  verticalListSortingStrategy: vi.fn(),
  useSortable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: vi.fn(),
    transform: null,
    transition: undefined,
    isDragging: false,
  }),
}))

vi.mock("@dnd-kit/utilities", () => ({
  CSS: { Transform: { toString: () => undefined } },
}))

vi.mock("@/hooks/use-collections", () => ({
  useCollectionTreeQuery: () => mockUseCollectionTreeQuery(),
  useCollectionDetailQuery: (...args: unknown[]) =>
    mockUseCollectionDetailQuery(...args),
  useCreateCollectionMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateCollectionMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteCollectionMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useAddExamsToCollectionMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useReorderExamsMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateExamInCollectionMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRemoveExamFromCollectionMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useMoveExamsBetweenCollectionsMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))

vi.mock("@/hooks/use-exams", () => ({
  useExamsQuery: (...args: unknown[]) => mockUseExamsQuery(...args),
}))

vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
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

vi.mock("@/components/ui/select", () => {
  const SelectTrigger = ({ children }: { children?: React.ReactNode }) => <>{children}</>
  const SelectValue = () => null
  const SelectContent = ({ children }: { children?: React.ReactNode }) => <>{children}</>
  const SelectGroup = ({ children }: { children?: React.ReactNode }) => <>{children}</>
  const SelectLabel = ({ children }: { children?: React.ReactNode }) => <>{children}</>
  const SelectItem = ({
    value,
    disabled,
    children,
  }: {
    value: string
    disabled?: boolean
    children: React.ReactNode
  }) => (
    <option value={value} disabled={disabled}>
      {children}
    </option>
  )

  function extractTriggerProps(nodes: React.ReactNode): {
    id?: string
    "aria-label"?: string
    disabled?: boolean
  } {
    let found: { id?: string; "aria-label"?: string; disabled?: boolean } = {}
    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement(child)) return
      const props = child.props as Record<string, unknown>
      if (child.type === SelectTrigger) {
        found = {
          id: props.id as string | undefined,
          "aria-label": props["aria-label"] as string | undefined,
          disabled: props.disabled as boolean | undefined,
        }
      } else if (props.children) {
        const nested = extractTriggerProps(props.children as React.ReactNode)
        if (nested.id || nested["aria-label"] || nested.disabled !== undefined) {
          found = nested
        }
      }
    })
    return found
  }

  function renderOptions(nodes: React.ReactNode): React.ReactNode[] {
    const out: React.ReactNode[] = []
    React.Children.forEach(nodes, (child, idx) => {
      if (!React.isValidElement(child)) return
      const props = child.props as Record<string, unknown>
      if (child.type === SelectItem) {
        out.push(
          <option
            key={(props.value as string) ?? idx}
            value={props.value as string}
            disabled={Boolean(props.disabled)}
          >
            {props.children as React.ReactNode}
          </option>
        )
      } else if (props.children) {
        out.push(...renderOptions(props.children as React.ReactNode))
      }
    })
    return out
  }

  return {
    Select: ({
      value,
      onValueChange,
      disabled,
      children,
    }: {
      value?: string
      onValueChange?: (val: string) => void
      disabled?: boolean
      children: React.ReactNode
    }) => {
      const trigger = extractTriggerProps(children)
      return (
        <select
          id={trigger.id}
          aria-label={trigger["aria-label"]}
          disabled={disabled ?? trigger.disabled}
          value={value ?? ""}
          onChange={(e) => onValueChange?.(e.target.value)}
        >
          {renderOptions(children)}
        </select>
      )
    },
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectGroup,
    SelectLabel,
    SelectItem,
  }
})

const TREE_SAMPLE: CollectionTreeNode[] = [
  {
    _id: "col-root-1",
    name: "Cambridge",
    orderIndex: 0,
    examCount: 2,
    directExamCount: 0,
    readingCount: 2,
    listeningCount: 0,
    writingCount: 0,
    children: [
      {
        _id: "col-child-1",
        name: "Cam 18",
        parentId: "col-root-1",
        orderIndex: 0,
        examCount: 2,
        readingCount: 2,
        listeningCount: 0,
        writingCount: 0,
      },
    ],
  },
]

const DETAIL_SAMPLE: CollectionDetailResponse = {
  collection: {
    _id: "col-child-1",
    name: "Cam 18",
    parentId: "col-root-1",
    orderIndex: 0,
    createdBy: "teacher-1",
    createdAt: "2026-11-20T00:00:00Z",
    updatedAt: "2026-11-20T00:00:00Z",
  },
  exams: [
    {
      _id: "ex-practice-1",
      title: "Cam 18 Test 1 Passage 1",
      kind: "practice",
      scoringMode: "raw",
      status: "published",
      durationMinutes: 20,
      sections: [{ _id: "s1", skill: "reading", part: 1 }],
      curriculum: { collectionName: "Cam 18", testNumber: 1, part: 1, orderIndex: 0 },
      createdAt: "2026-11-20T00:00:00Z",
      updatedAt: "2026-11-20T00:00:00Z",
    },
    {
      _id: "ex-mock-1",
      title: "Cam 18 Full Mock Test 1",
      kind: "mock",
      scoringMode: "band",
      status: "draft",
      durationMinutes: 165,
      sections: [{ _id: "s2", skill: "listening", part: 1 }],
      curriculum: { collectionName: "Cam 18", testNumber: 1, part: 2, orderIndex: 1 },
      createdAt: "2026-11-20T00:00:00Z",
      updatedAt: "2026-11-20T00:00:00Z",
    },
  ],
}

describe("CollectionsManagementPage (/teacher/collections)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUrlColId = "col-child-1"
    mockUseCollectionTreeQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: TREE_SAMPLE,
      refetch: vi.fn(),
    })
    mockUseCollectionDetailQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: DETAIL_SAMPLE,
      refetch: vi.fn(),
    })
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "ex-add-1",
            title: "Vol 5 Passage 2",
            kind: "practice",
            status: "published",
            durationMinutes: 20,
            skills: ["reading"],
            createdAt: "2026-11-20T00:00:00Z",
          },
        ],
      },
      refetch: vi.fn(),
    })
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("loại bỏ double padding (p-4 sm:p-6) ở root container, hiển thị breadcrumbs + TeacherAuthoringNav", () => {
    const { container } = render(<CollectionsManagementPage />)
    const rootDiv = container.firstElementChild as HTMLElement
    expect(rootDiv.className).not.toContain("p-4")
    expect(rootDiv.className).not.toContain("sm:p-6")

    expect(screen.getByRole("link", { name: "Tổng quan" }).getAttribute("href")).toBe(
      "/teacher"
    )
    expect(screen.getByRole("link", { name: /Kho đề thi/i }).getAttribute("href")).toBe(
      "/teacher/exams"
    )
    expect(screen.getByRole("link", { name: /Bài luyện tập/i }).getAttribute("href")).toBe(
      "/teacher/practices"
    )
    expect(screen.getByRole("button", { name: /Tạo bộ đề gốc/i })).toBeTruthy()
  })

  it("đọc ?c= từ URL để tải chi tiết bộ đề và gọi router.replace khi chọn node khác", () => {
    render(<CollectionsManagementPage />)

    expect(mockUseCollectionDetailQuery).toHaveBeenCalledWith("col-child-1", true)

    fireEvent.click(screen.getAllByText("Cambridge")[0])
    expect(mockReplace).toHaveBeenCalledWith("/teacher/collections?c=col-root-1")
  })

  it("hỗ trợ tìm kiếm rỗng trên cây bộ đề với nút 'Xoá tìm kiếm'", () => {
    render(<CollectionsManagementPage />)

    const searchInput = screen.getAllByPlaceholderText("Tìm bộ đề...")[0]
    fireEvent.change(searchInput, { target: { value: "KhongTonTai" } })

    expect(screen.getAllByText("Không tìm thấy bộ đề khớp từ khoá.").length).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByRole("button", { name: "Xoá tìm kiếm" })[0])
    expect(screen.getAllByText("Cam 18").length).toBeGreaterThan(0)
  })

  it("hiển thị badge Đề thi / Luyện tập và link chi tiết/soạn đề trên SortableExamRow", () => {
    render(<CollectionsManagementPage />)

    expect(screen.getByText("Luyện tập")).toBeTruthy()
    expect(screen.getByText("Đề thi")).toBeTruthy()

    const practiceLink = screen.getByRole("link", { name: "Cam 18 Test 1 Passage 1" })
    expect(practiceLink.getAttribute("href")).toBe("/teacher/exams/ex-practice-1")

    const draftMockLink = screen.getByRole("link", { name: "Cam 18 Full Mock Test 1" })
    expect(draftMockLink.getAttribute("href")).toBe("/teacher/exams/ex-mock-1/edit")
  })

  it("AddExamsDialog lọc theo kind (all | mock | practice) và hiển thị badge loại học liệu", () => {
    render(<CollectionsManagementPage />)

    fireEvent.click(screen.getByRole("button", { name: /Thêm đề vào bộ/i }))
    expect(screen.getByRole("dialog")).toBeTruthy()
    expect(screen.getByText("Vol 5 Passage 2")).toBeTruthy()

    const kindFilter = screen.getByLabelText("Lọc loại học liệu")
    fireEvent.change(kindFilter, { target: { value: "practice" } })

    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: "practice", limit: 100 }),
      true
    )
  })

  it("AddExamsDialog xoá các đề đã chọn và bộ lọc khi đóng rồi mở lại, đồng thời debounce tìm kiếm 300ms", () => {
    vi.useFakeTimers()
    render(<CollectionsManagementPage />)

    // Mở lần 1: chọn đề, đổi bộ lọc và gõ tìm kiếm (debounce 300ms)
    fireEvent.click(screen.getByRole("button", { name: /Thêm đề vào bộ/i }))
    fireEvent.click(screen.getByText("Vol 5 Passage 2"))
    expect(screen.getByText((_, el) => el?.textContent === "Đã chọn: 1 đề thi")).toBeTruthy()

    fireEvent.change(screen.getByLabelText("Lọc loại học liệu"), {
      target: { value: "practice" },
    })

    const searchInput = screen.getByPlaceholderText("Tìm đề trong kho...")
    fireEvent.change(searchInput, { target: { value: "Vol 5" } })
    expect(mockUseExamsQuery).not.toHaveBeenLastCalledWith(
      expect.objectContaining({ search: "Vol 5" }),
      true
    )

    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: "practice", search: "Vol 5", limit: 100 }),
      true
    )

    // Đóng không lưu rồi mở lại -> reset chọn + bộ lọc
    fireEvent.click(screen.getByRole("button", { name: "Huỷ" }))
    fireEvent.click(screen.getByRole("button", { name: /Thêm đề vào bộ/i }))

    expect(screen.getByText((_, el) => el?.textContent === "Đã chọn: 0 đề thi")).toBeTruthy()
    expect(
      (screen.getByLabelText("Lọc loại học liệu") as HTMLSelectElement).value
    ).toBe("all")
    expect(
      (screen.getByPlaceholderText("Tìm đề trong kho...") as HTMLInputElement).value
    ).toBe("")
    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      {
        limit: 100,
        kind: undefined,
        search: undefined,
        skill: undefined,
      },
      true
    )
  })
})
