import * as React from "react"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import TeacherMaterialsExamsPage from "./page"
import type {
  CollectionDetailResponse,
  CollectionTreeNode,
  ExamListItem,
} from "@/lib/api/types"

const mockUseExamsQuery = vi.fn()
const mockCloneMutateAsync = vi.fn()
const mockPublishExamApi = vi.fn()
const mockCloseExamApi = vi.fn()
const mockReopenExamApi = vi.fn()
const mockUseMaterialsSummaryQuery = vi.fn()
const mockUseCollectionTreeQuery = vi.fn()
const mockUseCollectionDetailQuery = vi.fn()
const mockReplace = vi.fn()
const mockQueryStates = new Map<string, string | number>()
let mockUrlColId: string | null = "col-child-1"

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

vi.mock("next/dynamic", async () => {
  const { CollectionsPanel } = await import("./_components/collections-panel")
  return {
    default: () => CollectionsPanel,
  }
})

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => ({
    get: (key: string) => (key === "c" ? mockUrlColId : null),
  }),
  usePathname: () => "/teacher/materials/exams",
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
  useMutation: () => ({
    mutate: vi.fn(),
    mutateAsync: vi.fn(),
    isPending: false,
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

vi.mock("@/lib/feature-flags", () => ({
  ENABLE_PREMIUM_TIERS: true,
}))

vi.mock("@/hooks/use-dashboard", () => ({
  useMaterialsSummaryQuery: () => mockUseMaterialsSummaryQuery(),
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

vi.mock("@/lib/api/exams", () => ({
  publishExamApi: (...args: unknown[]) => mockPublishExamApi(...args),
  closeExamApi: (...args: unknown[]) => mockCloseExamApi(...args),
  reopenExamApi: (...args: unknown[]) => mockReopenExamApi(...args),
  cloneExamApi: vi.fn(),
  deleteExamApi: vi.fn(),
  unpublishExamApi: vi.fn(),
}))

vi.mock("@/components/layout/workspace-header", () => ({
  WorkspaceHeader: ({
    title,
    actions,
  }: {
    title: React.ReactNode
    actions?: React.ReactNode
  }) => (
    <header data-testid="workspace-header">
      <h1>{title}</h1>
      <div>{actions}</div>
    </header>
  ),
}))

vi.mock("@/components/shared/assign-dialog", () => ({
  AssignDialog: ({ open }: { open: boolean }) =>
    open ? <div role="dialog">AssignDialog</div> : null,
}))

vi.mock("@/components/shared/delete-exam-dialog", () => ({
  DeleteExamDialog: () => null,
}))

vi.mock("@/components/shared/edit-exam-button", () => ({
  EditExamButton: ({ label = "Sửa" }: { label?: string }) => (
    <button type="button">{label}</button>
  ),
}))

vi.mock("@/features/exams/components/exam-curriculum-dialog", () => ({
  ExamCurriculumDialog: ({
    open,
    examId,
  }: {
    open: boolean
    examId: string
  }) => (open ? <div role="dialog">CurriculumDialog:{examId}</div> : null),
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

const SelectContext = React.createContext<{
  value?: string
  onValueChange?: (v: string) => void
}>({})

vi.mock("@/components/ui/select", () => {
  const SelectTrigger = ({
    children,
    "aria-label": ariaLabel,
  }: {
    children?: React.ReactNode
    "aria-label"?: string
  }) => {
    const ctx = React.useContext(SelectContext)
    return (
      <div data-testid={`trigger-${ariaLabel ?? "select"}`} data-value={ctx.value}>
        {children}
      </div>
    )
  }
  const SelectValue = ({ placeholder }: { placeholder?: string }) => (
    <span>{placeholder}</span>
  )
  const SelectContent = ({ children }: { children: React.ReactNode }) => {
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
  }
  const SelectGroup = ({ children }: { children: React.ReactNode }) => <>{children}</>
  const SelectItem = ({
    value,
    children,
  }: {
    value: string
    children: React.ReactNode
  }) => <option value={value}>{children}</option>

  return {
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
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectGroup,
    SelectItem,
  }
})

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
  TabsContent: ({
    value,
    children,
  }: {
    value: string
    children: React.ReactNode
  }) => {
    const ctx = React.useContext(TabsContext)
    return ctx.value === value ? <div>{children}</div> : null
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
    isPremium: true,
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
        isPremium: true,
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
    isPremium: true,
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
  ],
}

describe("TeacherMaterialsExamsPage (/teacher/materials/exams)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockQueryStates.clear()
    mockUrlColId = "col-child-1"
    mockUseMaterialsSummaryQuery.mockReturnValue({
      data: {
        examsCount: 12,
        practicesCount: 8,
        questionsCount: 25,
        collectionsCount: 4,
        mediaCount: 14,
      },
    })
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [makeExamItem()],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      },
      refetch: vi.fn(),
    })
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
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("renders WorkspaceHeader with summary counts and does not render TeacherAuthoringNav", () => {
    render(<TeacherMaterialsExamsPage />)

    expect(screen.getByRole("heading", { name: "Đề thi & Bộ đề" })).toBeTruthy()
    expect(
      screen.queryByRole("navigation", { name: "Phân hệ biên soạn học liệu" })
    ).toBeNull()
    expect(screen.getByRole("tab", { name: /Đề thi thử \(12\)/ })).toBeTruthy()
    expect(screen.getByRole("tab", { name: /Bài luyện tập \(8\)/ })).toBeTruthy()
    expect(screen.getByRole("tab", { name: /Cây bộ đề \(4\)/ })).toBeTruthy()
  })

  it("mock tab defaults to kind='mock', shows single compact row action + '...' menu, and links collections to hub", () => {
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          makeExamItem({ id: "mock-1", kind: "mock", status: "published" }),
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

    render(<TeacherMaterialsExamsPage />)

    expect(mockUseExamsQuery).toHaveBeenCalledWith({
      status: undefined,
      kind: "mock",
      skill: undefined,
      search: undefined,
      page: 1,
      limit: 20,
    })

    expect(screen.getAllByRole("button", { name: /Giao lớp/i })).toHaveLength(1)
    expect(screen.getAllByRole("link", { name: "Sửa đề" })).toHaveLength(2)
    expect(
      screen.getByRole("link", { name: /Xếp vào Bộ đề/i }).getAttribute("href")
    ).toBe("/teacher/materials/exams?tab=collections")
  })

  it("mock tab syncs kind, skill and debounced search into useExamsQuery", () => {
    vi.useFakeTimers()
    render(<TeacherMaterialsExamsPage />)

    const selects = screen.getAllByLabelText("select-mock")
    fireEvent.change(selects[0], { target: { value: "all" } })
    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: undefined, page: 1 })
    )

    fireEvent.change(selects[1], { target: { value: "reading" } })
    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ skill: "reading", page: 1 })
    )

    fireEvent.change(screen.getByLabelText("Tìm kiếm đề thi"), {
      target: { value: "Cambridge 18" },
    })
    act(() => {
      vi.advanceTimersByTime(350)
    })
    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: "Cambridge 18", page: 1 })
    )
  })

  it("switches to practice tab, queries kind='practice', and updates CTA to /teacher/exams/new?kind=practice", async () => {
    mockQueryStates.set("tab", "practice")
    render(<TeacherMaterialsExamsPage />)

    expect(mockUseExamsQuery).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "practice", skill: "reading", page: 1 }),
      true
    )
    expect(
      screen.getByRole("link", { name: /Tạo bài luyện tập/i }).getAttribute("href")
    ).toBe("/teacher/exams/new?kind=practice")

    fireEvent.click(screen.getByRole("button", { name: "Nhân bản bài này" }))
    await waitFor(() => {
      expect(mockCloneMutateAsync).toHaveBeenCalledWith("exam-1")
    })
  })

  it("collections tab uses 'Nâng cao' copy, updates router to hub ?tab=collections&c=..., and wires hasCollection='false'", async () => {
    mockQueryStates.set("tab", "collections")
    render(<TeacherMaterialsExamsPage />)

    expect((await screen.findAllByText("Nâng cao", {}, { timeout: 5000 })).length).toBeGreaterThan(0)
    expect(screen.queryByText("PRO")).toBeNull()

    fireEvent.click(screen.getAllByText("Cambridge")[0])
    expect(mockReplace).toHaveBeenCalledWith(
      "/teacher/materials/exams?tab=collections&c=col-root-1"
    )

    fireEvent.click(screen.getByRole("button", { name: /Thêm đề vào bộ/i }))
    const unassignedCheckbox = screen.getByRole("checkbox", {
      name: /Chỉ hiện đề chưa xếp vào bộ đề nào/i,
    })
    fireEvent.click(unassignedCheckbox)

    expect(mockUseExamsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ hasCollection: "false", limit: 100 }),
      true
    )
  }, 15_000)
})
