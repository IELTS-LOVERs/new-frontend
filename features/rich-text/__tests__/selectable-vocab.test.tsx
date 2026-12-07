import * as React from "react"
import { cleanup, fireEvent, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { HighlightLayer } from "@/features/exam-engine/components/highlight-layer"
import {
  HL_TARGET_ATTR,
  getSelectionOffsets,
  type ExamHighlightItem,
} from "@/features/exam-engine/lib/highlight"
import { SELECTABLE_WALK_OPTS, walkRichDocText } from "@/features/rich-text/plain-text"
import { SelectableRichDoc } from "@/features/rich-text/selectable"
import type { RichDoc } from "@/lib/api/types"

const sampleDoc: RichDoc = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Urban " },
        { type: "text", text: "microforests", marks: [{ type: "bold" }] },
        { type: "text", text: " improve long-term " },
        { type: "text", text: "sustainability" },
        { type: "text", text: " in cities." },
      ],
    },
  ],
}

describe("SelectableRichDoc vocabCards decoration", () => {
  afterEach(() => {
    cleanup()
    window.getSelection()?.removeAllRanges()
  })

  it("adds zero characters and preserves exact textContent and Range offsets", () => {
    const expectedText = walkRichDocText(sampleDoc, SELECTABLE_WALK_OPTS)
    const vocabCards = [
      { id: "card-1", word: "microforests" },
      { id: "card-2", word: "sustainability" },
    ]

    const { container: plainContainer } = render(
      <HighlightLayer sectionIndex={0} items={[]} onItemsChange={() => {}}>
        <SelectableRichDoc targetId="passage" doc={sampleDoc} />
      </HighlightLayer>
    )
    const plainRoot = plainContainer.querySelector(`[${HL_TARGET_ATTR}="passage"]`) as HTMLElement

    const { container: vocabContainer } = render(
      <HighlightLayer sectionIndex={0} items={[]} onItemsChange={() => {}}>
        <SelectableRichDoc
          targetId="passage-vocab"
          doc={sampleDoc}
          vocabCards={vocabCards}
        />
      </HighlightLayer>
    )
    const vocabRoot = vocabContainer.querySelector(
      `[${HL_TARGET_ATTR}="passage-vocab"]`
    ) as HTMLElement

    expect(plainRoot.textContent).toBe(expectedText)
    expect(vocabRoot.textContent).toBe(expectedText)
    expect(vocabRoot.querySelector('[data-vocab-card-id="card-1"]')?.textContent).toBe(
      "microforests"
    )
    expect(vocabRoot.querySelector('[data-vocab-card-id="card-2"]')?.textContent).toBe(
      "sustainability"
    )

    // Verify Range offsets for text after decorated vocab words match identically
    const findRangeFor = (root: HTMLElement, target: string) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      let node = walker.nextNode()
      while (node) {
        const idx = (node.nodeValue ?? "").indexOf(target)
        if (idx !== -1) {
          const r = document.createRange()
          r.setStart(node, idx)
          r.setEnd(node, idx + target.length)
          return r
        }
        node = walker.nextNode()
      }
      return null
    }

    const r1 = findRangeFor(plainRoot, "in cities")!
    const r2 = findRangeFor(vocabRoot, "in cities")!
    expect(getSelectionOffsets(r1, plainRoot)).toEqual(getSelectionOffsets(r2, vocabRoot))
    expect(
      expectedText.slice(
        getSelectionOffsets(r2, vocabRoot)!.start,
        getSelectionOffsets(r2, vocabRoot)!.end
      )
    ).toBe("in cities")
  })

  it("keeps HighlightLayer <mark> offsets intact alongside vocabCards", () => {
    const expectedText = walkRichDocText(sampleDoc, SELECTABLE_WALK_OPTS)
    const start = expectedText.indexOf("microforests")
    const end = start + "microforests".length
    const items: ExamHighlightItem[] = [
      {
        id: "hl-1",
        sectionIndex: 0,
        targetId: "passage",
        start,
        end,
        text: "microforests",
        createdAt: 1,
      },
    ]

    const { container } = render(
      <HighlightLayer sectionIndex={0} items={items} onItemsChange={() => {}}>
        <SelectableRichDoc
          targetId="passage"
          doc={sampleDoc}
          vocabCards={[{ id: "card-1", word: "microforests" }]}
        />
      </HighlightLayer>
    )

    const root = container.querySelector(`[${HL_TARGET_ATTR}="passage"]`) as HTMLElement
    expect(root.textContent).toBe(expectedText)
    expect(root.querySelector('mark[data-hl-id="hl-1"]')?.textContent).toBe("microforests")
    expect(root.querySelector('[data-vocab-card-id="card-1"]')?.textContent).toBe("microforests")
  })

  it("calls onVocabCardClick on click when there is no active text selection", () => {
    const onVocabCardClick = vi.fn()
    const { container } = render(
      <SelectableRichDoc
        targetId="passage"
        doc={sampleDoc}
        vocabCards={[{ id: "card-1", word: "microforests" }]}
        onVocabCardClick={onVocabCardClick}
      />
    )

    const vocabEl = container.querySelector('[data-vocab-card-id="card-1"]') as HTMLElement
    fireEvent.click(vocabEl)
    expect(onVocabCardClick).toHaveBeenCalledWith("card-1")
  })
})
