import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ExamImportDetail } from "@/lib/api/types"
import { ImportPreviewLayout } from "./import-preview-layout"

const mockPush = vi.fn()
const mockPatchDraft = vi.fn()
const mockCommitImport = vi.fn()
const mockRetryImport = vi.fn()
const mockDeleteImport = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}))

vi.mock("@/lib/api/exam-imports", () => ({
  patchExamImportDraftApi: (...args: unknown[]) => mockPatchDraft(...args),
  commitExamImportApi: (...args: unknown[]) => mockCommitImport(...args),
  retryExamImportApi: (...args: unknown[]) => mockRetryImport(...args),
  deleteExamImportApi: (...args: unknown[]) => mockDeleteImport(...args),
}))

vi.mock("@/features/rich-text/feature-flag", () => ({
  RICH_EDITOR_ENABLED: false,
}))

vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  SheetDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}))

vi.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ open, children }: { open?: boolean; children: React.ReactNode }) =>
    open ? <div role="alertdialog">{children}</div> : null,
  AlertDialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  AlertDialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogCancel: ({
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
  AlertDialogAction: ({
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
  }) => <div aria-label={ariaLabel}>{children}</div>
  const SelectValue = ({ placeholder }: { placeholder?: string }) => <span>{placeholder}</span>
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

function renderWithQuery(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  )
}

function makeReadyDetail(): ExamImportDetail {
  return {
    id: "job-1",
    status: "ready",
    sourceType: "docx",
    source: { originalName: "cam18.docx", size: 24000 },
    hints: { kind: "practice", skill: "reading" },
    attemptCount: 0,
    warnings: [
      {
        path: "sections.1.questionGroups.0.questions.0",
        code: "missing_answer",
        message: "Câu 2 chưa có đáp án đúng.",
      },
    ],
    draft: {
      title: "Cambridge 18 Reading Test 1",
      kind: "practice",
      durationMinutes: 60,
      sections: [
        {
          skill: "reading",
          part: 1,
          title: "Passage 1",
          passageText: "Passage one content",
          questionGroups: [
            {
              groupType: "true_false_not_given",
              instructions: "Write TRUE, FALSE or NOT GIVEN.",
              config: {
                options: [
                  { id: "TRUE", text: "TRUE" },
                  { id: "FALSE", text: "FALSE" },
                  { id: "NOT GIVEN", text: "NOT GIVEN" },
                ],
              },
              questions: [
                {
                  questionNumber: 1,
                  prompt: "Urban farms save water.",
                  acceptedAnswers: ["TRUE"],
                  points: 1,
                  explanation: "Đoạn 1 xác nhận điều này.",
                },
              ],
            },
          ],
        },
        {
          skill: "listening",
          part: 1,
          title: "Listening Part 1",
          questionGroups: [
            {
              groupType: "short_answer",
              instructions: "Answer in NO MORE THAN TWO WORDS.",
              config: { maxWords: 2 },
              questions: [
                {
                  questionNumber: 1,
                  prompt: "Where is the museum located?",
                  acceptedAnswers: [],
                  points: 1,
                  explanation: "",
                },
              ],
            },
          ],
        },
      ],
    },
    createdAt: "2026-12-07T10:00:00.000Z",
    updatedAt: "2026-12-07T10:01:00.000Z",
  }
}

describe("ImportPreviewLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPatchDraft.mockResolvedValue({
      draft: makeReadyDetail().draft,
      warnings: [],
    })
    mockCommitImport.mockResolvedValue({ examId: "exam-999" })
    mockRetryImport.mockResolvedValue({
      id: "job-1",
      status: "uploaded",
      aiJobId: "ai-2",
      attemptCount: 1,
    })
    mockDeleteImport.mockResolvedValue({ deleted: true })
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("clicks a warning in ImportWarningsPanel and focuses the target section & group", () => {
    renderWithQuery(<ImportPreviewLayout job={makeReadyDetail()} onJobUpdated={vi.fn()} />)

    // Initially section 0 (Passage 1) is visible
    expect(screen.getByDisplayValue("Urban farms save water.")).toBeTruthy()

    // Click warning pointing to sections.1.questionGroups.0.questions.0
    fireEvent.click(screen.getByRole("button", { name: /Câu 2 chưa có đáp án đúng/i }))

    // Switches active section to section 1 (Listening Part 1)
    expect(screen.getByDisplayValue("Where is the museum located?")).toBeTruthy()
  })

  it("debounces PATCH /draft by 1.5s when editing explanation or title and guards beforeunload while dirty", async () => {
    vi.useFakeTimers()
    renderWithQuery(<ImportPreviewLayout job={makeReadyDetail()} onJobUpdated={vi.fn()} />)

    const explanationField = screen.getByPlaceholderText("Giải thích đáp án (tùy chọn)...")
    fireEvent.change(explanationField, {
      target: { value: "Giải thích mới đã chỉnh sửa" },
    })

    const unloadEvent = new Event("beforeunload", { cancelable: true })
    window.dispatchEvent(unloadEvent)
    expect(unloadEvent.defaultPrevented).toBe(true)

    expect(mockPatchDraft).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500)
    })

    expect(mockPatchDraft).toHaveBeenCalledTimes(1)
    expect(mockPatchDraft.mock.calls[0][0]).toBe("job-1")
    expect(
      mockPatchDraft.mock.calls[0][1].sections[0].questionGroups[0].questions[0].explanation
    ).toBe("Giải thích mới đã chỉnh sửa")
  })

  it("updates groupType via shadcn Select and includes it in debounced draft save", async () => {
    vi.useFakeTimers()
    renderWithQuery(<ImportPreviewLayout job={makeReadyDetail()} onJobUpdated={vi.fn()} />)

    const groupTypeSelect = screen.getByLabelText("select-mock")
    fireEvent.change(groupTypeSelect, { target: { value: "yes_no_not_given" } })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500)
    })

    expect(mockPatchDraft).toHaveBeenCalledTimes(1)
    expect(
      mockPatchDraft.mock.calls[0][1].sections[0].questionGroups[0].groupType
    ).toBe("yes_no_not_given")
  })

  it("commits draft via POST /commit and redirects to /teacher/exams/[examId]/edit", async () => {
    renderWithQuery(<ImportPreviewLayout job={makeReadyDetail()} onJobUpdated={vi.fn()} />)

    const commitBtn = screen.getByRole("button", { name: /Tạo đề nháp/i })
    await act(async () => {
      fireEvent.click(commitBtn)
    })

    expect(mockCommitImport).toHaveBeenCalledWith("job-1", "Cambridge 18 Reading Test 1")
    expect(mockPush).toHaveBeenCalledWith("/teacher/exams/exam-999/edit")
  })

  it("renders failed alert with Phân tích lại and remaining retry count", async () => {
    const failedJob: ExamImportDetail = {
      ...makeReadyDetail(),
      status: "failed",
      draft: undefined,
      warnings: [],
      attemptCount: 1,
      error: {
        code: "IMPORT_PARSE_FAILED",
        message: "Không đọc được file. Hãy bỏ mật khẩu hoặc xuất lại PDF.",
      },
    }

    renderWithQuery(<ImportPreviewLayout job={failedJob} onJobUpdated={vi.fn()} />)

    expect(
      screen.getByText("Không đọc được file. Hãy bỏ mật khẩu hoặc xuất lại PDF.")
    ).toBeTruthy()
    expect(screen.getByText(/Còn 2 lần thử lại/i)).toBeTruthy()

    const retryBtn = screen.getByRole("button", { name: /Phân tích lại/i })
    await act(async () => {
      fireEvent.click(retryBtn)
    })
    expect(mockRetryImport).toHaveBeenCalledWith("job-1")
  })
})
