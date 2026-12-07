import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { VocabularyItemDto } from "@/lib/api/types"
import { Flashcard } from "./flashcard"
import { ReviewRatingBar } from "./review-rating-bar"

const sampleCard: VocabularyItemDto = {
  id: "v1",
  userId: "u1",
  key: "mitigate",
  word: "mitigate",
  ipa: "/ˈmɪt.ɪ.ɡeɪt/",
  partOfSpeech: "verb",
  meaningVi: "làm giảm nhẹ, xoa dịu",
  meaningEn: "make less severe",
  examples: ["Trees mitigate summer heat."],
  contextSentence: "Policies can mitigate urban heat island effects.",
  synonyms: ["alleviate"],
  antonyms: ["aggravate"],
  imageUrl: "https://cdn.example.com/mitigate.jpg",
  audioUrl: null,
  tags: ["environment"],
  sources: [],
  srs: {
    repetitions: 0,
    interval: 0,
    easeFactor: 2.5,
    nextReviewAt: "2026-12-07T00:00:00.000Z",
    lastReviewedAt: null,
    lapses: 0,
  },
  status: "new",
  archivedAt: null,
  createdAt: "2026-12-07T00:00:00.000Z",
  updatedAt: "2026-12-07T00:00:00.000Z",
}

function Harness({
  onRate,
  hideImage = false,
}: {
  onRate: (q: 1 | 3 | 4 | 5) => void
  hideImage?: boolean
}) {
  const [flipped, setFlipped] = React.useState(false)
  return (
    <div>
      <Flashcard
        item={sampleCard}
        flipped={flipped}
        hideImage={hideImage}
        onToggleFlip={() => setFlipped((f) => !f)}
      />
      <ReviewRatingBar
        item={sampleCard}
        disabled={!flipped}
        onRate={onRate}
      />
    </div>
  )
}

describe("Flashcard & ReviewRatingBar", () => {
  afterEach(() => {
    cleanup()
  })

  it("flips on Space key and allows rating via keys 1–4 showing predicted intervals", () => {
    const onRate = vi.fn()
    render(<Harness onRate={onRate} />)

    expect(
      screen.getByRole("heading", { name: "mitigate" })
    ).toBeInTheDocument()
    expect(screen.getAllByText("/ˈmɪt.ɪ.ɡeɪt/").length).toBeGreaterThanOrEqual(1)
    expect(screen.getByAltText("mitigate")).toBeInTheDocument()

    // Keys 1-4 do nothing before flipping
    fireEvent.keyDown(window, { key: "3" })
    expect(onRate).not.toHaveBeenCalled()

    // Space flips card
    fireEvent.keyDown(window, { key: " " })
    expect(screen.getByText("làm giảm nhẹ, xoa dịu")).toBeInTheDocument()
    expect(
      screen.getByText("Policies can mitigate urban heat island effects.")
    ).toBeInTheDocument()

    // Interval labels visible underneath buttons
    expect(screen.getByText("10 phút")).toBeInTheDocument()
    expect(screen.getAllByText("1 ngày").length).toBeGreaterThanOrEqual(1)

    // Key 1 = Quên (q=1), Key 2 = Khó (q=3), Key 3 = Nhớ (q=4), Key 4 = Dễ (q=5)
    fireEvent.keyDown(window, { key: "1" })
    expect(onRate).toHaveBeenLastCalledWith(1)

    fireEvent.keyDown(window, { key: "2" })
    expect(onRate).toHaveBeenLastCalledWith(3)

    fireEvent.keyDown(window, { key: "3" })
    expect(onRate).toHaveBeenLastCalledWith(4)

    fireEvent.keyDown(window, { key: "4" })
    expect(onRate).toHaveBeenLastCalledWith(5)
  })

  it("hides image when hideImage=true", () => {
    render(<Harness onRate={vi.fn()} hideImage />)
    expect(screen.queryByAltText("mitigate")).toBeNull()
  })
})
