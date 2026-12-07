import * as React from "react"
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { HighlightLayer } from "@/features/exam-engine/components/highlight-layer"
import {
  HL_TARGET_ATTR,
  getSelectionOffsets,
} from "@/features/exam-engine/lib/highlight"
import type { RichDoc } from "@/lib/api/types"
import {
  extractPastedImagesFromHtml,
  uploadPastedImagesWithLimit,
} from "./extensions/paste-images"
import { SELECTABLE_WALK_OPTS, walkRichDocText } from "./plain-text"
import { SelectableRichDoc } from "./selectable"
import { cleanPastedHtml } from "./word-paste"

function findTextNodeContaining(
  root: HTMLElement,
  needle: string
): { node: Text; start: number } | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let current = walker.nextNode()
  while (current) {
    const textNode = current as Text
    const idx = (textNode.nodeValue ?? "").indexOf(needle)
    if (idx !== -1) {
      return { node: textNode, start: idx }
    }
    current = walker.nextNode()
  }
  return null
}

describe("Phase 2 Challenger — Highlight Offset Parity across Table Cells, Images & Active Marks", () => {
  afterEach(() => {
    cleanup()
  })

  it("maintains exact Range.toString() and walkRichDocText character parity across table cells, image zero-text nodes, and active highlights", () => {
    const doc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Intro before image." }],
        },
        {
          type: "image",
          attrs: {
            mediaId: "507f1f77bcf86cd799439051",
            alt: "Alt text must not enter DOM text",
            caption: "Caption must not enter DOM text",
            widthPct: 60,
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
                  attrs: { colspan: 2 },
                  content: [{ type: "paragraph", content: [{ type: "text", text: "Merged Header" }] }],
                },
              ],
            },
            {
              type: "tableRow",
              content: [
                {
                  type: "tableCell",
                  content: [{ type: "paragraph", content: [{ type: "text", text: "Alpha" }] }],
                },
                {
                  type: "tableCell",
                  content: [{ type: "paragraph", content: [{ type: "text", text: "BetaGamma" }] }],
                },
              ],
            },
          ],
        },
        {
          type: "paragraph",
          content: [{ type: "text", text: "Trailing text." }],
        },
      ],
    }

    const expected = walkRichDocText(doc, SELECTABLE_WALK_OPTS)
    expect(expected).toBe("Intro before image.Merged HeaderAlphaBetaGammaTrailing text.")

    const betaStart = expected.indexOf("Beta")
    const Layer = HighlightLayer as React.ComponentType<
      Omit<React.ComponentProps<typeof HighlightLayer>, "children">
    >

    const { container } = render(
      React.createElement(
        Layer,
        {
          sectionIndex: 0,
          items: [
            {
              id: "hl-1",
              sectionIndex: 0,
              targetId: "passage",
              start: betaStart,
              end: betaStart + "Beta".length,
              text: "Beta",
              note: "Table highlight",
              createdAt: 1,
            },
          ],
          onItemsChange: () => {},
        },
        React.createElement(SelectableRichDoc, {
          targetId: "passage",
          doc,
          richMedia: {
            "507f1f77bcf86cd799439051": "https://cdn.example.com/diagram.png",
          },
        })
      )
    )

    const root = container.querySelector(`[${HL_TARGET_ATTR}="passage"]`) as HTMLElement
    expect(root.textContent).toBe(expected)

    // Verify <img> exists and emits zero DOM text nodes
    const imgEl = root.querySelector("img")
    expect(imgEl).not.toBeNull()
    expect(imgEl?.textContent).toBe("")
    expect(root.textContent).not.toContain("Alt text must not enter DOM text")
    expect(root.textContent).not.toContain("Caption must not enter DOM text")

    // Cross-boundary selection: from "Alpha" in cell 1 across "Beta" (<mark>) into "Gamma" in cell 2
    const alphaNode = findTextNodeContaining(root, "Alpha")
    const gammaNode = findTextNodeContaining(root, "Gamma")
    expect(alphaNode).not.toBeNull()
    expect(gammaNode).not.toBeNull()

    const crossRange = document.createRange()
    crossRange.setStart(alphaNode!.node, 0)
    crossRange.setEnd(gammaNode!.node, "Gamma".length)
    expect(crossRange.toString()).toBe("AlphaBetaGamma")

    const crossOffsets = getSelectionOffsets(crossRange, root)
    expect(crossOffsets).not.toBeNull()
    expect(expected.slice(crossOffsets!.start, crossOffsets!.end)).toBe("AlphaBetaGamma")

    // Selection across image node ("before image." -> "Merged")
    const beforeNode = findTextNodeContaining(root, "before image.")
    const headerNode = findTextNodeContaining(root, "Merged")
    const imgSpanRange = document.createRange()
    imgSpanRange.setStart(beforeNode!.node, beforeNode!.start)
    imgSpanRange.setEnd(headerNode!.node, "Merged".length)
    expect(imgSpanRange.toString()).toBe("before image.Merged")

    const imgSpanOffsets = getSelectionOffsets(imgSpanRange, root)
    expect(expected.slice(imgSpanOffsets!.start, imgSpanOffsets!.end)).toBe("before image.Merged")
  })
})

describe("Phase 2 Challenger — word-paste Limits, Concurrency & Security", () => {
  it("caps extracted pasted images at 15 and uploads at most 15 with concurrency <= 3", async () => {
    const tinyPng =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
    const twentyImgsHtml = `<p>${Array.from({ length: 20 }, (_, i) => `<img src="${tinyPng}" alt="img-${i}">`).join("")}</p>`

    const extracted = extractPastedImagesFromHtml(twentyImgsHtml)
    expect(extracted.images).toHaveLength(15)
    expect(extracted.truncatedCount).toBe(5)

    let inFlight = 0
    let maxInFlight = 0
    const uploader = vi.fn(async (file: File) => {
      inFlight += 1
      maxInFlight = Math.max(maxInFlight, inFlight)
      await new Promise((r) => setTimeout(r, 10))
      inFlight -= 1
      return {
        mediaId: "507f1f77bcf86cd799439011",
        previewUrl: `https://cdn.example.com/${file.name}`,
      }
    })

    const files = Array.from({ length: 20 }, (_, i) => new File(["x"], `f-${i}.png`, { type: "image/png" }))
    const settled = await uploadPastedImagesWithLimit(files, uploader)
    expect(settled).toHaveLength(15)
    expect(uploader).toHaveBeenCalledTimes(15)
    expect(maxInFlight).toBeLessThanOrEqual(3)
  })

  it("strips relative x.png, javascript:, data:image/svg+xml and replaces https:// cleanly", () => {
    const cleaned = cleanPastedHtml(`
      <p>Rel:<img src="x.png" alt="rel"></p>
      <p>Js:<img src="javascript:alert(1)" alt="js"></p>
      <p>Svg:<img src="data:image/svg+xml;base64,PHN2Zz4=" alt="svg"></p>
      <p>Ext:<img src="https://example.com/pic.png" alt="ext"></p>
    `)

    expect(cleaned).not.toContain("x.png")
    expect(cleaned).not.toContain("javascript:")
    expect(cleaned).not.toContain("svg+xml")
    expect(cleaned).not.toContain("<img")
    expect(cleaned).toContain("[Hình ảnh chưa tải được — dùng nút Chèn ảnh]")
  })
})
