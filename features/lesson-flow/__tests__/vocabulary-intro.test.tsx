import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { VocabularyIntro } from "@/features/lesson-flow/components/vocabulary-intro"
import type { RichDoc, SerializedLessonCard } from "@/lib/api/types"

const cards: SerializedLessonCard[] = [
  {
    id: "c1",
    _id: "c1",
    word: "resilient",
    phonetic: "/rɪˈzɪliənt/",
    partOfSpeech: "adjective",
    meaning: "kiên cường, phục hồi nhanh",
  },
]

const introWithTable: RichDoc = {
  type: "doc",
  content: [
    {
      type: "table",
      content: [
        {
          type: "tableRow",
          content: [
            {
              type: "tableHeader",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Từ khóa" }] }],
            },
            {
              type: "tableHeader",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Ngữ cảnh" }] }],
            },
          ],
        },
        {
          type: "tableRow",
          content: [
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "resilient" }] }],
            },
            {
              type: "tableCell",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Coastal cities must remain resilient." }],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}

describe("VocabularyIntro", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders table nodes in introDoc as proper HTML tables and decorates target words inside cells", () => {
    const { container } = render(
      <VocabularyIntro introDoc={introWithTable} cards={cards} />
    )

    const table = container.querySelector("table")
    expect(table).not.toBeNull()
    expect(container.querySelectorAll("thead th")).toHaveLength(2)
    expect(container.querySelectorAll("tbody td")).toHaveLength(2)

    const vocabButtons = container.querySelectorAll('button[data-vocab-card-id="c1"]')
    expect(vocabButtons.length).toBeGreaterThanOrEqual(2)

    fireEvent.click(vocabButtons[0])
    expect(screen.getByText("Chi tiết từ vựng")).toBeInTheDocument()
    expect(screen.getAllByText("kiên cường, phục hồi nhanh").length).toBeGreaterThanOrEqual(1)
  })
})
