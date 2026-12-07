import * as React from "react"
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { HighlightLayer } from "@/features/exam-engine/components/highlight-layer"
import {
  HL_TARGET_ATTR,
  getSelectionOffsets,
  type ExamHighlightItem,
} from "@/features/exam-engine/lib/highlight"
import type { RichDoc } from "@/lib/api/types"
import {
  PLAIN_TEXT_WALK_OPTS,
  SELECTABLE_WALK_OPTS,
  richDocToPlainText,
  walkRichDocText,
} from "./plain-text"
import { SelectableRichDoc } from "./selectable"

const complexDoc: RichDoc = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Schedule" }],
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: "Intro before table." }],
    },
    {
      type: "image",
      attrs: {
        mediaId: "507f1f77bcf86cd799439011",
        alt: "Diagram alt text",
        caption: "Figure 1: Must not add DOM text in SelectableRichDoc",
        widthPct: 80,
      },
    },
    {
      type: "table",
      content: [
        {
          type: "tableRow",
          content: [
            {
              type: "tableHeader",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Col A" }] }],
            },
            {
              type: "tableHeader",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Col B" }] }],
            },
            {
              type: "tableHeader",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Col C" }] }],
            },
          ],
        },
        {
          type: "tableRow",
          content: [
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "R1C1" }] }],
            },
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "R1C2" }] }],
            },
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "R1C3" }] }],
            },
          ],
        },
        {
          type: "tableRow",
          content: [
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "R2C1" }] }],
            },
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "R2C2" }] }],
            },
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Target Cell" }] }],
            },
          ],
        },
      ],
    },
    {
      type: "codeBlock",
      content: [{ type: "text", text: "const x = 42;" }],
    },
    {
      type: "paragraph",
      content: [{ type: "text", text: "After table paragraph." }],
    },
  ],
}

describe("walkRichDocText offset split", () => {
  it("keeps SELECTABLE_WALK_OPTS empty separators and emits 0 chars for image", () => {
    expect(SELECTABLE_WALK_OPTS).toEqual({
      blockSep: "",
      cellSep: "",
      rowSep: "",
      listPrefix: false,
    })
    expect(PLAIN_TEXT_WALK_OPTS).toEqual({
      blockSep: "\n\n",
      cellSep: "\t",
      rowSep: "\n",
      listPrefix: true,
    })

    const selectableText = walkRichDocText(complexDoc, SELECTABLE_WALK_OPTS)
    expect(selectableText).toBe(
      "ScheduleIntro before table.Col ACol BCol CR1C1R1C2R1C3R2C1R2C2Target Cellconst x = 42;After table paragraph."
    )
    expect(selectableText).not.toContain("Diagram alt text")
    expect(selectableText).not.toContain("Figure 1")

    const plainText = richDocToPlainText(complexDoc)
    expect(plainText).toBe(
      "Schedule\n\nIntro before table.\n\nCol A\tCol B\tCol C\nR1C1\tR1C2\tR1C3\nR2C1\tR2C2\tTarget Cell\n\nconst x = 42;\n\nAfter table paragraph."
    )
  })

  it("matches SelectableRichDoc DOM textContent and Range offsets 1:1 across tables, codeBlock and images", () => {
    const richMedia = {
      "507f1f77bcf86cd799439011": "https://cdn.example.com/diagram.png",
    }
    const expectedText = walkRichDocText(complexDoc, SELECTABLE_WALK_OPTS)
    const targetStart = expectedText.indexOf("Target Cell")
    const afterStart = expectedText.indexOf("After table")

    const items: ExamHighlightItem[] = [
      {
        id: "hl-cell",
        sectionIndex: 0,
        targetId: "passage",
        start: targetStart,
        end: targetStart + "Target Cell".length,
        text: "Target Cell",
        createdAt: 1,
      },
      {
        id: "hl-after",
        sectionIndex: 0,
        targetId: "passage",
        start: afterStart,
        end: afterStart + "After table".length,
        text: "After table",
        createdAt: 2,
      },
    ]

    const Layer = HighlightLayer as React.ComponentType<
      Omit<React.ComponentProps<typeof HighlightLayer>, "children">
    >
    const { container } = render(
      React.createElement(
        Layer,
        {
          sectionIndex: 0,
          items,
          onItemsChange: () => {},
        },
        React.createElement(SelectableRichDoc, {
          targetId: "passage",
          doc: complexDoc,
          richMedia,
        })
      )
    )

    const root = container.querySelector(`[${HL_TARGET_ATTR}="passage"]`) as HTMLElement
    expect(root).not.toBeNull()
    // Zero DOM text nodes for image inside [data-hl-target]
    expect(root.textContent).toBe(expectedText)
    expect(root.querySelector("figcaption")).toBeNull()
    const img = root.querySelector("img") as HTMLImageElement | null
    expect(img?.getAttribute("src")).toBe("https://cdn.example.com/diagram.png")
    expect(img?.getAttribute("alt")).toBe("Diagram alt text")

    // Highlights in table cell (2,3) and paragraph after table match exactly
    expect(root.querySelector('mark[data-hl-id="hl-cell"]')?.textContent).toBe("Target Cell")
    expect(root.querySelector('mark[data-hl-id="hl-after"]')?.textContent).toBe("After table")

    // DOM Range selection in cell (2,3) produces identical offsets to walkRichDocText
    const cellMark = root.querySelector('mark[data-hl-id="hl-cell"]')!
    const textNode = cellMark.firstChild as Text
    const range = document.createRange()
    range.setStart(textNode, 0)
    range.setEnd(textNode, textNode.length)
    const offsets = getSelectionOffsets(range, root)
    expect(offsets).toEqual({
      start: targetStart,
      end: targetStart + "Target Cell".length,
    })
    expect(expectedText.slice(offsets!.start, offsets!.end)).toBe("Target Cell")
  })
})
