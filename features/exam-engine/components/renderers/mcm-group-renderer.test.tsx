import * as React from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { toast } from "sonner"
import type { CandidateQuestionGroup } from "@/lib/api/types"
import {
  MCMGroupRenderer,
  computeMaxSelections,
} from "./mcm-group-renderer"

vi.mock("sonner", () => ({
  toast: {
    warning: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
    success: vi.fn(),
  },
}))

const NOOP = () => {}

const OPTIONS = [
  { id: "A", text: "Solar power" },
  { id: "B", text: "Wind turbines" },
  { id: "C", text: "Tidal energy" },
  { id: "D", text: "Nuclear fusion" },
]

describe("computeMaxSelections & MCMGroupRenderer", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("computeMaxSelections clamps rawMax to questions.length or options.length with floor 1", () => {
    // Multi-question group clamps to questionCount
    expect(computeMaxSelections(5, 2, 4)).toBe(2)
    expect(computeMaxSelections(2, 3, 4)).toBe(2)
    // Single-question group clamps to optionCount when optionCount > 0
    expect(computeMaxSelections(5, 1, 3)).toBe(3)
    expect(computeMaxSelections(2, 1, 4)).toBe(2)
    // Floor at 1 even if rawMax <= 0 or questionCount === 0
    expect(computeMaxSelections(-2, 0, 0)).toBe(1)
    expect(computeMaxSelections(undefined, 0, 2)).toBe(2)
  })

  it("assigns and unassigns individual question slots in multi-question mode", () => {
    const onAnswer = vi.fn()
    const group: CandidateQuestionGroup = {
      id: "grp-mcm-multi",
      groupType: "multiple_choice_multiple",
      instructions: "Choose TWO letters.",
      config: { maxSelections: 2, options: OPTIONS },
      questions: [
        { id: "q-1", questionNumber: 1, prompt: "" },
        { id: "q-2", questionNumber: 2, prompt: "" },
      ],
    }

    const { rerender } = render(
      <MCMGroupRenderer
        group={group}
        options={OPTIONS}
        answers={{}}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )

    fireEvent.click(
      screen.getByText("Solar power").closest('[role="checkbox"]') as HTMLElement
    )
    expect(onAnswer).toHaveBeenCalledWith("q-1", "A")

    onAnswer.mockClear()
    rerender(
      <MCMGroupRenderer
        group={group}
        options={OPTIONS}
        answers={{
          "q-1": { value: "A", updatedAt: 1, dirty: true },
        }}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )

    fireEvent.click(
      screen.getByText("Wind turbines").closest('[role="checkbox"]') as HTMLElement
    )
    expect(onAnswer).toHaveBeenCalledWith("q-2", "B")

    // Clicking already selected A unassigns q-1
    onAnswer.mockClear()
    fireEvent.click(
      screen.getByText("Solar power").closest('[role="checkbox"]') as HTMLElement
    )
    expect(onAnswer).toHaveBeenCalledWith("q-1", "")
  })

  it("toggles comma-joined values in single-question mode and warns past maxSelections", () => {
    const onAnswer = vi.fn()
    const group: CandidateQuestionGroup = {
      id: "grp-mcm-single",
      groupType: "multiple_choice_multiple",
      instructions: "Choose TWO letters.",
      config: { maxSelections: 2, options: OPTIONS },
      questions: [{ id: "q-1", questionNumber: 1, prompt: "Pick two." }],
    }

    const { rerender } = render(
      <MCMGroupRenderer
        group={group}
        options={OPTIONS}
        answers={{
          "q-1": { value: "A", updatedAt: 1, dirty: true },
        }}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )

    fireEvent.click(
      screen.getByText("Wind turbines").closest('[role="checkbox"]') as HTMLElement
    )
    expect(onAnswer).toHaveBeenCalledWith("q-1", "A, B")

    onAnswer.mockClear()
    rerender(
      <MCMGroupRenderer
        group={group}
        options={OPTIONS}
        answers={{
          "q-1": { value: "A, B", updatedAt: 1, dirty: true },
        }}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )

    fireEvent.click(
      screen.getByText("Tidal energy").closest('[role="checkbox"]') as HTMLElement
    )
    expect(toast.warning).toHaveBeenCalledWith(
      "Bạn chỉ được chọn tối đa 2 đáp án"
    )
    expect(onAnswer).not.toHaveBeenCalled()

    // Deselect A -> leaves B
    fireEvent.click(
      screen.getByText("Solar power").closest('[role="checkbox"]') as HTMLElement
    )
    expect(onAnswer).toHaveBeenCalledWith("q-1", "B")
  })

  it("suppresses click toggle when user has an active text selection", () => {
    const onAnswer = vi.fn()
    const spy = vi.spyOn(window, "getSelection").mockReturnValue({
      toString: () => "Solar",
    } as Selection)

    const group: CandidateQuestionGroup = {
      id: "grp-mcm-sel",
      groupType: "multiple_choice_multiple",
      instructions: "Choose TWO.",
      config: { maxSelections: 2, options: OPTIONS },
      questions: [{ id: "q-1", questionNumber: 1, prompt: "" }],
    }

    render(
      <MCMGroupRenderer
        group={group}
        options={OPTIONS}
        answers={{}}
        flagged={{}}
        onAnswer={onAnswer}
        onToggleFlag={NOOP}
      />
    )

    fireEvent.click(
      screen.getByText("Solar power").closest('[role="checkbox"]') as HTMLElement
    )
    expect(onAnswer).not.toHaveBeenCalled()
    spy.mockRestore()
  })
})
