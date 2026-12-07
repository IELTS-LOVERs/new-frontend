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
  RICH_EDITOR_ENABLED: true,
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
  AlertDialogCancel: ({ children }: { children: React.ReactNode }) => <button type="button">{children}</button>,
  AlertDialogAction: ({ children }: { children: React.ReactNode }) => <button type="button">{children}</button>,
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
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  )
}

describe("ImportGroupCard challenger probes", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockPatchDraft.mockImplementation(async (_id: string, draft: unknown) => ({
      draft,
      warnings: [],
    }))
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("switching writing_task_1 (with writingTaskType=dynamic) to writing_task_2 clears incompatible Task 1 keys and applies minWords=250", async () => {
    vi.useFakeTimers()
    const job: ExamImportDetail = {
      id: "job-w",
      status: "ready",
      sourceType: "text",
      source: { originalName: "w.txt", size: 100 },
      hints: { kind: "practice", skill: "writing" },
      warnings: [],
      attemptCount: 0,
      createdAt: "2026-12-07T10:00:00.000Z",
      updatedAt: "2026-12-07T10:00:00.000Z",
      draft: {
        title: "Writing Test",
        kind: "practice",
        durationMinutes: 60,
        sections: [
          {
            skill: "writing",
            part: 1,
            title: "Task 1",
            passageText: "The chart shows...",
            questionGroups: [
              {
                groupType: "writing_task_1",
                instructions: "",
                config: { minWords: 150, writingTaskType: "dynamic" },
                questions: [
                  {
                    questionNumber: 1,
                    prompt: "Summarise the information.",
                    acceptedAnswers: [],
                    points: 1,
                  },
                ],
              },
            ],
          },
        ],
      },
    }

    renderWithQuery(<ImportPreviewLayout job={job} onJobUpdated={vi.fn()} />)
    const select = screen.getByLabelText("select-mock")
    fireEvent.change(select, { target: { value: "writing_task_2" } })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500)
    })

    const savedGroup = mockPatchDraft.mock.calls[0][1].sections[0].questionGroups[0]
    expect(savedGroup.groupType).toBe("writing_task_2")
    expect(savedGroup.config.writingTaskType).toBeUndefined()
    expect(savedGroup.config.minWords).toBe(250)
  })

  it("switching true_false_not_given to yes_no_not_given replaces options with YES/NO/NOT GIVEN", async () => {
    vi.useFakeTimers()
    const job: ExamImportDetail = {
      id: "job-tf",
      status: "ready",
      sourceType: "text",
      source: { originalName: "tf.txt", size: 100 },
      hints: { kind: "practice", skill: "reading" },
      warnings: [],
      attemptCount: 0,
      createdAt: "2026-12-07T10:00:00.000Z",
      updatedAt: "2026-12-07T10:00:00.000Z",
      draft: {
        title: "Reading Test",
        kind: "practice",
        durationMinutes: 60,
        sections: [
          {
            skill: "reading",
            part: 1,
            title: "Passage 1",
            passageText: "Sample text",
            questionGroups: [
              {
                groupType: "true_false_not_given",
                instructions: "",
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
                    prompt: "Statement 1",
                    acceptedAnswers: ["TRUE"],
                    points: 1,
                  },
                ],
              },
            ],
          },
        ],
      },
    }

    renderWithQuery(<ImportPreviewLayout job={job} onJobUpdated={vi.fn()} />)
    const select = screen.getByLabelText("select-mock")
    fireEvent.change(select, { target: { value: "yes_no_not_given" } })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500)
    })

    const savedGroup = mockPatchDraft.mock.calls[0][1].sections[0].questionGroups[0]
    expect(savedGroup.groupType).toBe("yes_no_not_given")
    expect(savedGroup.config.options.map((o: { id: string }) => o.id)).toEqual([
      "YES",
      "NO",
      "NOT GIVEN",
    ])
  })

  it("speaking Part 1 ImportGroupCard restricts groupType selector to speaking_part_1 only", async () => {
    vi.useFakeTimers()
    const job: ExamImportDetail = {
      id: "job-sp",
      status: "ready",
      sourceType: "text",
      source: { originalName: "sp.txt", size: 100 },
      hints: { kind: "practice", skill: "speaking" },
      warnings: [],
      attemptCount: 0,
      createdAt: "2026-12-07T10:00:00.000Z",
      updatedAt: "2026-12-07T10:00:00.000Z",
      draft: {
        title: "Speaking Test",
        kind: "practice",
        durationMinutes: 15,
        sections: [
          {
            skill: "speaking",
            part: 1,
            title: "Part 1",
            questionGroups: [
              {
                groupType: "speaking_part_1",
                instructions: "",
                config: {},
                questions: [
                  {
                    questionNumber: 1,
                    prompt: "Where do you live?",
                    acceptedAnswers: [],
                    points: 1,
                  },
                ],
              },
            ],
          },
        ],
      },
    }

    renderWithQuery(<ImportPreviewLayout job={job} onJobUpdated={vi.fn()} />)
    const select = screen.getByLabelText("select-mock") as HTMLSelectElement
    const optionValues = Array.from(select.options).map((o) => o.value)
    expect(optionValues).toEqual(["speaking_part_1"])
    expect(optionValues).not.toContain("speaking_part_2")
    expect(optionValues).not.toContain("speaking_part_3")
  })
})
