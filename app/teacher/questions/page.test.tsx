import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ApiError } from "@/lib/api/client"
import type { BankQuestionGroup, RichDoc } from "@/lib/api/types"

const mockDeleteMutateAsync = vi.fn()
const mockCreateMutateAsync = vi.fn()
const mockUpdateMutateAsync = vi.fn()
const mockToastSuccess = vi.fn()
const mockToastError = vi.fn()

let mockGroups: BankQuestionGroup[] = []
let mockDeleteIsPending = false

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
  },
}))

vi.mock("next/dynamic", () => ({
  default: () => function MockBankGroupForm() {
    return <div data-testid="bank-group-form" />
  },
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (def: string) => ({ defaultValue: def }),
  },
  parseAsInteger: {
    withDefault: (def: number) => ({ defaultValue: def }),
  },
  useQueryState: (_key: string, parser?: { defaultValue?: unknown }) =>
    React.useState(parser?.defaultValue ?? ""),
}))

vi.mock("@/hooks/use-questions", () => ({
  useQuestionsQuery: () => ({
    isLoading: false,
    isError: false,
    error: null,
    data: {
      items: mockGroups,
      meta: { total: mockGroups.length, page: 1, limit: 20, totalPages: 1 },
    },
    refetch: vi.fn(),
  }),
  useCreateQuestionMutation: () => ({
    mutateAsync: mockCreateMutateAsync,
    isPending: false,
  }),
  useUpdateQuestionMutation: () => ({
    mutateAsync: mockUpdateMutateAsync,
    isPending: false,
  }),
  useDeleteQuestionMutation: () => ({
    mutateAsync: mockDeleteMutateAsync,
    isPending: mockDeleteIsPending,
  }),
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
    AlertDialogContent: ({
      children,
    }: {
      children: React.ReactNode
      onEscapeKeyDown?: (e: unknown) => void
    }) => <div>{children}</div>,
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
      variant?: string
      onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
    }) => (
      <button type="button" disabled={disabled} onClick={onClick}>
        {children}
      </button>
    ),
  }
})

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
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
    variant?: string
  }) => (
    <button type="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  ),
  DropdownMenuSeparator: () => <hr />,
}))

vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({
    open,
    children,
  }: {
    open: boolean
    onOpenChange?: (v: boolean) => void
    children: React.ReactNode
  }) => (open ? <div role="dialog">{children}</div> : null),
  SheetContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SheetHeader: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SheetTitle: ({ children }: { children: React.ReactNode }) => (
    <h2>{children}</h2>
  ),
  SheetDescription: ({ children }: { children: React.ReactNode }) => (
    <p>{children}</p>
  ),
}))

vi.mock("@/components/ui/tabs", () => {
  const TabsCtx = React.createContext<{
    value: string
    setValue: (v: string) => void
  }>({ value: "edit", setValue: () => {} })
  return {
    Tabs: ({
      defaultValue = "edit",
      children,
    }: {
      defaultValue?: string
      children: React.ReactNode
    }) => {
      const [value, setValue] = React.useState(defaultValue)
      return (
        <TabsCtx.Provider value={{ value, setValue }}>
          <div>{children}</div>
        </TabsCtx.Provider>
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
      const ctx = React.useContext(TabsCtx)
      return (
        <button type="button" role="tab" onClick={() => ctx.setValue(value)}>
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
      const ctx = React.useContext(TabsCtx)
      return ctx.value === value ? <div>{children}</div> : null
    },
  }
})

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
  SelectItem: ({
    value,
    children,
  }: {
    value: string
    children: React.ReactNode
  }) => <option value={value}>{children}</option>,
}))

import QuestionsBankPage from "./page"

const SAMPLE_DOC: RichDoc = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "Prompt từ RichDoc" }],
    },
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

describe("QuestionsBankPage", () => {
  afterEach(() => {
    cleanup()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    mockDeleteIsPending = false
    mockGroups = [makeGroup()]
    mockDeleteMutateAsync.mockResolvedValue({})
  })

  it("opens AlertDialog on Xoá, cancels without deleting, and confirms deletion", async () => {
    render(<QuestionsBankPage />)

    fireEvent.click(screen.getByRole("button", { name: "Xoá" }))
    expect(mockDeleteMutateAsync).not.toHaveBeenCalled()
    expect(screen.getByRole("alertdialog")).toBeTruthy()
    expect(screen.getByText("Xoá nhóm câu hỏi?")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Huỷ" }))
    expect(mockDeleteMutateAsync).not.toHaveBeenCalled()
    expect(screen.queryByRole("alertdialog")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Xoá" }))
    fireEvent.click(screen.getByRole("button", { name: "Xoá nhóm câu hỏi" }))

    await waitFor(() => {
      expect(mockDeleteMutateAsync).toHaveBeenCalledWith("grp-1")
    })
    expect(mockToastSuccess).toHaveBeenCalledWith("Đã xoá nhóm câu hỏi")
  })

  it("disables cancel and confirm actions while deleteMutation.isPending is true", () => {
    const { rerender } = render(<QuestionsBankPage />)

    fireEvent.click(screen.getByRole("button", { name: "Xoá" }))
    expect(screen.getByRole("alertdialog")).toBeTruthy()

    mockDeleteIsPending = true
    rerender(<QuestionsBankPage />)

    const cancelBtn = screen.getByRole("button", { name: "Huỷ" }) as HTMLButtonElement
    const confirmBtn = screen.getByRole("button", {
      name: "Đang xoá...",
    }) as HTMLButtonElement
    expect(cancelBtn.disabled).toBe(true)
    expect(confirmBtn.disabled).toBe(true)
  })

  it("shows dedicated toast for QUESTION_IN_USE and formatApiError for 5xx errors", async () => {
    mockDeleteMutateAsync.mockRejectedValueOnce(
      new ApiError(409, "QUESTION_IN_USE", "Group in use")
    )

    render(<QuestionsBankPage />)
    fireEvent.click(screen.getByRole("button", { name: "Xoá" }))
    fireEvent.click(screen.getByRole("button", { name: "Xoá nhóm câu hỏi" }))

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "Nhóm câu hỏi đang nằm trong đề đã xuất bản, không thể xoá.",
        { description: "Hãy gỡ khỏi đề trước khi xoá khỏi ngân hàng." }
      )
    })

    mockToastError.mockClear()
    mockDeleteMutateAsync.mockRejectedValueOnce(
      new ApiError(500, "INTERNAL_ERROR", "Internal SQL stack trace")
    )
    fireEvent.click(screen.getByRole("button", { name: "Xoá nhóm câu hỏi" }))

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith(
        "Máy chủ đang gặp sự cố. Vui lòng thử lại sau."
      )
    })
  })

  it("extracts instructionsDoc plain text in table and renders RichDocView/RichText outside <p> in preview", () => {
    render(<QuestionsBankPage />)

    expect(screen.getByText("Hướng dẫn RichDoc dòng một")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Sửa nhóm" }))
    fireEvent.click(screen.getByRole("tab", { name: "Xem như học sinh" }))

    const docViews = screen.getAllByTestId("rich-doc-view")
    expect(docViews.length).toBeGreaterThanOrEqual(2)
    for (const node of docViews) {
      expect(node.closest("p")).toBeNull()
    }
    const fallback = screen.getByTestId("rich-text-fallback")
    expect(fallback.textContent).toContain("Fallback prompt 2")
    expect(fallback.closest("p")).toBeNull()
  })
})
