import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import type { RichDoc } from "@/lib/api/types"
import { RichDocView } from "./render"
import { RICH_HIGHLIGHT_COLORS, RICH_TEXT_COLORS } from "./schema"

describe("RichDocView table, image, codeBlock and colors", () => {
  it("renders table inside .rich-table-scroll without dangerouslySetInnerHTML", () => {
    const doc: RichDoc = {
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
                  attrs: { colspan: 2 },
                  content: [{ type: "paragraph", content: [{ type: "text", text: "Header" }] }],
                },
              ],
            },
            {
              type: "tableRow",
              content: [
                {
                  type: "tableCell",
                  content: [{ type: "paragraph", content: [{ type: "text", text: "Cell 1" }] }],
                },
                {
                  type: "tableCell",
                  content: [{ type: "paragraph", content: [{ type: "text", text: "Cell 2" }] }],
                },
              ],
            },
          ],
        },
        {
          type: "codeBlock",
          content: [{ type: "text", text: "const a = 1" }],
        },
      ],
    }

    const { container } = render(<RichDocView doc={doc} />)
    const wrapper = container.querySelector(".rich-table-scroll")
    expect(wrapper).not.toBeNull()
    expect(wrapper?.querySelector("thead th")?.getAttribute("colspan")).toBe("2")
    expect(wrapper?.querySelectorAll("tbody td").length).toBe(2)
    expect(container.querySelector("pre code")?.textContent).toBe("const a = 1")
  })

  it("renders images strictly from richMedia[mediaId] and shows fallback when missing", () => {
    const doc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "image",
          attrs: {
            mediaId: "507f1f77bcf86cd799439011",
            src: "https://evil.example.com/should-be-ignored.png",
            alt: "Map diagram",
            caption: "Figure 2",
            widthPct: 75,
          },
        },
        {
          type: "image",
          attrs: {
            mediaId: "507f1f77bcf86cd799439099",
            alt: "Missing diagram",
          },
        },
      ],
    }

    const { container } = render(
      <RichDocView
        doc={doc}
        richMedia={{
          "507f1f77bcf86cd799439011": "https://cdn.ieltslovers.vn/signed-map.png",
        }}
      />
    )

    const imgs = container.querySelectorAll("img")
    expect(imgs).toHaveLength(1)
    expect(imgs[0]?.getAttribute("src")).toBe("https://cdn.ieltslovers.vn/signed-map.png")
    expect(imgs[0]?.getAttribute("alt")).toBe("Map diagram")
    expect(container.textContent).toContain("Figure 2")
    expect(container.textContent).toContain("Hình ảnh chưa sẵn sàng")
  })

  it("applies RICH_COLOR_PALETTE colors and highlights while ignoring untrusted colors", () => {
    const validText = RICH_TEXT_COLORS[3]
    const validHighlight = RICH_HIGHLIGHT_COLORS[1]

    const doc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "Sapphire",
              marks: [{ type: "textStyle", attrs: { color: validText } }],
            },
            {
              type: "text",
              text: "Marked",
              marks: [{ type: "highlight", attrs: { color: validHighlight } }],
            },
            {
              type: "text",
              text: "Unsafe",
              marks: [
                { type: "textStyle", attrs: { color: "#ff00ff" } },
                { type: "highlight", attrs: { color: "#123456" } },
              ],
            },
          ],
        },
      ],
    }

    const { container } = render(<RichDocView doc={doc} />)
    const spans = Array.from(container.querySelectorAll("span[style]")) as HTMLElement[]
    expect(spans.some((s) => s.style.color !== "")).toBe(true)

    const marks = Array.from(container.querySelectorAll("mark")) as HTMLElement[]
    expect(marks[0]?.style.backgroundColor).not.toBe("")
    expect(marks[1]?.style.backgroundColor).toBe("")
  })
})
