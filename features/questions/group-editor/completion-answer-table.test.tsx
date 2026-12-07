import * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { QuestionGroup, RichDoc } from "@/lib/api/types"
import { CompletionAnswerTable } from "./completion-answer-table"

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

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
})

function makeGroup(): QuestionGroup {
  return {
    id: "grp-comp",
    groupType: "summary_completion",
    instructions: "Complete the summary.",
    config: { template: "The [1] was built." },
    questions: [
      {
        id: "q-1",
        questionNumber: 1,
        prompt: "",
        acceptedAnswers: ["bridge"],
        points: 1,
        explanation: "Ban đầu",
      },
    ],
  }
}

describe("CompletionAnswerTable explanationDoc", () => {
  it("renders RichTextEditor for blank explanation and emits explanationDoc + explanation", () => {
    const onUpdateQuestion = vi.fn()
    render(
      <CompletionAnswerTable
        group={makeGroup()}
        numbering={new Map([["q-1", 1]])}
        examReadonly={false}
        isSummaryWithOptions={false}
        optionsPool={[]}
        richMedia={{ m1: "https://cdn.example/table.png" }}
        onUpdateQuestion={onUpdateQuestion}
        onRemoveBlank={() => {}}
      />
    )

    const editor = screen.getByLabelText("Giải thích đáp án câu 1")
    expect(editor.getAttribute("data-testid")).toBe("mock-rich-editor")
    expect(editor.getAttribute("data-has-rich-media")).toBe("1")

    fireEvent.change(editor, { target: { value: "Giải thích ô 1" } })

    expect(onUpdateQuestion).toHaveBeenCalledWith("q-1", {
      explanationDoc: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Giải thích ô 1" }],
          },
        ],
      },
      explanation: "Giải thích ô 1",
    })
  })

  it("falls back to Textarea when NEXT_PUBLIC_RICH_EDITOR=false", () => {
    vi.stubEnv("NEXT_PUBLIC_RICH_EDITOR", "false")
    const onUpdateQuestion = vi.fn()
    render(
      <CompletionAnswerTable
        group={makeGroup()}
        numbering={new Map([["q-1", 1]])}
        examReadonly={false}
        isSummaryWithOptions={false}
        optionsPool={[]}
        onUpdateQuestion={onUpdateQuestion}
        onRemoveBlank={() => {}}
      />
    )

    const textarea = screen.getByLabelText("Giải thích đáp án câu 1")
    expect(textarea.getAttribute("data-testid")).toBeNull()

    fireEvent.change(textarea, { target: { value: "Plain blank explanation" } })
    expect(onUpdateQuestion).toHaveBeenCalledWith("q-1", {
      explanation: "Plain blank explanation",
      explanationDoc: null,
    })
  })
})
