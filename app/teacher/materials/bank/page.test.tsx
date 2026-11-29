import * as React from "react"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import type { MediaListItem } from "@/lib/api/media"
import type { BankQuestionGroup, RichDoc } from "@/lib/api/types"
import TeacherMaterialsBankPage from "./page"

const mockUseQuestionsQuery = vi.fn()
const mockDeleteQuestionMutateAsync = vi.fn()
const mockCreateQuestionMutateAsync = vi.fn()
const mockUpdateQuestionMutateAsync = vi.fn()
const mockUseMediaQuery = vi.fn()
const mockPresignMutateAsync = vi.fn()
const mockConfirmMutateAsync = vi.fn()
const mockDeleteMediaMutateAsync = vi.fn()
const mockUploadWithProgress = vi.fn()
const mockUseMaterialsSummaryQuery = vi.fn()
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()
const mockQueryStates = new Map<string, string | number>()

let mockGroups: BankQuestionGroup[] = []
let mockMediaItems: MediaListItem[] = []
let mockDeleteIsPending = false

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

vi.mock("next/dynamic", () => ({
  default: () =>
    function MockBankGroupForm() {
      return <div data-testid="bank-group-form" />
    },
}))

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({
    invalidateQueries: vi.fn(),
  }),
}))

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
}))

vi.mock("@/hooks/use-dashboard", () => ({
  useMaterialsSummaryQuery: () => mockUseMaterialsSummaryQuery(),
}))

vi.mock("@/hooks/use-questions", () => ({
  useQuestionsQuery: (...args: unknown[]) => mockUseQuestionsQuery(...args),
  useCreateQuestionMutation: () => ({
    mutateAsync: mockCreateQuestionMutateAsync,
    isPending: false,
  }),
  useUpdateQuestionMutation: () => ({
    mutateAsync: mockUpdateQuestionMutateAsync,
    isPending: false,
  }),
  useDeleteQuestionMutation: () => ({
    mutateAsync: mockDeleteQuestionMutateAsync,
    isPending: mockDeleteIsPending,
  }),
}))

vi.mock("@/hooks/use-media", () => ({
  useMediaQuery: (...args: unknown[]) => mockUseMediaQuery(...args),
  usePresignMediaMutation: () => ({
    mutateAsync: mockPresignMutateAsync,
    isPending: false,
  }),
  useConfirmMediaMutation: () => ({
    mutateAsync: mockConfirmMutateAsync,
    isPending: false,
  }),
  useDeleteMediaMutation: () => ({
    mutateAsync: mockDeleteMediaMutateAsync,
    isPending: false,
  }),
}))

vi.mock("@/lib/media-file", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/media-file")>()
  return {
    ...actual,
    uploadWithProgress: (...args: unknown[]) => mockUploadWithProgress(...args),
  }
})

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

vi.mock("@/features/rich-text/render", () => ({
  RichDocView: ({ doc, className }: { doc: RichDoc; className?: string }) => (
    <div data-testid="rich-doc-view" className={className}>
      {JSON.stringify(doc)}
    </div>
  ),
}))

vi.mock("@/features/exam-engine/components/rich-text", () => ({
  RichText: ({ text }: { text: string }) => (
    <span data-testid="rich-text-fallback">{text}</span>
  ),
}))

vi.mock("@/components/ui/alert-dialog", () => {
  const Ctx = React.createContext<(open: boolean) => void>(() => {})
  return {
    AlertDialog: ({
      open,
      onOpenChange,
      children,
    }: {
      open: boolean
      onOpenChange?: (open: boolean) => void
      children: React.ReactNode
    }) =>
      open ? (
        <Ctx.Provider value={onOpenChange ?? (() => {})}>
          <div role="alertdialog">{children}</div>
        </Ctx.Provider>
      ) : null,
    AlertDialogContent: ({ children }: { children: React.ReactNode }) => (
      <div>{children}</div>
    ),
    AlertDialogHeader: ({ children }: { children: React.ReactNode }) => (
      <div>{children}</div>
    ),
    AlertDialogTitle: ({ children }: { children: React.ReactNode }) => (
      <h2>{children}</h2>
    ),
    AlertDialogDescription: ({ children }: { children: React.ReactNode }) => (
      <p>{children}</p>
    ),
    AlertDialogFooter: ({ children }: { children: React.ReactNode }) => (
      <div>{children}</div>
    ),
    AlertDialogCancel: ({
      children,
      disabled,
      onClick,
    }: {
      children: React.ReactNode
      disabled?: boolean
      onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
    }) => {
      const onOpenChange = React.useContext(Ctx)
      return (
        <button
          type="button"
          disabled={disabled}
          onClick={(e) => {
            onClick?.(e)
            onOpenChange(false)
          }}
        >
          {children}
        </button>
      )
    },
    AlertDialogAction: ({
      children,
      disabled,
      onClick,
    }: {
      children: React.ReactNode
      disabled?: boolean
      onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
    }) => (
      <button type="button" disabled={disabled} onClick={onClick}>
        {children}
      </button>
    ),
  }
})

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    onClick,
    disabled,
  }: {
    children: React.ReactNode
    onClick?: () => void
    disabled?: boolean
  }) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  DropdownMenuSeparator: () => <hr />,
}))

vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  SheetContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  SheetDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}))

const TabsContext = React.createContext<{
  value?: string
  onValueChange?: (v: string) => void
}>({})

vi.mock("@/components/ui/tabs", () => ({
  Tabs: ({
    value,
    defaultValue = "edit",
    onValueChange,
    children,
  }: {
    value?: string
    defaultValue?: string
    onValueChange?: (v: string) => void
    children: React.ReactNode
  }) => {
    const [local, setLocal] = React.useState(defaultValue)
    const active = value ?? local
    return (
      <TabsContext.Provider
        value={{
          value: active,
          onValueChange: (v) => {
            setLocal(v)
            onValueChange?.(v)
          },
        }}
      >
        <div>{children}</div>
      </TabsContext.Provider>
    )
  },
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
    <select
      aria-label="mock-select"
      value={value}
      onChange={(e) => onValueChange?.(e.target.value)}
    >
      {children}
    </select>
  ),
  SelectTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectValue: ({ placeholder }: { placeholder?: string }) => <>{placeholder}</>,
  SelectContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectGroup: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: React.ReactNode }) => (
    <option value={value}>{children}</option>
  ),
}))

const SAMPLE_DOC: RichDoc = {
  type: "doc",
  content: [
    { type: "paragraph", content: [{ type: "text", text: "Prompt từ RichDoc" }] },
  ],
}

const SAMPLE_INSTRUCTIONS_DOC: RichDoc = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "Hướng dẫn RichDoc dòng một" }],
    },
  ],
}

function makeGroup(overrides: Partial<BankQuestionGroup> = {}): BankQuestionGroup {
  return {
    id: "grp-1",
    skill: "reading",
    part: 1,
    groupType: "multiple_choice_single",
    instructions: "Hướng dẫn fallback",
    instructionsDoc: SAMPLE_INSTRUCTIONS_DOC,
    config: {},
    questions: [
      {
        id: "q-1",
        prompt: "Fallback prompt 1",
        promptDoc: SAMPLE_DOC,
        acceptedAnswers: ["A"],
        points: 1,
        mediaIds: [],
      },
      {
        id: "q-2",
        prompt: "Fallback prompt 2",
        promptDoc: null,
        acceptedAnswers: ["B"],
        points: 1,
        mediaIds: [],
      },
    ],
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-02T00:00:00Z",
    ...overrides,
  }
}

describe("TeacherMaterialsBankPage (/teacher/materials/bank)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockQueryStates.clear()
    mockDeleteIsPending = false
    mockGroups = [makeGroup()]
    mockMediaItems = [
      {
        id: "m-1",
        type: "audio",
        url: "https://cdn.example.com/audio.mp3",
        originalName: "listening-part1.mp3",
        mimeType: "audio/mpeg",
        size: 2048,
        status: "confirmed",
        createdAt: "2026-11-20T00:00:00Z",
      },
    ]
    mockUseMaterialsSummaryQuery.mockReturnValue({
      data: {
        examsCount: 12,
        practicesCount: 8,
        questionsCount: 25,
        collectionsCount: 4,
        mediaCount: 14,
      },
    })
    mockUseQuestionsQuery.mockImplementation(() => ({
      isLoading: false,
      isError: false,
      error: null,
      data: {
        items: mockGroups,
        meta: { total: mockGroups.length, page: 1, limit: 20, totalPages: 1 },
      },
      refetch: vi.fn(),
    }))
    mockUseMediaQuery.mockImplementation(() => ({
      isLoading: false,
      isError: false,
      error: null,
      data: {
        items: mockMediaItems,
        meta: { total: mockMediaItems.length, page: 1, limit: 20, totalPages: 1 },
      },
      refetch: vi.fn(),
    }))
    mockDeleteQuestionMutateAsync.mockResolvedValue({})
  })

  afterEach(() => {
    cleanup()
  })

  it("renders WorkspaceHeader and summary counts in Tabs", () => {
    render(<TeacherMaterialsBankPage />)

    expect(screen.getByRole("heading", { name: "Ngân hàng & Kho tệp" })).toBeTruthy()
    expect(screen.getByRole("tab", { name: /Ngân hàng câu hỏi \(25\)/ })).toBeTruthy()
    expect(
      screen.getByRole("tab", { name: /Kho âm thanh & ảnh \(14\)/ })
    ).toBeTruthy()
  })

  it("reads search & groupType aliases alongside q & type and switches scope via ToggleGroup", () => {
    mockQueryStates.set("search", "urban")
    mockQueryStates.set("groupType", "short_answer")

    render(<TeacherMaterialsBankPage />)

    expect(mockUseQuestionsQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        search: "urban",
        type: "short_answer",
        scope: "own",
      })
    )

    fireEvent.click(screen.getByRole("radio", { name: "Tất cả" }))
    expect(mockUseQuestionsQuery).toHaveBeenLastCalledWith(
      expect.objectContaining({ scope: "all" })
    )
  })

  it("handles delete confirmation, QUESTION_IN_USE error, and GroupPreview RichDoc rendering", async () => {
    mockDeleteQuestionMutateAsync.mockRejectedValueOnce(
      new ApiError(409, "QUESTION_IN_USE", "Group in use")
    )

    render(<TeacherMaterialsBankPage />)

    fireEvent.click(screen.getByRole("button", { name: "Xoá" }))
    fireEvent.click(screen.getByRole("button", { name: "Xoá nhóm câu hỏi" }))

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "Nhóm câu hỏi đang nằm trong đề đã xuất bản, không thể xoá.",
        { description: "Hãy gỡ khỏi đề trước khi xoá khỏi ngân hàng." }
      )
    })

    fireEvent.click(screen.getByRole("button", { name: "Huỷ" }))
    fireEvent.click(screen.getByRole("button", { name: "Sửa nhóm" }))
    fireEvent.click(screen.getByRole("tab", { name: "Xem như học sinh" }))

    expect(screen.getAllByTestId("rich-doc-view").length).toBeGreaterThanOrEqual(2)
  })

  it("media tab preserves SeaweedFS presign -> PUT -> confirm upload flow", async () => {
    mockQueryStates.set("tab", "media")
    mockPresignMutateAsync.mockResolvedValueOnce({
      mediaId: "media-99",
      uploadUrl: "https://seaweed.example/put/media-99",
      publicUrl: "https://seaweed.example/get/media-99",
      expiresInSeconds: 300,
    })
    mockUploadWithProgress.mockResolvedValueOnce(undefined)
    mockConfirmMutateAsync.mockResolvedValueOnce({
      id: "media-99",
      status: "confirmed",
    })

    const { container } = render(<TeacherMaterialsBankPage />)
    expect(screen.getByText("listening-part1.mp3")).toBeTruthy()

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    const audioFile = new File(["audio-bytes"], "part2.mp3", { type: "audio/mpeg" })

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [audioFile] } })
    })

    await waitFor(() => {
      expect(mockPresignMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          filename: "part2.mp3",
          mimeType: "audio/mpeg",
          type: "audio",
        })
      )
      expect(mockUploadWithProgress).toHaveBeenCalledWith(
        "https://seaweed.example/put/media-99",
        audioFile,
        "audio/mpeg",
        expect.any(Function)
      )
      expect(mockConfirmMutateAsync).toHaveBeenCalledWith("media-99")
    })
  })
})
