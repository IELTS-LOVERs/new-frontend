import * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import {
  WritingSection,
  serializeWritingParagraphs,
  splitWritingParagraphs,
} from "./writing-section"
import type { CandidateSection } from "@/lib/api/types"

const mockIsMobile = vi.fn(() => false)

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockIsMobile(),
}))

const writingSection: CandidateSection = {
  id: "sec-w",
  skill: "writing",
  part: 1,
  title: "Writing",
  questionGroups: [
    {
      id: "grp-w1",
      groupType: "writing_task_1",
      instructions: "Summarise the information.",
      config: {},
      questions: [
        {
          id: "q-w1",
          questionNumber: 1,
          prompt: "Chart prompt",
        },
      ],
    },
    {
      id: "grp-w2",
      groupType: "writing_task_2",
      instructions: "Write an essay.",
      config: {},
      questions: [
        {
          id: "q-w2",
          questionNumber: 2,
          prompt: "Essay prompt",
        },
      ],
    },
  ],
}

describe("splitWritingParagraphs / serializeWritingParagraphs", () => {
  it("tách đúng 4 đoạn và không cắt mất đoạn thứ 5+", () => {
    expect(splitWritingParagraphs("")).toEqual(["", "", "", ""])
    expect(splitWritingParagraphs("\n\n\n")).toEqual(["", "", "", ""])
    expect(splitWritingParagraphs("\n\n\nIntro\n\nBody\n\n")).toEqual([
      "Intro",
      "Body",
      "",
      "",
    ])
    expect(
      splitWritingParagraphs("Intro\n\nBody 1\n\nBody 2\n\nBody 3\n\nConclusion")
    ).toEqual(["Intro", "Body 1", "Body 2", "Body 3\n\nConclusion"])
  })

  it("ghép sạch các đoạn đã nhập với \\n\\n", () => {
    expect(
      serializeWritingParagraphs(["Intro", "", "Body 2", "Conclusion"])
    ).toBe("Intro\n\nBody 2\n\nConclusion")
  })
})

describe("WritingSection", () => {
  afterEach(() => {
    cleanup()
    mockIsMobile.mockReturnValue(false)
  })

  it("hiển thị nhãn chuẩn tiếng Việt/IELTS 'Writing Task 1' / 'Writing Task 2' và hỗ trợ Khung 4 đoạn ở practice mode", () => {
    function Harness() {
      const [answers, setAnswers] = React.useState<
        Record<string, { value: string; updatedAt: number; dirty: boolean }>
      >({
        "q-w1": {
          value: "Para 1\n\nPara 2 words\n\nPara 3\n\nPara 4\n\nPara 5 extra",
          updatedAt: 1,
          dirty: true,
        },
      })
      return (
        <WritingSection
          section={writingSection}
          answers={answers}
          writingTask="task1"
          onSwitchTask={vi.fn()}
          onAnswer={(qid, value) =>
            setAnswers((prev) => ({
              ...prev,
              [qid]: { value, updatedAt: Date.now(), dirty: true },
            }))
          }
          examKind="practice"
        />
      )
    }

    render(<Harness />)

    expect(screen.getByRole("button", { name: "Writing Task 1" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Writing Task 2" })).toBeTruthy()
    expect(screen.queryByText(/Report|Essay/)).toBeNull()

    // Chuyển sang Khung 4 đoạn
    fireEvent.click(screen.getByRole("radio", { name: "Khung 4 đoạn" }))

    const slot1 = screen.getByLabelText("1. Introduction") as HTMLTextAreaElement
    const slot2 = screen.getByLabelText("2. Overview") as HTMLTextAreaElement
    const slot3 = screen.getByLabelText("3. Body 1") as HTMLTextAreaElement
    const slot4 = screen.getByLabelText("4. Body 2") as HTMLTextAreaElement
    const slot5 = screen.getByLabelText("5. Body 3") as HTMLTextAreaElement

    expect(slot1.value).toBe("Para 1")
    expect(slot2.value).toBe("Para 2 words")
    expect(slot3.value).toBe("Para 3")
    expect(slot4.value).toBe("Para 4")
    expect(slot5.value).toBe("Para 5 extra")

    fireEvent.change(slot1, { target: { value: "Updated intro here" } })
    expect(screen.getByText("13 từ")).toBeTruthy()
  })

  it("ẩn công tắc Khung 4 đoạn khi ở chế độ thi mock", () => {
    render(
      <WritingSection
        section={writingSection}
        answers={{}}
        writingTask="task1"
        onSwitchTask={vi.fn()}
        onAnswer={vi.fn()}
        examKind="mock"
      />
    )

    expect(screen.queryByRole("radio", { name: "Khung 4 đoạn" })).toBeNull()
  })

  it("hiển thị split-screen dọc (Đề bài + Bài viết cùng lúc) trên mobile cho cả Task 1 và Task 2", () => {
    mockIsMobile.mockReturnValue(true)

    render(
      <WritingSection
        section={writingSection}
        answers={{}}
        writingTask="task1"
        onSwitchTask={vi.fn()}
        onAnswer={vi.fn()}
        examKind="practice"
      />
    )

    expect(screen.getByText("Chart prompt")).toBeTruthy()
    expect(
      screen.getByPlaceholderText(/Bắt đầu gõ bài viết Task 1/)
    ).toBeTruthy()
    expect(screen.queryByRole("radio", { name: "Bài viết" })).toBeNull()
  })

  it("hỗ trợ bật/tắt Body 3 và bảo toàn vị trí ô trống giữa trong Khung 4 đoạn qua vòng lặp đổi chế độ và đổi Task", () => {
    function RoundTripHarness() {
      const [task, setTask] = React.useState<"task1" | "task2">("task1")
      const [answers, setAnswers] = React.useState<
        Record<string, { value: string; updatedAt: number; dirty: boolean }>
      >({})
      return (
        <WritingSection
          section={writingSection}
          answers={answers}
          writingTask={task}
          onSwitchTask={setTask}
          onAnswer={(qid, value) =>
            setAnswers((prev) => ({
              ...prev,
              [qid]: { value, updatedAt: Date.now(), dirty: true },
            }))
          }
          examKind="practice"
        />
      )
    }

    render(<RoundTripHarness />)

    fireEvent.click(screen.getByRole("radio", { name: "Khung 4 đoạn" }))
    fireEvent.change(screen.getByLabelText("1. Introduction"), {
      target: { value: "Intro" },
    })
    fireEvent.change(screen.getByLabelText("4. Body 2"), {
      target: { value: "Conclusion" },
    })

    // Bật Body 3 tuỳ chọn
    fireEvent.click(screen.getByRole("button", { name: "Thêm Body 3" }))
    expect(screen.getByLabelText("5. Body 3")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Ẩn Body 3" }))
    expect(screen.queryByLabelText("5. Body 3")).toBeNull()

    // Vòng lặp Khung 4 đoạn -> Viết tự do -> Khung 4 đoạn (không sửa ở Viết tự do)
    fireEvent.click(screen.getByRole("radio", { name: "Viết tự do" }))
    const freeTextarea = screen.getByPlaceholderText(
      /Bắt đầu gõ bài viết Task 1/
    ) as HTMLTextAreaElement
    expect(freeTextarea.value).toBe("Intro\n\nConclusion")

    fireEvent.click(screen.getByRole("radio", { name: "Khung 4 đoạn" }))
    expect((screen.getByLabelText("1. Introduction") as HTMLTextAreaElement).value).toBe(
      "Intro"
    )
    expect(
      (screen.getByLabelText("2. Overview") as HTMLTextAreaElement)
        .value
    ).toBe("")
    expect((screen.getByLabelText("3. Body 1") as HTMLTextAreaElement).value).toBe(
      ""
    )
    expect((screen.getByLabelText("4. Body 2") as HTMLTextAreaElement).value).toBe(
      "Conclusion"
    )

    // Đổi sang Task 2 rồi quay lại Task 1 -> slot 4 vẫn giữ nguyên
    fireEvent.click(screen.getByRole("button", { name: "Writing Task 2" }))
    fireEvent.change(screen.getByLabelText("1. Introduction"), {
      target: { value: "Task 2 intro" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Writing Task 1" }))
    expect((screen.getByLabelText("1. Introduction") as HTMLTextAreaElement).value).toBe(
      "Intro"
    )
    expect(
      (screen.getByLabelText("2. Overview") as HTMLTextAreaElement)
        .value
    ).toBe("")
    expect((screen.getByLabelText("4. Body 2") as HTMLTextAreaElement).value).toBe(
      "Conclusion"
    )

    // Nếu sửa nội dung ở Viết tự do -> quay lại Khung 4 đoạn phải tách lại theo nội dung mới
    fireEvent.click(screen.getByRole("radio", { name: "Viết tự do" }))
    fireEvent.change(
      screen.getByPlaceholderText(/Bắt đầu gõ bài viết Task 1/),
      { target: { value: "\n\n\nIntro\n\nBody\n\nConclusion" } }
    )
    fireEvent.click(screen.getByRole("radio", { name: "Khung 4 đoạn" }))
    expect((screen.getByLabelText("1. Introduction") as HTMLTextAreaElement).value).toBe(
      "Intro"
    )
    expect(
      (screen.getByLabelText("2. Overview") as HTMLTextAreaElement)
        .value
    ).toBe("Body")
    expect((screen.getByLabelText("3. Body 1") as HTMLTextAreaElement).value).toBe(
      "Conclusion"
    )
  })

  it("chống lặp ảnh khi ảnh nằm trùng ở section/group/question, đưa đề bài lên trước hướng dẫn và có thanh kéo touch-none", () => {
    mockIsMobile.mockReturnValue(true)
    const duplicateImg = {
      id: "img-chart-1",
      url: "https://cdn.example.com/chart.png?sig=abc",
      type: "image" as const,
      originalName: "chart.png",
    }

    const sectionWithDuplicates: CandidateSection = {
      ...writingSection,
      media: [duplicateImg],
      questionGroups: writingSection.questionGroups?.map((g, idx) =>
        idx === 0
          ? {
              ...g,
              media: [duplicateImg],
              questions: g.questions.map((q) => ({
                ...q,
                media: [{ ...duplicateImg, url: "https://cdn.example.com/chart.png?sig=xyz" }],
              })),
            }
          : g
      ),
    }

    const { rerender } = render(
      <WritingSection
        section={sectionWithDuplicates}
        answers={{}}
        writingTask="task1"
        onSwitchTask={vi.fn()}
        onAnswer={vi.fn()}
      />
    )

    // 1 ảnh trùng ở 3 nơi chỉ render đúng 1 lần
    expect(screen.getAllByAltText("chart.png")).toHaveLength(1)

    // Đề bài nằm phía trên hướng dẫn (Task 1)
    const prompt1 = screen.getByText("Chart prompt")
    const instr1 = screen.getByText("Summarise the information.")
    expect(
      Boolean(prompt1.compareDocumentPosition(instr1) & Node.DOCUMENT_POSITION_FOLLOWING)
    ).toBe(true)

    // Thanh kéo phân chia touch-none dễ kéo
    const sep = screen.getByRole("separator", {
      name: "Kéo để chỉnh tỷ lệ đề bài và bài viết",
    })
    expect(sep.className).toContain("touch-none")
    expect(sep.className).toContain("aria-[orientation=horizontal]:h-2.5")

    // Đề bài nằm phía trên hướng dẫn (Task 2)
    rerender(
      <WritingSection
        section={sectionWithDuplicates}
        answers={{}}
        writingTask="task2"
        onSwitchTask={vi.fn()}
        onAnswer={vi.fn()}
      />
    )
    const prompt2 = screen.getByText("Essay prompt")
    const instr2 = screen.getByText("Write an essay.")
    expect(
      Boolean(prompt2.compareDocumentPosition(instr2) & Node.DOCUMENT_POSITION_FOLLOWING)
    ).toBe(true)
  })

  it("hiển thị khung 4 đoạn Task 2 là Introduction, Body 1, Body 2, Conclusion và chèn Body 3 trước Conclusion", () => {
    const onAnswer = vi.fn()
    render(
      <WritingSection
        section={writingSection}
        answers={{}}
        writingTask="task2"
        examKind="practice"
        onSwitchTask={vi.fn()}
        onAnswer={onAnswer}
      />
    )

    fireEvent.click(screen.getByRole("radio", { name: "Khung 4 đoạn" }))

    expect(screen.getByLabelText("1. Introduction")).toBeTruthy()
    expect(screen.getByLabelText("2. Body 1")).toBeTruthy()
    expect(screen.getByLabelText("3. Body 2")).toBeTruthy()
    expect(screen.getByLabelText("4. Conclusion")).toBeTruthy()
    expect(screen.queryByLabelText(/Overview/i)).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /Thêm Body 3/i }))
    expect(screen.getByLabelText("4. Body 3")).toBeTruthy()
    expect(screen.getByLabelText("5. Conclusion")).toBeTruthy()
  })

  it("hiển thị bố cục chuẩn IELTS Task 2: dòng thời gian trên cùng, 'Write about the following topic:' nằm trên ô câu hỏi, hướng dẫn ở dưới và không lặp boilerplate cũ", () => {
    const legacyTask2Section: CandidateSection = {
      ...writingSection,
      questionGroups: [
        {
          id: "g2-legacy",
          groupType: "writing_task_2",
          config: {},
          instructions:
            "You should spend about 40 minutes on this task.\n\nWrite about the following topic:\n\nGive reasons for your answer and include any relevant examples from your own knowledge or experience.\n\nWrite at least 250 words.",
          questions: [
            {
              id: "q2-legacy",
              questionNumber: 1,
              prompt: "Factors outside the family are becoming more influential.",
            },
          ],
        },
      ],
    }

    render(
      <WritingSection
        section={legacyTask2Section}
        answers={{}}
        writingTask="task2"
        onSwitchTask={vi.fn()}
        onAnswer={vi.fn()}
      />
    )

    const headerGuide = screen.getByText(
      "You should spend about 40 minutes on this task. Write at least 250 words."
    )
    const leadIn = screen.getByText("Write about the following topic:")
    const prompt = screen.getByText(
      "Factors outside the family are becoming more influential."
    )
    const footerGuide = screen.getByText(
      "Give reasons for your answer and include any relevant examples from your own knowledge or experience."
    )

    // Đúng thứ tự chuẩn IELTS: headerGuide -> leadIn -> prompt -> footerGuide
    expect(
      Boolean(headerGuide.compareDocumentPosition(leadIn) & Node.DOCUMENT_POSITION_FOLLOWING)
    ).toBe(true)
    expect(
      Boolean(leadIn.compareDocumentPosition(prompt) & Node.DOCUMENT_POSITION_FOLLOWING)
    ).toBe(true)
    expect(
      Boolean(prompt.compareDocumentPosition(footerGuide) & Node.DOCUMENT_POSITION_FOLLOWING)
    ).toBe(true)

    // "Write about the following topic:" nằm ngoài ô câu hỏi và chỉ xuất hiện đúng 1 lần
    expect(screen.getAllByText(/Write about the following topic/i)).toHaveLength(1)
    expect(leadIn.closest("div")?.contains(prompt)).toBe(true)
    expect(prompt.closest(".bg-surface")?.contains(leadIn)).toBe(false)
  })
})
