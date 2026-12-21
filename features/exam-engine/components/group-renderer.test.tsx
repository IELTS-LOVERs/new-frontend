import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { toast } from "sonner"
import { GroupRenderer } from "./group-renderer"
import { HighlightLayer } from "./highlight-layer"
import { StandardGroupRenderer } from "./renderers/standard-group-renderer"
import { MCMGroupRenderer } from "./renderers/mcm-group-renderer"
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

  afterEach(() => {
    cleanup()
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

  it("StandardGroupRenderer, MCMGroupRenderer, MatchingFeaturesRenderer và MatchingInfoRenderer với promptDoc + highlightable={true} không tạo DOM lồng p/div/span sai chuẩn", () => {
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const standardDocGroup: CandidateQuestionGroup = {
      id: "grp-std-doc",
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
          id: "q-std-doc-1",
          questionNumber: 1,
          prompt: "Fallback standard prompt",
          promptDoc: makePromptDoc("Standard rich prompt"),
        },
      ],
    }

    const mcmDocGroup: CandidateQuestionGroup = {
      id: "grp-mcm-doc",
      groupType: "multiple_choice_multiple",
      instructions: "Choose two.",
      config: {
        maxSelections: 2,
        options: [
          { id: "A", text: "Option A" },
          { id: "B", text: "Option B" },
        ],
      },
      questions: [
        {
          id: "q-mcm-doc-1",
          questionNumber: 2,
          prompt: "Fallback MCM prompt",
          promptDoc: makePromptDoc("MCM rich prompt"),
        },
      ],
    }

    const matchInfoDocGroup: CandidateQuestionGroup = {
      id: "grp-mi-doc",
      groupType: "matching_information",
      instructions: "Match paragraph.",
      config: { paragraphLabels: ["A", "B"] },
      questions: [
        {
          id: "q-mi-doc-1",
          questionNumber: 3,
          prompt: "Fallback MI prompt",
          promptDoc: makePromptDoc("Matching info rich prompt"),
        },
      ],
    }

    const matchFeaturesSmallDocGroup: CandidateQuestionGroup = {
      id: "grp-mf-small-doc",
      groupType: "matching_features",
      instructions: "Match researcher.",
      config: {
        featuresPool: [
          { id: "A", text: "Dr. A" },
          { id: "B", text: "Dr. B" },
        ],
      },
      questions: [
        {
          id: "q-mf-s-doc-1",
          questionNumber: 4,
          prompt: "Fallback MF small",
          promptDoc: makePromptDoc("MF small rich prompt"),
        },
      ],
    }

    const matchFeaturesLargeDocGroup: CandidateQuestionGroup = {
      id: "grp-mf-large-doc",
      groupType: "matching_features",
      instructions: "Match city.",
      config: {
        featuresPool: [
          { id: "A", text: "City A" },
          { id: "B", text: "City B" },
          { id: "C", text: "City C" },
          { id: "D", text: "City D" },
          { id: "E", text: "City E" },
          { id: "F", text: "City F" },
        ],
      },
      questions: [
        {
          id: "q-mf-l-doc-1",
          questionNumber: 5,
          prompt: "Fallback MF large",
          promptDoc: makePromptDoc("MF large rich prompt"),
        },
      ],
    }

    const { container } = render(
      <HighlightLayer sectionIndex={0}>
        <StandardGroupRenderer
          group={standardDocGroup}
          answers={{}}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
          highlightable
        />
        <MCMGroupRenderer
          group={mcmDocGroup}
          options={
            mcmDocGroup.config.options as Array<{ id: string; text: string }>
          }
          answers={{}}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
          highlightable
        />
        <GroupRenderer
          group={matchInfoDocGroup}
          answers={{}}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
          highlightable
        />
        <GroupRenderer
          group={matchFeaturesSmallDocGroup}
          answers={{}}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
          highlightable
        />
        <GroupRenderer
          group={matchFeaturesLargeDocGroup}
          answers={{}}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
          highlightable
        />
      </HighlightLayer>
    )

    expect(screen.getByText("Standard rich prompt")).toBeTruthy()
    expect(screen.getByText("MCM rich prompt")).toBeTruthy()
    expect(screen.getByText("Matching info rich prompt")).toBeTruthy()
    expect(screen.getByText("MF small rich prompt")).toBeTruthy()
    expect(screen.getByText("MF large rich prompt")).toBeTruthy()

    expect(
      container.querySelector('[data-hl-target="q-q-std-doc-1"]')
    ).toBeTruthy()
    expect(
      container.querySelector('[data-hl-target="q-q-mcm-doc-1"]')
    ).toBeTruthy()
    expect(
      container.querySelector('[data-hl-target="q-q-mi-doc-1"]')
    ).toBeTruthy()
    expect(
      container.querySelector('[data-hl-target="q-q-mf-s-doc-1"]')
    ).toBeTruthy()
    expect(
      container.querySelector('[data-hl-target="q-q-mf-l-doc-1"]')
    ).toBeTruthy()

    expect(container.querySelectorAll("p p, p div, span div")).toHaveLength(0)

    const domNestingErrors = consoleErrorSpy.mock.calls.filter((args) =>
      args.some(
        (arg) =>
          typeof arg === "string" &&
          (arg.includes("validateDOMNesting") ||
            arg.includes("cannot be a descendant of") ||
            arg.includes("cannot contain a nested") ||
            arg.includes("hydration error"))
      )
    )
    expect(domNestingErrors).toHaveLength(0)

    consoleErrorSpy.mockRestore()
  })

  it("MatchingInfoRenderer renders 8 labels A-H as single-DOM radiogroup and handles selection", () => {
    const onAnswer = vi.fn()
    const matchInfoGroup: CandidateQuestionGroup = {
      id: "grp-mi-8",
      groupType: "matching_information",
      instructions: "Which paragraph contains the following information?",
      config: {
        paragraphLabels: ["A", "B", "C", "D", "E", "F", "G", "H"],
        allowReuse: true,
      },
      questions: [
        {
          id: "q-mi-1",
          questionNumber: 1,
          prompt: "proposed explanation for the decline",
        },
      ],
    }

    const { container, rerender } = render(
      <GroupRenderer
        group={matchInfoGroup}
        answers={{}}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )

    expect(
      container.querySelectorAll('[data-question-id="q-mi-1"]')
    ).toHaveLength(1)
    expect(
      screen.getAllByText("proposed explanation for the decline")
    ).toHaveLength(1)

    const radiogroup = screen.getByRole("radiogroup", {
      name: "Câu 1: Chọn đoạn văn",
    })
    expect(radiogroup).toBeTruthy()
    const radios = screen.getAllByRole("radio")
    expect(radios).toHaveLength(8)

    fireEvent.click(screen.getByRole("radio", { name: "Câu 1: Chọn đoạn C" }))
    expect(onAnswer).toHaveBeenCalledWith("q-mi-1", "C")

    rerender(
      <GroupRenderer
        group={matchInfoGroup}
        answers={{ "q-mi-1": { value: "C", updatedAt: 1, dirty: true } }}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )

    expect(
      screen
        .getByRole("radio", { name: "Câu 1: Chọn đoạn C" })
        .getAttribute("aria-checked")
    ).toBe("true")
    expect(
      screen
        .getByRole("radio", { name: "Câu 1: Chọn đoạn A" })
        .getAttribute("aria-checked")
    ).toBe("false")
  })

  it("MatchingFeaturesRenderer (<= 5) renders full researcher names in legend and selected badge", () => {
    const onAnswer = vi.fn()
    const group: CandidateQuestionGroup = {
      id: "grp-mf-researchers",
      groupType: "matching_features",
      instructions: "Match each statement with the correct researcher.",
      config: {
        featuresPool: [
          { id: "A", text: "Cameron Petrie" },
          { id: "B", text: "Ravindanath Singh" },
          { id: "C", text: "Yama Dixit" },
          { id: "D", text: "David Hodel" },
        ],
      },
      questions: [
        {
          id: "q-mf-11",
          questionNumber: 11,
          prompt: "Finding further information is vital.",
        },
      ],
    }

    const { rerender } = render(
      <GroupRenderer
        group={group}
        answers={{}}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )

    expect(screen.getByText("Cameron Petrie")).toBeTruthy()
    expect(screen.getByText("Ravindanath Singh")).toBeTruthy()
    expect(screen.getByText("Yama Dixit")).toBeTruthy()
    expect(screen.getByText("David Hodel")).toBeTruthy()

    fireEvent.click(screen.getByRole("radio", { name: "Câu 11: Chọn B" }))
    expect(onAnswer).toHaveBeenCalledWith("q-mf-11", "B")

    rerender(
      <GroupRenderer
        group={group}
        answers={{ "q-mf-11": { value: "B", updatedAt: 1, dirty: true } }}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )

    expect(
      screen
        .getByRole("radio", { name: "Câu 11: Chọn B" })
        .getAttribute("aria-checked")
    ).toBe("true")
    // Appears once in the legend and once in the mobile selected badge
    expect(screen.getAllByText("Ravindanath Singh")).toHaveLength(2)
  })
})
