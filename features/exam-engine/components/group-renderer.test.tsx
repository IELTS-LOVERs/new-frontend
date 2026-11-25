import * as React from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { toast } from "sonner"
import { GroupRenderer } from "./group-renderer"
import { HighlightLayer } from "./highlight-layer"
import type { CandidateQuestionGroup, RichDoc } from "@/lib/api/types"

vi.mock("sonner", () => ({
  toast: {
    warning: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
    success: vi.fn(),
  },
}))

const NOOP = () => {}

function makePromptDoc(text: string): RichDoc {
  return {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text,
            marks: [{ type: "bold" }],
          },
        ],
      },
    ],
  }
}

describe("GroupRenderer & MatchingFeaturesRenderer", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("MatchingFeaturesRenderer (<= 5 features) render promptDoc và tôn trọng highlightable={false}", () => {
    const group: CandidateQuestionGroup = {
      id: "grp-mf-small",
      groupType: "matching_features",
      instructions: "Match each statement with the researcher.",
      config: {
        featuresPool: [
          { id: "A", text: "Dr. Smith" },
          { id: "B", text: "Dr. Jones" },
        ],
      },
      questions: [
        {
          id: "q-mf-1",
          questionNumber: 1,
          prompt: "Fallback plain prompt",
          promptDoc: makePromptDoc("Rich bold statement 1"),
        },
      ],
    }

    const { container, rerender } = render(
      <HighlightLayer sectionIndex={0}>
        <GroupRenderer
          group={group}
          answers={{}}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
          highlightable={false}
        />
      </HighlightLayer>
    )

    expect(screen.getByText("Rich bold statement 1")).toBeTruthy()
    expect(screen.queryByText("Fallback plain prompt")).toBeNull()
    expect(container.querySelectorAll("[data-hl-target]")).toHaveLength(0)

    rerender(
      <HighlightLayer sectionIndex={0}>
        <GroupRenderer
          group={group}
          answers={{}}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
          highlightable
        />
      </HighlightLayer>
    )

    expect(container.querySelector('[data-hl-target="q-q-mf-1"]')).toBeTruthy()
  })

  it("MatchingFeaturesRenderer (> 5 features) render promptDoc và tôn trọng highlightable={false}", () => {
    const group: CandidateQuestionGroup = {
      id: "grp-mf-large",
      groupType: "matching_features",
      instructions: "Match each statement with the city.",
      config: {
        featuresPool: [
          { id: "A", text: "London" },
          { id: "B", text: "Paris" },
          { id: "C", text: "Tokyo" },
          { id: "D", text: "Seoul" },
          { id: "E", text: "Sydney" },
          { id: "F", text: "Toronto" },
        ],
      },
      questions: [
        {
          id: "q-mf-2",
          questionNumber: 2,
          prompt: "Fallback large prompt",
          promptDoc: makePromptDoc("Rich large statement 2"),
        },
      ],
    }

    const { container, rerender } = render(
      <HighlightLayer sectionIndex={0}>
        <GroupRenderer
          group={group}
          answers={{}}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
          highlightable={false}
        />
      </HighlightLayer>
    )

    expect(screen.getByText("Rich large statement 2")).toBeTruthy()
    expect(container.querySelectorAll("[data-hl-target]")).toHaveLength(0)

    rerender(
      <HighlightLayer sectionIndex={0}>
        <GroupRenderer
          group={group}
          answers={{}}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
          highlightable
        />
      </HighlightLayer>
    )

    expect(container.querySelector('[data-hl-target="q-q-mf-2"]')).toBeTruthy()
  })

  it("GroupRenderer matching_information và standard không phát sinh data-hl-target khi highlightable={false}", () => {
    const matchInfoGroup: CandidateQuestionGroup = {
      id: "grp-mi",
      groupType: "matching_information",
      instructions: "Match paragraphs.",
      config: { paragraphLabels: ["A", "B"] },
      questions: [{ id: "q-mi-1", questionNumber: 1, prompt: "Info statement" }],
    }
    const standardGroup: CandidateQuestionGroup = {
      id: "grp-std",
      groupType: "multiple_choice_single",
      instructions: "Choose one.",
      config: { options: [{ id: "A", text: "Option A" }] },
      questions: [{ id: "q-std-1", questionNumber: 2, prompt: "Standard prompt" }],
    }

    const { container } = render(
      <HighlightLayer sectionIndex={0}>
        <GroupRenderer
          group={matchInfoGroup}
          answers={{}}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
          highlightable={false}
        />
        <GroupRenderer
          group={standardGroup}
          answers={{}}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
          highlightable={false}
        />
      </HighlightLayer>
    )

    expect(container.querySelectorAll("[data-hl-target]")).toHaveLength(0)
  })

  it("MCM kẹp maxSelections về số slot questions.length để không gây silent no-op", () => {
    const onAnswer = vi.fn()
    const mcmGroup: CandidateQuestionGroup = {
      id: "grp-mcm",
      groupType: "multiple_choice_multiple",
      instructions: "Choose TWO letters.",
      config: {
        maxSelections: 3,
        options: [
          { id: "A", text: "Option Alpha" },
          { id: "B", text: "Option Beta" },
          { id: "C", text: "Option Gamma" },
        ],
      },
      questions: [
        { id: "q-mcm-1", questionNumber: 1, prompt: "" },
        { id: "q-mcm-2", questionNumber: 2, prompt: "" },
      ],
    }

    const { rerender } = render(
      <GroupRenderer
        group={mcmGroup}
        answers={{}}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )

    expect(screen.getByText("Chọn đúng 2 đáp án")).toBeTruthy()
    expect(screen.getByText("0 / 2 đã chọn")).toBeTruthy()

    // Giả lập đã chọn đủ 2 slot (A và B)
    rerender(
      <GroupRenderer
        group={mcmGroup}
        answers={{
          "q-mcm-1": { value: "A", updatedAt: 1, dirty: true },
          "q-mcm-2": { value: "B", updatedAt: 1, dirty: true },
        }}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )

    expect(screen.getByText("2 / 2 đã chọn")).toBeTruthy()

    // Bấm đáp án thứ 3 (C) phải hiện toast.warning thay vì im lặng
    const optionC = screen.getByText("Option Gamma").closest('[role="checkbox"]') as HTMLElement
    fireEvent.click(optionC)

    expect(toast.warning).toHaveBeenCalledWith("Bạn chỉ được chọn tối đa 2 đáp án")
    expect(onAnswer).not.toHaveBeenCalled()
  })
})
