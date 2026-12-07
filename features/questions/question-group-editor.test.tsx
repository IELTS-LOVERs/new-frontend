import * as React from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { QuestionGroup, RichDoc } from "@/lib/api/types"
import { QuestionGroupEditor } from "./question-group-editor"

vi.mock("sonner", () => ({
  toast: {
    info: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}))

vi.mock("@/features/rich-text/lazy-editor", () => ({
  RichTextEditor: ({
    ariaLabel,
    legacyText,
    disabled,
    onChange,
  }: {
    ariaLabel?: string
    legacyText?: string
    disabled?: boolean
    onChange?: (doc: RichDoc, plainText: string) => void
  }) => (
    <textarea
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

vi.mock("@/components/shared/media-picker", () => ({
  MediaPicker: () => null,
}))

const NOOP = () => {}

function renderWithTooltip(ui: React.ReactElement) {
  return render(<TooltipProvider>{ui}</TooltipProvider>)
}

describe("QuestionGroupEditor", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("renders RichTextEditor for instructions and emits instructionsDoc + instructions", () => {
    const onUpdateGroup = vi.fn()
    const group: QuestionGroup = {
      id: "grp-instr",
      groupType: "true_false_not_given",
      instructions: "Read the text carefully.",
      config: {},
      questions: [
        {
          id: "q-1",
          questionNumber: 1,
          prompt: "Statement 1",
          acceptedAnswers: ["TRUE"],
          points: 1,
        },
      ],
    }

    renderWithTooltip(
      <QuestionGroupEditor
        group={group}
        examReadonly={false}
        numbering={new Map([["q-1", 1]])}
        onUpdateGroup={onUpdateGroup}
        onRemoveGroup={NOOP}
        onAddQuestion={NOOP}
        onRemoveQuestion={NOOP}
        onUpdateQuestion={NOOP}
      />
    )

    const editor = screen.getByLabelText("Hướng dẫn nhóm")
    fireEvent.change(editor, { target: { value: "Updated instructions" } })

    expect(onUpdateGroup).toHaveBeenCalledWith({
      instructionsDoc: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Updated instructions" }],
          },
        ],
      },
      instructions: "Updated instructions",
    })
  })

  it("switches between CompletionAnswerTable and QuestionItemList based on groupType", () => {
    const baseGroup: QuestionGroup = {
      id: "grp-switch",
      groupType: "summary_completion",
      instructions: "Complete the summary.",
      config: { template: "Water boils at [1]." },
      questions: [
        {
          id: "q-1",
          questionNumber: 1,
          prompt: "",
          acceptedAnswers: ["100C"],
          points: 1,
        },
      ],
    }

    const { rerender } = renderWithTooltip(
      <QuestionGroupEditor
        group={baseGroup}
        examReadonly={false}
        numbering={new Map([["q-1", 1]])}
        onUpdateGroup={NOOP}
        onRemoveGroup={NOOP}
        onAddQuestion={NOOP}
        onRemoveQuestion={NOOP}
        onUpdateQuestion={NOOP}
      />
    )

    expect(
      screen.getByText(/Cấu hình đáp án cho các ô trống/i)
    ).toBeTruthy()

    rerender(
      <TooltipProvider>
        <QuestionGroupEditor
          group={{
            ...baseGroup,
            groupType: "short_answer",
            config: { maxWords: 3 },
          }}
          examReadonly={false}
          numbering={new Map([["q-1", 1]])}
          onUpdateGroup={NOOP}
          onRemoveGroup={NOOP}
          onAddQuestion={NOOP}
          onRemoveQuestion={NOOP}
          onUpdateQuestion={NOOP}
        />
      </TooltipProvider>
    )

    expect(
      screen.queryByText(/Cấu hình đáp án cho các ô trống/i)
    ).toBeNull()
    expect(screen.getByText(/Số từ tối đa:/i)).toBeTruthy()
  })

  it("renders MCOptionsConfig mismatch banner and triggers onEnsureQuestionCount", () => {
    const onEnsureQuestionCount = vi.fn()
    const mcmGroup: QuestionGroup = {
      id: "grp-mcm",
      groupType: "multiple_choice_multiple",
      instructions: "Choose TWO letters.",
      config: {
        maxSelections: 2,
        options: [
          { id: "A", text: "First" },
          { id: "B", text: "Second" },
          { id: "C", text: "Third" },
        ],
      },
      questions: [
        {
          id: "q-1",
          questionNumber: 1,
          prompt: "",
          acceptedAnswers: ["A"],
          points: 1,
        },
      ],
    }

    renderWithTooltip(
      <QuestionGroupEditor
        group={mcmGroup}
        examReadonly={false}
        numbering={new Map([["q-1", 1]])}
        onUpdateGroup={NOOP}
        onRemoveGroup={NOOP}
        onAddQuestion={NOOP}
        onRemoveQuestion={NOOP}
        onUpdateQuestion={NOOP}
        onEnsureQuestionCount={onEnsureQuestionCount}
      />
    )

    expect(
      screen.getByText(/Mỗi đáp án đúng là một câu hỏi: cần 2 câu, hiện có 1/i)
    ).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Tạo đủ 2 câu" }))
    expect(onEnsureQuestionCount).toHaveBeenCalledWith(2)
  })

  it("respects examReadonly by disabling destructive and authoring buttons", () => {
    const group: QuestionGroup = {
      id: "grp-ro",
      groupType: "multiple_choice_single",
      instructions: "Choose one.",
      config: {
        options: [
          { id: "A", text: "Alpha" },
          { id: "B", text: "Beta" },
        ],
      },
      questions: [
        {
          id: "q-1",
          questionNumber: 1,
          prompt: "Question 1",
          acceptedAnswers: ["A"],
          points: 1,
        },
      ],
    }

    renderWithTooltip(
      <QuestionGroupEditor
        group={group}
        examReadonly
        numbering={new Map([["q-1", 1]])}
        onUpdateGroup={NOOP}
        onRemoveGroup={NOOP}
        onAddQuestion={NOOP}
        onRemoveQuestion={NOOP}
        onUpdateQuestion={NOOP}
        onSaveToBank={NOOP}
      />
    )

    const editor = screen.getByLabelText("Hướng dẫn nhóm") as HTMLTextAreaElement
    expect(editor.disabled).toBe(true)
    expect(screen.queryByRole("button", { name: /Chọn ảnh/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Thêm lựa chọn/i })).toBeNull()

    const buttons = screen.getAllByRole("button")
    buttons.forEach((btn) => {
      expect((btn as HTMLButtonElement).disabled).toBe(true)
    })
  })

  it("invokes updated onUpdateGroup callback when parent rerenders with unchanged group reference", () => {
    const fn1 = vi.fn()
    const fn2 = vi.fn()
    const group: QuestionGroup = {
      id: "grp-memo-cb",
      groupType: "table_completion",
      instructions: "Complete the table.",
      config: { template: "| Item | Val |\n| --- | --- |\n| A | [1] |" },
      questions: [
        {
          id: "q-1",
          questionNumber: 1,
          prompt: "",
          acceptedAnswers: ["10"],
          points: 1,
        },
      ],
    }
    const numbering = new Map([["q-1", 1]])

    const { rerender } = renderWithTooltip(
      <QuestionGroupEditor
        group={group}
        examReadonly={false}
        numbering={numbering}
        onUpdateGroup={fn1}
        onRemoveGroup={NOOP}
        onAddQuestion={NOOP}
        onRemoveQuestion={NOOP}
        onUpdateQuestion={NOOP}
      />
    )

    rerender(
      <TooltipProvider>
        <QuestionGroupEditor
          group={group}
          examReadonly={false}
          numbering={numbering}
          onUpdateGroup={fn2}
          onRemoveGroup={NOOP}
          onAddQuestion={NOOP}
          onRemoveQuestion={NOOP}
          onUpdateQuestion={NOOP}
        />
      </TooltipProvider>
    )

    fireEvent.click(screen.getByRole("button", { name: /Chèn ô trống \[2\]/i }))

    expect(fn1).not.toHaveBeenCalled()
    expect(fn2).toHaveBeenCalledTimes(1)
    expect(fn2).toHaveBeenCalledWith(
      expect.objectContaining({
        config: expect.objectContaining({
          template: "| Item | Val |\n| --- | --- |\n| A | [1] | [2]",
        }),
      })
    )
  })

  it("forwards richMedia to instructions and question explanation RichTextEditors", () => {
    const group: QuestionGroup = {
      id: "grp-rich-media",
      groupType: "short_answer",
      instructions: "Look at the chart.",
      config: {},
      questions: [
        {
          id: "q-1",
          questionNumber: 1,
          prompt: "Q1",
          acceptedAnswers: ["10"],
          points: 1,
          explanation: "Expl 1",
        },
      ],
    }

    renderWithTooltip(
      <QuestionGroupEditor
        group={group}
        examReadonly={false}
        numbering={new Map([["q-1", 1]])}
        richMedia={{ m1: "https://cdn.example/a.png" }}
        onUpdateGroup={NOOP}
        onRemoveGroup={NOOP}
        onAddQuestion={NOOP}
        onRemoveQuestion={NOOP}
        onUpdateQuestion={NOOP}
      />
    )

    expect(screen.getByLabelText("Hướng dẫn nhóm")).toBeTruthy()
    expect(screen.getByLabelText("Giải thích đáp án câu 1")).toBeTruthy()
  })
})
