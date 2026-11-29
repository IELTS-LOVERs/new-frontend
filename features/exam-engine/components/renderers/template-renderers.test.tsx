import * as React from "react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import type { CandidateQuestionGroup, RichDoc } from "@/lib/api/types"
import {
  FlowChartRenderer,
  InlineBlank,
  RichDocTemplateRenderer,
  TableCompletionRenderer,
  UnplacedQuestionsList,
  type BlankRenderContext,
} from "./template-renderers"
import { StandardGroupRenderer } from "./standard-group-renderer"
import { HighlightLayer } from "../highlight-layer"

const NOOP = () => {}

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

describe("TemplateRenderers & StandardGroupRenderer", () => {
  it("InlineBlank renders optionsPool Select, supports __clear__ sentinel, and locks when allowChangeAnswer === false", () => {
    const onAnswer = vi.fn()
    const baseCtx: BlankRenderContext = {
      questions: [{ id: "q-1", questionNumber: 1, prompt: "" }],
      answers: {},
      flagged: {},
      onAnswer,
      onToggleFlag: NOOP,
      optionsPool: [
        { id: "A", text: "expansion" },
        { id: "B", text: "decline" },
      ],
      allowChangeAnswer: true,
      matched: new Set<number>(),
    }

    const { rerender } = render(
      <InlineBlank q={baseCtx.questions[0]} ctx={baseCtx} />
    )

    const combobox = screen.getByRole("combobox", {
      name: "Câu 1",
    }) as HTMLButtonElement
    expect(combobox.disabled).toBe(false)
    fireEvent.keyDown(combobox, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: /A\s*-\s*expansion/i }))
    expect(onAnswer).toHaveBeenCalledWith("q-1", "A")

    // Re-render with value "A" while editable, then select "[1]" sentinel to clear back to ""
    onAnswer.mockClear()
    rerender(
      <InlineBlank
        q={baseCtx.questions[0]}
        ctx={{
          ...baseCtx,
          answers: { "q-1": { value: "A", updatedAt: 1, dirty: true } },
        }}
      />
    )
    fireEvent.keyDown(screen.getByRole("combobox", { name: "Câu 1" }), {
      key: "ArrowDown",
    })
    fireEvent.click(screen.getByRole("option", { name: "[1]" }))
    expect(onAnswer).toHaveBeenCalledWith("q-1", "")

    rerender(
      <InlineBlank
        q={baseCtx.questions[0]}
        ctx={{
          ...baseCtx,
          allowChangeAnswer: false,
          answers: { "q-1": { value: "A", updatedAt: 1, dirty: true } },
        }}
      />
    )

    expect(
      (screen.getByRole("combobox", { name: "Câu 1" }) as HTMLButtonElement)
        .disabled
    ).toBe(true)
    expect(screen.getByText("Đã chọn đáp án, không thể đổi")).toBeTruthy()
  })

  it("RichDocTemplateRenderer preserves marks and renders unplaced questions in UnplacedQuestionsList", () => {
    const doc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Important ", marks: [{ type: "bold" }] },
            { type: "text", text: "[1] discovery." },
          ],
        },
      ],
    }

    render(
      <RichDocTemplateRenderer
        groupId="grp-rich"
        templateDoc={doc}
        questions={[
          { id: "q-1", questionNumber: 1, prompt: "" },
          { id: "q-2", questionNumber: 2, prompt: "Unplaced question 2" },
        ]}
        answers={{}}
        flagged={{}}
        onAnswer={NOOP}
        onToggleFlag={NOOP}
      />
    )

    const strong = screen.getByText("Important").closest("strong")
    expect(strong).toBeTruthy()
    expect(screen.getByText("Unplaced question 2")).toBeTruthy()
  })

  it("TableCompletionRenderer renders header, body cells, preamble, trailing, and unplaced questions", () => {
    const group: CandidateQuestionGroup = {
      id: "grp-tbl",
      groupType: "table_completion",
      instructions: "Complete the table.",
      config: {
        template: [
          "Overview before table",
          "| Country | Capital |",
          "| --- | --- |",
          "| France | [1] |",
          "Notes after table",
        ].join("\n"),
      },
      questions: [
        { id: "q-1", questionNumber: 1, prompt: "" },
        { id: "q-2", questionNumber: 2, prompt: "Extra unplaced" },
      ],
    }

    render(
      <TableCompletionRenderer
        group={group}
        answers={{}}
        flagged={{}}
        onAnswer={NOOP}
        onToggleFlag={NOOP}
      />
    )

    expect(screen.getByText("Overview before table")).toBeTruthy()
    expect(screen.getByText("Country")).toBeTruthy()
    expect(screen.getByText("France")).toBeTruthy()
    expect(screen.getByText("Notes after table")).toBeTruthy()
    expect(screen.getByText("Extra unplaced")).toBeTruthy()
  })

  it("FlowChartRenderer prefers templateDoc steps over plain template fallback", () => {
    const templateDoc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Rich Step One [1]" }],
                },
              ],
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Rich Step Two" }],
                },
              ],
            },
          ],
        },
      ],
    }

    const group: CandidateQuestionGroup = {
      id: "grp-flow",
      groupType: "flow_chart_completion",
      instructions: "Complete the flow chart.",
      config: {
        template: "Plain Step Fallback [1]",
        templateDoc,
      },
      questions: [{ id: "q-1", questionNumber: 1, prompt: "" }],
    }

    render(
      <FlowChartRenderer
        group={group}
        answers={{}}
        flagged={{}}
        onAnswer={NOOP}
        onToggleFlag={NOOP}
      />
    )

    expect(screen.getByText(/Rich Step One/)).toBeTruthy()
    expect(screen.getByText(/Rich Step Two/)).toBeTruthy()
    expect(screen.queryByText(/Plain Step Fallback/)).toBeNull()
  })

  it("StandardGroupRenderer supports TFNG, MC single, and matchPool/optionsPool/labelsPool <select> with lock", () => {
    const onAnswer = vi.fn()

    const tfngGroup: CandidateQuestionGroup = {
      id: "grp-tfng",
      groupType: "true_false_not_given",
      instructions: "Decide TRUE, FALSE, or NOT GIVEN.",
      config: {
        options: [
          { id: "TRUE", text: "TRUE" },
          { id: "FALSE", text: "FALSE" },
          { id: "NOT_GIVEN", text: "NOT GIVEN" },
        ],
      },
      questions: [{ id: "q-tf", questionNumber: 1, prompt: "Birds fly." }],
    }
    const { rerender } = render(
      <StandardGroupRenderer
        group={tfngGroup}
        answers={{}}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )
    fireEvent.click(screen.getByRole("button", { name: "TRUE" }))
    expect(onAnswer).toHaveBeenCalledWith("q-tf", "TRUE")

    // multiple_choice_single radio toggle
    onAnswer.mockClear()
    const mcsGroup: CandidateQuestionGroup = {
      id: "grp-mcs",
      groupType: "multiple_choice_single",
      instructions: "Choose A or B.",
      config: {
        options: [
          { id: "A", text: "Option A" },
          { id: "B", text: "Option B" },
        ],
      },
      questions: [{ id: "q-mc", questionNumber: 2, prompt: "Which one?" }],
    }
    rerender(
      <StandardGroupRenderer
        group={mcsGroup}
        answers={{}}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )
    fireEvent.click(
      screen.getByText("Option B").closest('[role="radio"]') as HTMLElement
    )
    expect(onAnswer).toHaveBeenCalledWith("q-mc", "B")

    // matchPool Select with allowChangeAnswer={false} lock
    onAnswer.mockClear()
    const headingsGroup: CandidateQuestionGroup = {
      id: "grp-hd",
      groupType: "matching_headings",
      instructions: "Choose the heading.",
      config: {
        headingsPool: [
          { id: "i", text: "Early history" },
          { id: "ii", text: "Modern era" },
        ],
      },
      questions: [{ id: "q-hd", questionNumber: 3, prompt: "Paragraph A" }],
    }
    rerender(
      <StandardGroupRenderer
        group={headingsGroup}
        answers={{ "q-hd": { value: "i", updatedAt: 1, dirty: true } }}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
        allowChangeAnswer={false}
      />
    )
    expect(
      (screen.getByRole("combobox", { name: "Câu 3" }) as HTMLButtonElement)
        .disabled
    ).toBe(true)
    expect(screen.getByText("Đã chọn đáp án, không thể đổi")).toBeTruthy()

    // optionsPool Select + Vietnamese header + __none__ clear sentinel
    onAnswer.mockClear()
    const summaryPoolGroup: CandidateQuestionGroup = {
      id: "grp-opt-pool",
      groupType: "summary_completion_options",
      instructions: "Pick a word from the box.",
      config: {
        optionsPool: [
          { id: "A", text: "solar" },
          { id: "B", text: "wind" },
        ],
      },
      questions: [{ id: "q-op", questionNumber: 4, prompt: "Power source" }],
    }
    rerender(
      <StandardGroupRenderer
        group={summaryPoolGroup}
        answers={{}}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )
    expect(screen.getByText("Ngân hàng từ khóa:")).toBeTruthy()
    fireEvent.keyDown(screen.getByRole("combobox", { name: "Câu 4" }), {
      key: "ArrowDown",
    })
    fireEvent.click(screen.getByRole("option", { name: "B: wind" }))
    expect(onAnswer).toHaveBeenCalledWith("q-op", "B")

    onAnswer.mockClear()
    rerender(
      <StandardGroupRenderer
        group={summaryPoolGroup}
        answers={{ "q-op": { value: "B", updatedAt: 1, dirty: true } }}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )
    fireEvent.keyDown(screen.getByRole("combobox", { name: "Câu 4" }), {
      key: "ArrowDown",
    })
    fireEvent.click(screen.getByRole("option", { name: "— Chọn từ khóa —" }))
    expect(onAnswer).toHaveBeenCalledWith("q-op", "")

    // labelsPool Select + __none__ clear sentinel
    onAnswer.mockClear()
    const labellingGroup: CandidateQuestionGroup = {
      id: "grp-lbl",
      groupType: "map_labelling",
      instructions: "Label the map.",
      config: {
        labels: [
          { id: "A", label: "Library" },
          { id: "B", label: "Gym" },
        ],
      },
      questions: [{ id: "q-lb", questionNumber: 5, prompt: "Building 1" }],
    }
    rerender(
      <StandardGroupRenderer
        group={labellingGroup}
        answers={{}}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )
    fireEvent.keyDown(screen.getByRole("combobox", { name: "Câu 5" }), {
      key: "ArrowDown",
    })
    fireEvent.click(screen.getByRole("option", { name: "A: Library" }))
    expect(onAnswer).toHaveBeenCalledWith("q-lb", "A")

    onAnswer.mockClear()
    rerender(
      <StandardGroupRenderer
        group={labellingGroup}
        answers={{ "q-lb": { value: "A", updatedAt: 1, dirty: true } }}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )
    fireEvent.keyDown(screen.getByRole("combobox", { name: "Câu 5" }), {
      key: "ArrowDown",
    })
    fireEvent.click(screen.getByRole("option", { name: "— Chọn nhãn —" }))
    expect(onAnswer).toHaveBeenCalledWith("q-lb", "")
    expect(
      screen.getByRole("combobox", { name: "Câu 5" }).className
    ).toContain("max-w-full")
  }, 15_000)

  it("UnplacedQuestionsList với promptDoc + highlightable={true} không tạo span div hoặc p lồng sai chuẩn", () => {
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})

    const promptDoc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Unplaced rich question" }],
        },
      ],
    }

    const { container } = render(
      <HighlightLayer sectionIndex={0}>
        <UnplacedQuestionsList
          questions={[
            {
              id: "q-unplaced-1",
              questionNumber: 6,
              prompt: "Fallback",
              promptDoc,
            },
          ]}
          answers={{}}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
          highlightable
        />
      </HighlightLayer>
    )

    expect(screen.getByText("Unplaced rich question")).toBeTruthy()
    expect(
      container.querySelector('[data-hl-target="q-q-unplaced-1"]')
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
})
