import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { WritingStudio } from "./writing-studio"
import type { CandidateSection } from "@/lib/api/types"

const mockIsMobile = vi.fn(() => false)

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockIsMobile(),
}))

vi.mock("@/features/dictionary/components/dictionary-search-box", () => ({
  DictionarySearchBox: () => <div data-testid="mock-dict-box">Từ điển mock</div>,
}))

vi.mock("@/lib/api/attempts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/attempts")>()
  return {
    ...actual,
    upsertWritingOutlineApi: vi.fn().mockResolvedValue({
      outline: {
        questionId: "507f1f77bcf86cd799439011",
        task: 1,
        task1: {},
        updatedAt: new Date().toISOString(),
      },
    }),
  }
})

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

function mockMatchMedia(matchesDesktopXl: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("max-width")
        ? false
        : query.includes("1280px")
          ? matchesDesktopXl
          : true,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

const sectionWithSampleAndCollocations: CandidateSection = {
  id: "sec-w",
  skill: "writing",
  part: 1,
  title: "Writing",
  questionGroups: [
    {
      id: "grp-1",
      groupType: "writing_task_1",
      instructions: "Summarise the chart.",
      config: {
        writingTaskType: "rare",
        sampleVisibility: "during_practice",
        sampleAnswer: "Sample answer text here.",
      },
      questions: [
        {
          id: "507f1f77bcf86cd799439011",
          questionNumber: 1,
          prompt: "Describe the rare diagram.",
        },
      ],
    },
  ],
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe("WritingStudio", () => {
  beforeEach(() => {
    mockIsMobile.mockReturnValue(false)
    mockMatchMedia(true)
  })

  afterEach(() => {
    cleanup()
  })

  it("hiển thị layout 3 cột ở desktop >= 1280px, Sample toggle khi during_practice và chèn collocation vào con trỏ không qua clipboard", () => {
    function Harness() {
      const [answers, setAnswers] = React.useState<
        Record<string, { value: string; updatedAt: number; dirty: boolean }>
      >({})
      return (
        <WritingStudio
          attemptId="att-1"
          examId="exam-1"
          section={sectionWithSampleAndCollocations}
          answers={answers}
          writingTask="task1"
          onSwitchTask={vi.fn()}
          onAnswer={(qid, value) =>
            setAnswers((prev) => ({
              ...prev,
              [qid]: { value, updatedAt: Date.now(), dirty: true },
            }))
          }
          writingSupport={{
            collocations: [
              {
                id: "col-1",
                phrase: "witness a sharp surge",
                meaningVi: "chứng kiến sự tăng mạnh",
                topic: "Trends",
              },
            ],
          }}
          writingDiscipline={{ blockClipboard: true }}
        />
      )
    }

    renderWithQuery(<Harness />)

    // 3 cột: Trái (Đề + Bài mẫu), Giữa (Bài viết / Dàn ý), Phải (Công cụ: Từ điển / Collocations / Sổ tay)
    expect(screen.getByText("Rare questions")).toBeTruthy()
    expect(screen.getByRole("switch", { name: /Xem bài mẫu/i })).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Từ điển" })).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Collocations" })).toBeTruthy()
    expect(screen.getByRole("tab", { name: "Sổ tay" })).toBeTruthy()

    // Bật Xem bài mẫu → hiện cảnh báo nhẹ & nội dung bài mẫu
    fireEvent.click(screen.getByRole("switch", { name: /Xem bài mẫu/i }))
    expect(screen.getByText(/Đọc bài mẫu trước khi viết sẽ giảm hiệu quả luyện tập/i)).toBeTruthy()
    expect(screen.getByText("Sample answer text here.")).toBeTruthy()

    // Chọn tab Collocations → bấm Chèn → chèn thẳng vào ô viết
    const colTab = screen.getByRole("tab", { name: "Collocations" })
    fireEvent.mouseDown(colTab)
    fireEvent.click(colTab)
    const editor = screen.getByPlaceholderText(/Bắt đầu gõ bài viết Task 1/) as HTMLTextAreaElement
    fireEvent.change(editor, { target: { value: "The chart " } })
    editor.setSelectionRange(10, 10)
    fireEvent.select(editor)
    fireEvent.click(screen.getByRole("button", { name: /Chèn/i }))
    expect(editor.value).toBe("The chart witness a sharp surge")

    // Chặn paste trong vùng editor
    const pasteEvent = new Event("paste", { cancelable: true, bubbles: true })
    editor.dispatchEvent(pasteEvent)
    expect(pasteEvent.defaultPrevented).toBe(true)
  })

  it("thu cột phải thành nút 'Công cụ' mở Sheet ở viewport tablet 1024-1279px và ẩn tab Collocations khi rỗng", () => {
    mockMatchMedia(false)

    renderWithQuery(
      <WritingStudio
        attemptId="att-2"
        examId="exam-1"
        section={sectionWithSampleAndCollocations}
        answers={{}}
        writingTask="task1"
        onSwitchTask={vi.fn()}
        onAnswer={vi.fn()}
        writingSupport={{ collocations: [] }}
      />
    )

    // Không render cột phải inline; hiển thị nút "Công cụ"
    expect(screen.queryByTestId("mock-dict-box")).toBeNull()
    const toolsBtn = screen.getByRole("button", { name: /Công cụ/i })
    fireEvent.click(toolsBtn)

    // Sheet mở ra chứa Từ điển & Sổ tay, ẩn Collocations
    expect(screen.getByTestId("mock-dict-box")).toBeTruthy()
    expect(screen.queryByRole("tab", { name: "Collocations" })).toBeNull()
  })
})
