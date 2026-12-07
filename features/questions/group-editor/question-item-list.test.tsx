import * as React from "react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { QuestionItem, RichDoc } from "@/lib/api/types"
import { QuestionItemList, type QuestionItemListProps } from "./question-item-list"

vi.mock("@/features/rich-text/lazy-editor", () => ({
  RichTextEditor: ({
    ariaLabel,
    legacyText,
    value,
    richMedia,
    disabled,
    onChange,
  }: {
    ariaLabel?: string
    legacyText?: string
    value?: RichDoc | null
    richMedia?: Record<string, string>
    disabled?: boolean
    onChange?: (doc: RichDoc, plainText: string) => void
  }) => (
    <textarea
      data-testid="mock-rich-editor"
      data-has-rich-media={richMedia ? String(Object.keys(richMedia).length) : "0"}
      data-has-doc={value ? "true" : "false"}
      aria-label={ariaLabel ?? "Rich text editor"}
      value={legacyText ?? ""}
      disabled={disabled}
      onChange={(e) =>
        onChange?.(
          {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: e.target.value }],
              },
            ],
          },
          e.target.value
        )
      }
    />
  ),
}))

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {}
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {}
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {}
  }
})

afterEach(() => {
  cleanup()
})

const NOOP = () => {}

function makeProps(
  overrides: Partial<QuestionItemListProps> = {}
): QuestionItemListProps {
  const questions: QuestionItem[] = [
    {
      id: "q-1",
      questionNumber: 1,
      prompt: "Prompt 1",
      acceptedAnswers: [],
      points: 1,
    },
  ]
  return {
    questions,
    groupType: "matching_headings",
    numbering: new Map([["q-1", 1]]),
    examReadonly: false,
    mcOptions: [],
    headingsPool: [
      { id: "i", text: "Early history" },
      { id: "ii", text: "Modern era" },
    ],
    paragraphLabels: ["A", "B"],
    featuresPool: [
      { id: "A", text: "Dr. Smith" },
      { id: "B", text: "Prof. Lee" },
    ],
    endingsPool: [
      { id: "A", text: "caused delays" },
      { id: "B", text: "led to growth" },
    ],
    optionsPool: [
      { id: "A", text: "fossil" },
      { id: "B", text: "renewable" },
    ],
    labels: [
      { id: "A", label: "Library" },
      { id: "B", label: "" },
    ],
    onAddQuestion: NOOP,
    onRemoveQuestion: NOOP,
    onUpdateQuestion: NOOP,
    ...overrides,
  }
}

describe("QuestionItemList <Select> pool selectors", () => {
  it("matching_headings: renders localized labels and updates acceptedAnswers", () => {
    const onUpdateQuestion = vi.fn()
    render(<QuestionItemList {...makeProps({ onUpdateQuestion })} />)

    const combobox = screen.getByRole("combobox", {
      name: "Chọn tiêu đề đúng từ danh sách:",
    })
    expect(combobox.textContent).toContain("-- Chọn tiêu đề --")

    fireEvent.keyDown(combobox, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "I — Early history" }))
    expect(onUpdateQuestion).toHaveBeenCalledWith("q-1", {
      acceptedAnswers: ["i"],
    })
  })

  it("matching_features: selects feature option", () => {
    const onUpdateQuestion = vi.fn()
    render(
      <QuestionItemList
        {...makeProps({
          groupType: "matching_features",
          onUpdateQuestion,
        })}
      />
    )

    const combobox = screen.getByRole("combobox", {
      name: "Chọn đối tượng / đặc điểm đúng:",
    })
    fireEvent.keyDown(combobox, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "A — Dr. Smith" }))
    expect(onUpdateQuestion).toHaveBeenCalledWith("q-1", {
      acceptedAnswers: ["A"],
    })
  })

  it("matching_sentence_endings: selects sentence ending option", () => {
    const onUpdateQuestion = vi.fn()
    render(
      <QuestionItemList
        {...makeProps({
          groupType: "matching_sentence_endings",
          onUpdateQuestion,
        })}
      />
    )

    const combobox = screen.getByRole("combobox", {
      name: "Chọn kết thúc câu đúng:",
    })
    fireEvent.keyDown(combobox, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "B — led to growth" }))
    expect(onUpdateQuestion).toHaveBeenCalledWith("q-1", {
      acceptedAnswers: ["B"],
    })
  })

  it("summary_completion_options: renders Vietnamese bank label and selects option", () => {
    const onUpdateQuestion = vi.fn()
    render(
      <QuestionItemList
        {...makeProps({
          groupType: "summary_completion_options",
          onUpdateQuestion,
        })}
      />
    )

    const combobox = screen.getByRole("combobox", {
      name: "Chọn đáp án từ ngân hàng từ khóa:",
    })
    expect(combobox.textContent).toContain("-- Chọn từ ngân hàng từ khóa --")

    fireEvent.keyDown(combobox, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "B — renewable" }))
    expect(onUpdateQuestion).toHaveBeenCalledWith("q-1", {
      acceptedAnswers: ["B"],
    })
  })

  it("map_labelling / diagram_labelling: selects label with and without label text", () => {
    const onUpdateQuestion = vi.fn()
    render(
      <QuestionItemList
        {...makeProps({
          groupType: "map_labelling",
          onUpdateQuestion,
        })}
      />
    )

    const combobox = screen.getByRole("combobox", {
      name: "Chọn nhãn vị trí đúng:",
    })
    fireEvent.keyDown(combobox, { key: "ArrowDown" })
    expect(screen.getByRole("option", { name: "B" })).toBeTruthy()
    fireEvent.click(screen.getByRole("option", { name: "A — Library" }))
    expect(onUpdateQuestion).toHaveBeenCalledWith("q-1", {
      acceptedAnswers: ["A"],
    })
  })

  it("clears acceptedAnswers back to [] when selecting '__none__' sentinel", () => {
    const onUpdateQuestion = vi.fn()
    render(
      <QuestionItemList
        {...makeProps({
          questions: [
            {
              id: "q-1",
              questionNumber: 1,
              prompt: "Prompt 1",
              acceptedAnswers: ["i"],
              points: 1,
            },
          ],
          onUpdateQuestion,
        })}
      />
    )

    const combobox = screen.getByRole("combobox", {
      name: "Chọn tiêu đề đúng từ danh sách:",
    })
    fireEvent.keyDown(combobox, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "-- Chọn tiêu đề --" }))
    expect(onUpdateQuestion).toHaveBeenCalledWith("q-1", {
      acceptedAnswers: [],
    })
  })

  it("disables SelectTrigger when examReadonly=true", () => {
    render(<QuestionItemList {...makeProps({ examReadonly: true })} />)

    const combobox = screen.getByRole("combobox", {
      name: "Chọn tiêu đề đúng từ danh sách:",
    }) as HTMLButtonElement
    expect(combobox.disabled).toBe(true)
  })

  it("renders RichTextEditor for explanation and emits both explanationDoc and explanation", () => {
    const onUpdateQuestion = vi.fn()
    render(
      <QuestionItemList
        {...makeProps({
          richMedia: { m1: "https://cdn.example/img.png" },
          onUpdateQuestion,
        })}
      />
    )

    const explEditor = screen.getByLabelText("Giải thích đáp án câu 1")
    expect(explEditor.getAttribute("data-testid")).toBe("mock-rich-editor")
    expect(explEditor.getAttribute("data-has-rich-media")).toBe("1")

    fireEvent.change(explEditor, {
      target: { value: "Xem dòng 4 đoạn A" },
    })

    expect(onUpdateQuestion).toHaveBeenCalledWith("q-1", {
      explanationDoc: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Xem dòng 4 đoạn A" }],
          },
        ],
      },
      explanation: "Xem dòng 4 đoạn A",
    })
  })

  it("falls back to plain Textarea for explanation when NEXT_PUBLIC_RICH_EDITOR=false", () => {
    vi.stubEnv("NEXT_PUBLIC_RICH_EDITOR", "false")
    try {
      const onUpdateQuestion = vi.fn()
      render(<QuestionItemList {...makeProps({ onUpdateQuestion })} />)

      const explTextarea = screen.getByLabelText("Giải thích đáp án câu 1")
      expect(explTextarea.getAttribute("data-testid")).toBeNull()

      fireEvent.change(explTextarea, {
        target: { value: "Plain explanation" },
      })
      expect(onUpdateQuestion).toHaveBeenCalledWith("q-1", {
        explanation: "Plain explanation",
        explanationDoc: null,
      })
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
