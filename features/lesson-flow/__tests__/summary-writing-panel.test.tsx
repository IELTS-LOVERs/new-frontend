import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { SummaryWritingPanel } from "@/features/lesson-flow/components/summary-writing-panel"
import type { SerializedLessonCard } from "@/lib/api/types"

const targetCards: SerializedLessonCard[] = [
  {
    id: "c1",
    _id: "c1",
    word: "technology",
    meaning: "công nghệ",
  },
  {
    id: "c2",
    _id: "c2",
    word: "mitigate",
    meaning: "giảm nhẹ",
  },
]

function makeWords(count: number): string {
  return Array.from({ length: count }, (_, i) => `word${i}`).join(" ")
}

describe("SummaryWritingPanel", () => {
  afterEach(() => {
    cleanup()
  })

  it("shows accurate word meter colors at 99, 100, 120, and 121 words", () => {
    const baseProps = {
      task: {
        promptDoc: null,
        promptText: "Summarize the passage.",
        minWords: 100,
        maxWords: 120,
        outlineHints: ["Nêu ý chính đoạn 1"],
        targetCardIds: ["c1", "c2"],
      },
      cards: targetCards,
      usedCardIds: [],
      onSummaryTextChange: () => {},
      onUsedCardIdsChange: () => {},
      onComplete: () => {},
    }

    const { rerender } = render(
      <SummaryWritingPanel {...baseProps} summaryText={makeWords(99)} />
    )
    expect(screen.getByTestId("word-range-meter").getAttribute("data-zone")).toBe("under")
    expect(screen.getByTestId("summary-word-count").textContent).toContain("99")

    rerender(<SummaryWritingPanel {...baseProps} summaryText={makeWords(100)} />)
    expect(screen.getByTestId("word-range-meter").getAttribute("data-zone")).toBe("in_range")

    rerender(<SummaryWritingPanel {...baseProps} summaryText={makeWords(120)} />)
    expect(screen.getByTestId("word-range-meter").getAttribute("data-zone")).toBe("in_range")

    rerender(<SummaryWritingPanel {...baseProps} summaryText={makeWords(121)} />)
    expect(screen.getByTestId("word-range-meter").getAttribute("data-zone")).toBe("over")
  })

  it("auto-detects inflected words like 'technologies' for target card 'technology'", () => {
    const onUsedCardIdsChange = vi.fn()
    render(
      <SummaryWritingPanel
        task={{
          promptDoc: null,
          promptText: "Summarize.",
          minWords: 100,
          maxWords: 120,
          outlineHints: [],
          targetCardIds: ["c1", "c2"],
        }}
        cards={targetCards}
        summaryText="Modern technologies are changing the way cities mitigate pollution."
        usedCardIds={[]}
        onSummaryTextChange={() => {}}
        onUsedCardIdsChange={onUsedCardIdsChange}
        onComplete={() => {}}
      />
    )

    expect(
      screen.getByTestId("target-card-c1").getAttribute("data-vocab-detected")
    ).toBe("true")
    expect(
      screen.getByTestId("target-card-c2").getAttribute("data-vocab-detected")
    ).toBe("true")

    // Checkbox remains manual: clicking toggles usedCardIds
    const checkbox = screen.getByRole("checkbox", { name: /technology/i })
    expect(checkbox).not.toBeChecked()
    fireEvent.click(checkbox)
    expect(onUsedCardIdsChange).toHaveBeenCalledWith(["c1"])
  })

  it("requires confirmation dialog when completing out of word range, and completes directly when in range", () => {
    const onComplete = vi.fn()
    const { rerender } = render(
      <SummaryWritingPanel
        task={{
          promptDoc: null,
          promptText: "Summarize.",
          minWords: 100,
          maxWords: 120,
          outlineHints: [],
          targetCardIds: ["c1"],
        }}
        cards={targetCards}
        summaryText={makeWords(45)}
        usedCardIds={[]}
        onSummaryTextChange={() => {}}
        onUsedCardIdsChange={() => {}}
        onComplete={onComplete}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Đánh dấu hoàn thành" }))
    expect(onComplete).not.toHaveBeenCalled()
    expect(screen.getByText(/Nộp dù chưa đúng độ dài/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: /Nộp dù chưa đúng độ dài/i }))
    expect(onComplete).toHaveBeenCalledTimes(1)

    onComplete.mockReset()
    rerender(
      <SummaryWritingPanel
        task={{
          promptDoc: null,
          promptText: "Summarize.",
          minWords: 100,
          maxWords: 120,
          outlineHints: [],
          targetCardIds: ["c1"],
        }}
        cards={targetCards}
        summaryText={makeWords(110)}
        usedCardIds={[]}
        onSummaryTextChange={() => {}}
        onUsedCardIdsChange={() => {}}
        onComplete={onComplete}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Đánh dấu hoàn thành" }))
    expect(onComplete).toHaveBeenCalledTimes(1)
  })
})
