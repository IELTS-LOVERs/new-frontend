import { describe, expect, it } from "vitest"
import { Editor } from "@tiptap/core"

import {
  clampFontSize,
  FONT_SIZE_OPTIONS,
  clampLineHeight,
  LINE_HEIGHT_OPTIONS,
  clampTextAlign,
  textAlignStyle,
  blockStyle,
  RICH_TEXT_COLORS,
  RICH_HIGHLIGHT_COLORS,
  RICH_COLOR_PALETTE,
  clampRichTextColor,
  clampRichHighlightColor,
  createRichTextExtensions,
} from "./schema"

describe("clampFontSize", () => {
  it("accepts values inside the toolbar scale", () => {
    for (const size of FONT_SIZE_OPTIONS) {
      expect(clampFontSize(`${size}px`)).toBe(`${size}px`)
    }
  })

  it("clamps free-form values into 12–28px", () => {
    expect(clampFontSize("8px")).toBe("12px")
    expect(clampFontSize("999px")).toBe("28px")
    expect(clampFontSize(20)).toBe("20px")
    expect(clampFontSize("17.4pt")).toBe("17px")
  })

  it("ignores empty and invalid values", () => {
    expect(clampFontSize(null)).toBeNull()
    expect(clampFontSize("")).toBeNull()
    expect(clampFontSize("large")).toBeNull()
  })
})

describe("clampTextAlign", () => {
  it("accepts the toolbar alignments, case and whitespace included", () => {
    expect(clampTextAlign("left")).toBe("left")
    expect(clampTextAlign(" Center ")).toBe("center")
    expect(clampTextAlign("RIGHT")).toBe("right")
  })

  it("rejects anything not offered by the toolbar", () => {
    expect(clampTextAlign("justify")).toBeNull()
    expect(clampTextAlign("sideways")).toBeNull()
    expect(clampTextAlign(null)).toBeNull()
    expect(clampTextAlign(undefined)).toBeNull()
    expect(clampTextAlign(2)).toBeNull()
  })
})

describe("textAlignStyle", () => {
  it("returns an inline style only for a valid alignment", () => {
    expect(textAlignStyle("center")).toEqual({ textAlign: "center" })
    expect(textAlignStyle("bogus")).toBeUndefined()
    expect(textAlignStyle(undefined)).toBeUndefined()
  })
})

describe("clampLineHeight & blockStyle", () => {
  it("accepts toolbar line-height options and clamps numbers into 1.0–3.0", () => {
    for (const lh of LINE_HEIGHT_OPTIONS) {
      expect(clampLineHeight(lh)).toBe(String(Number.parseFloat(lh)))
    }
    expect(clampLineHeight("0.5")).toBe("1")
    expect(clampLineHeight("9")).toBe("3")
    expect(clampLineHeight("1.5")).toBe("1.5")
    expect(clampLineHeight("expression(1)")).toBeNull()
    expect(clampLineHeight(null)).toBeNull()
  })

  it("merges textAlign and lineHeight safely in blockStyle", () => {
    expect(blockStyle({ textAlign: "center", lineHeight: "1.8" })).toEqual({
      textAlign: "center",
      lineHeight: "1.8",
    })
    expect(blockStyle({ lineHeight: "2.0" })).toEqual({ lineHeight: "2" })
    expect(blockStyle({})).toBeUndefined()
  })
})

describe("RICH_COLOR_PALETTE & schema extensions", () => {
  it("exposes exact 10 text colors and 10 highlight colors", () => {
    expect(RICH_TEXT_COLORS).toEqual([
      "#11161f",
      "#3f495a",
      "#5a6577",
      "#1749b8",
      "#0f766e",
      "#145900",
      "#8c4d07",
      "#b83b14",
      "#c9303a",
      "#0b4f63",
    ])
    expect(RICH_HIGHLIGHT_COLORS).toEqual([
      "#fef08a",
      "#b9d7ff",
      "#9ae2f4",
      "#a9e2d6",
      "#bce0bb",
      "#fae19e",
      "#ffc7a1",
      "#ffc4be",
      "#ffc0d7",
      "#e2e2e2",
    ])
    expect(RICH_COLOR_PALETTE.text).toEqual(RICH_TEXT_COLORS)
    expect(RICH_COLOR_PALETTE.highlight).toEqual(RICH_HIGHLIGHT_COLORS)

    expect(clampRichTextColor("#1749B8")).toBe("#1749b8")
    expect(clampRichTextColor("rgb(23, 73, 184)")).toBe("#1749b8")
    expect(clampRichTextColor("#ff00ff")).toBeNull()

    expect(clampRichHighlightColor("#FEF08A")).toBe("#fef08a")
    expect(clampRichHighlightColor("#000000")).toBeNull()
  })

  it("registers table, image, codeBlock, color, backgroundColor and multicolor highlight in TipTap schema", () => {
    const editor = new Editor({
      extensions: createRichTextExtensions(),
      content: { type: "doc", content: [{ type: "paragraph" }] },
    })

    const nodeNames = Object.keys(editor.schema.nodes)
    expect(nodeNames).toEqual(
      expect.arrayContaining([
        "table",
        "tableRow",
        "tableHeader",
        "tableCell",
        "image",
        "codeBlock",
      ])
    )
    expect(Object.keys(editor.schema.marks)).toEqual(
      expect.arrayContaining(["textStyle", "highlight", "bold", "italic", "link"])
    )
    expect(editor.schema.nodes.image.spec.attrs).toHaveProperty("mediaId")
    expect(editor.schema.nodes.image.spec.attrs).toHaveProperty("widthPct")
    expect(editor.schema.nodes.image.spec.attrs).toHaveProperty("caption")
    editor.destroy()
  })
})
