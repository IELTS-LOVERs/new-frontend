import { describe, expect, it } from "vitest"

import {
  clampFontSize,
  FONT_SIZE_OPTIONS,
  clampLineHeight,
  LINE_HEIGHT_OPTIONS,
  clampTextAlign,
  textAlignStyle,
  blockStyle,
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
