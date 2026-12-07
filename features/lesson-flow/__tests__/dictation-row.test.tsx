import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DictationRow } from "@/features/lesson-flow/components/dictation-row"
import type { CandidateDictationSegment, LessonCheckResultItem } from "@/lib/api/types"

const segment: CandidateDictationSegment = {
  id: "seg-1",
  sectionId: "sec-1",
  order: 1,
  speaker: "Librarian",
  startSec: 12,
  endSec: 20,
  clozeText: "The {{b1}} opens at {{b2}} every day.",
  blankKeys: ["b1", "b2"],
}

describe("DictationRow", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders speaker badge and inline serif inputs with spellCheck=false", () => {
    render(
      <DictationRow
        segment={segment}
        answers={{ "seg-1:b1": "library", "seg-1:b2": "" }}
        isActive={false}
        onAnswerChange={() => {}}
        onPlaySegment={() => {}}
      />
    )

    expect(screen.getByText("Librarian")).toBeInTheDocument()
    const inputs = screen.getAllByRole("textbox")
    expect(inputs).toHaveLength(2)
    expect((inputs[0] as HTMLInputElement).value).toBe("library")
    expect(inputs[0]).toHaveAttribute("spellcheck", "false")
    expect(inputs[0].className).toContain("font-serif")
  })

  it("plays segment on row click and replays on Ctrl+Space", () => {
    const onPlaySegment = vi.fn()
    const onReplayCurrent = vi.fn()
    const onAnswerChange = vi.fn()

    const { container } = render(
      <DictationRow
        segment={segment}
        answers={{}}
        isActive={true}
        onAnswerChange={onAnswerChange}
        onPlaySegment={onPlaySegment}
        onReplayCurrent={onReplayCurrent}
      />
    )

    const row = container.querySelector('[data-segment-id="seg-1"]') as HTMLElement
    expect(row.className).toContain("border-l-primary")

    fireEvent.click(row)
    expect(onPlaySegment).toHaveBeenCalledWith(segment)

    const firstInput = screen.getAllByRole("textbox")[0]
    fireEvent.change(firstInput, { target: { value: "museum" } })
    expect(onAnswerChange).toHaveBeenCalledWith("seg-1:b1", "museum")

    fireEvent.keyDown(firstInput, { key: " ", code: "Space", ctrlKey: true })
    expect(onReplayCurrent).toHaveBeenCalled()
  })

  it("shows right/wrong status and accepted answers beneath wrong blanks", () => {
    const results: Record<string, LessonCheckResultItem> = {
      "seg-1:b1": { key: "seg-1:b1", isCorrect: true, acceptedAnswers: ["library"] },
      "seg-1:b2": {
        key: "seg-1:b2",
        isCorrect: false,
        acceptedAnswers: ["9 am", "9:00 am"],
      },
    }

    render(
      <DictationRow
        segment={segment}
        answers={{ "seg-1:b1": "library", "seg-1:b2": "8 am" }}
        resultsByKey={results}
        isActive={false}
        onAnswerChange={() => {}}
        onPlaySegment={() => {}}
      />
    )

    const inputs = screen.getAllByRole("textbox")
    expect(inputs[0].getAttribute("data-status")).toBe("correct")
    expect(inputs[1].getAttribute("data-status")).toBe("wrong")
    expect(screen.getByText(/9 am \/ 9:00 am/)).toBeInTheDocument()
  })
})
