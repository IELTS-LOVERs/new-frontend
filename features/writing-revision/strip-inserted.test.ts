import { describe, expect, it } from "vitest"
import { Schema } from "@tiptap/pm/model"
import type { SuggestDoc, WritingSuggestion } from "@/lib/api/types"
import { baseOffsetToPos, baseRangeToPos } from "./lib/base-offset"
import { normalizeEssayText } from "./lib/essay-text"
import {
  buildViewText,
  createInitialSuggestDoc,
  extractDocSuggestionIds,
  stripInserted,
} from "./lib/strip-inserted"

const testSchema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { group: "block", content: "inline*" },
    text: { group: "inline" },
    hardBreak: {
      inline: true,
      group: "inline",
      selectable: false,
      linebreakReplacement: true,
    },
  },
  marks: {
    suggestionInsert: {
      attrs: { sid: { default: null } },
      inclusive: false,
      excludes: "",
    },
    suggestionDelete: {
      attrs: { sid: { default: null } },
      inclusive: false,
      excludes: "",
    },
  },
})

function makeSuggestion(
  sid: string,
  status: WritingSuggestion["status"]
): WritingSuggestion {
  return {
    sid,
    kind: "replace",
    authorId: "teacher-1",
    authorRole: "teacher",
    authorName: "Cô Lan",
    status,
    createdAt: "2026-12-07T00:00:00.000Z",
  }
}

describe("stripInserted & createInitialSuggestDoc", () => {
  it("round-trips messy essay with CRLF, whitespace lines, and 3+ newlines", () => {
    const raw =
      "  \r\n First line.\rSecond line.\n   \t  \n\n\n\nSecond paragraph.\r\n  "
    const baseText = normalizeEssayText(raw)
    const doc = createInitialSuggestDoc(baseText)
    expect(stripInserted(doc)).toBe(baseText)
  })

  it("excludes suggestionInsert text and preserves suggestionDelete text", () => {
    const doc: SuggestDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "She " },
            {
              type: "text",
              text: "go",
              marks: [{ type: "suggestionDelete", attrs: { sid: "s1" } }],
            },
            {
              type: "text",
              text: "goes",
              marks: [{ type: "suggestionInsert", attrs: { sid: "s1" } }],
            },
            { type: "text", text: " to school." },
          ],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Line one" },
            { type: "hardBreak" },
            { type: "text", text: "Line two" },
          ],
        },
      ],
    }

    expect(stripInserted(doc)).toBe("She go to school.\n\nLine one\nLine two")
    expect(extractDocSuggestionIds(doc)).toEqual(["s1"])
  })

  it("computes original and final view text accurately based on suggestion status", () => {
    const doc: SuggestDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "He " },
            {
              type: "text",
              text: "have",
              marks: [{ type: "suggestionDelete", attrs: { sid: "s1" } }],
            },
            {
              type: "text",
              text: "has",
              marks: [{ type: "suggestionInsert", attrs: { sid: "s1" } }],
            },
            { type: "text", text: " a " },
            {
              type: "text",
              text: "big",
              marks: [{ type: "suggestionInsert", attrs: { sid: "s2" } }],
            },
            { type: "text", text: "dog." },
          ],
        },
      ],
    }
    const suggestions = [
      makeSuggestion("s1", "accepted"),
      makeSuggestion("s2", "rejected"),
    ]

    expect(buildViewText(doc, suggestions, "original")).toBe("He have a dog.")
    expect(buildViewText(doc, suggestions, "final")).toBe("He has a dog.")
  })
})

describe("baseOffsetToPos & baseRangeToPos", () => {
  it("maps normalized base offsets accurately when suggestionInsert nodes and hardBreaks exist", () => {
    const docJson: SuggestDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "She " },
            {
              type: "text",
              text: "always ",
              marks: [{ type: "suggestionInsert", attrs: { sid: "s1" } }],
            },
            {
              type: "text",
              text: "go",
              marks: [{ type: "suggestionDelete", attrs: { sid: "s2" } }],
            },
            { type: "text", text: " home." },
          ],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Next" },
            { type: "hardBreak" },
            { type: "text", text: "Line" },
          ],
        },
      ],
    }

    const pmDoc = testSchema.nodeFromJSON(docJson)
    const baseText = stripInserted(docJson)
    expect(baseText).toBe("She go home.\n\nNext\nLine")

    const goStart = baseText.indexOf("go")
    const goRange = baseRangeToPos(pmDoc, goStart, goStart + 2)
    expect(goRange).not.toBeNull()
    expect(pmDoc.textBetween(goRange!.from, goRange!.to)).toBe("go")

    const lineStart = baseText.indexOf("Line")
    const lineRange = baseRangeToPos(pmDoc, lineStart, lineStart + 4)
    expect(lineRange).not.toBeNull()
    expect(pmDoc.textBetween(lineRange!.from, lineRange!.to)).toBe("Line")

    expect(baseOffsetToPos(pmDoc, 0)).toBe(1)
  })
})
