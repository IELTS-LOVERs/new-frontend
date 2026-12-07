import type {
  SuggestDoc,
  SuggestInlineNode,
  SuggestMark,
  SuggestParagraphNode,
  WritingSuggestion,
} from "@/lib/api/types"
import { normalizeEssayText } from "./essay-text"

export type RevisionViewMode = "markup" | "original" | "final"

function hasMark(
  node: { marks?: Array<{ type?: unknown }> },
  markType: string
): boolean {
  return Array.isArray(node.marks) && node.marks.some((m) => m.type === markType)
}

function getSuggestionMarkSid(
  node: { marks?: Array<{ type?: unknown; attrs?: Record<string, unknown> }> },
  markType: "suggestionInsert" | "suggestionDelete"
): string | null {
  if (!Array.isArray(node.marks)) return null
  const found = node.marks.find((m) => m.type === markType)
  return typeof found?.attrs?.sid === "string" ? found.attrs.sid : null
}

export function stripInserted(docJson: unknown): string {
  if (!docJson || typeof docJson !== "object") return ""
  const doc = docJson as { content?: unknown }
  if (!Array.isArray(doc.content)) return ""

  const paragraphs: string[] = []

  for (const rawParagraph of doc.content) {
    if (!rawParagraph || typeof rawParagraph !== "object") continue
    const paragraph = rawParagraph as { type?: unknown; content?: unknown }
    if (paragraph.type !== "paragraph") continue

    let buffer = ""
    if (Array.isArray(paragraph.content)) {
      for (const rawChild of paragraph.content) {
        if (!rawChild || typeof rawChild !== "object") continue
        const child = rawChild as {
          type?: unknown
          text?: unknown
          marks?: Array<{ type?: unknown }>
        }
        if (child.type === "hardBreak") {
          buffer += "\n"
        } else if (child.type === "text" && typeof child.text === "string") {
          if (hasMark(child, "suggestionInsert")) {
            continue
          }
          buffer += child.text
        }
      }
    }
    paragraphs.push(buffer)
  }

  return paragraphs.join("\n\n")
}

export function extractDocSuggestionIds(docJson: unknown): string[] {
  if (!docJson || typeof docJson !== "object") return []
  const sids = new Set<string>()
  const stack: unknown[] = [docJson]
  const seen = new Set<object>()

  while (stack.length > 0) {
    const current = stack.pop()
    if (!current || typeof current !== "object") continue
    if (seen.has(current)) continue
    seen.add(current)

    const node = current as {
      marks?: Array<{ type?: unknown; attrs?: Record<string, unknown> }>
      content?: unknown
    }

    if (Array.isArray(node.marks)) {
      for (const mark of node.marks) {
        if (
          (mark.type === "suggestionInsert" || mark.type === "suggestionDelete") &&
          typeof mark.attrs?.sid === "string"
        ) {
          const trimmed = mark.attrs.sid.trim()
          if (trimmed.length > 0) {
            sids.add(trimmed)
          }
        }
      }
    }

    if (Array.isArray(node.content)) {
      for (let i = node.content.length - 1; i >= 0; i -= 1) {
        stack.push(node.content[i])
      }
    }
  }

  return [...sids]
}

export function createInitialSuggestDoc(baseText: string): SuggestDoc {
  const normalized = normalizeEssayText(baseText)
  if (!normalized) {
    return {
      type: "doc",
      content: [{ type: "paragraph", content: [] }],
    }
  }

  const paragraphs = normalized.split("\n\n").map((paragraphText): SuggestParagraphNode => {
    const lines = paragraphText.split("\n")
    const content: SuggestInlineNode[] = []
    lines.forEach((line, idx) => {
      if (idx > 0) {
        content.push({ type: "hardBreak" })
      }
      if (line.length > 0) {
        content.push({ type: "text", text: line })
      }
    })
    return { type: "paragraph", content }
  })

  return {
    type: "doc",
    content: paragraphs,
  }
}

export function buildViewText(
  docJson: unknown,
  suggestions: readonly WritingSuggestion[],
  mode: Exclude<RevisionViewMode, "markup">
): string {
  if (mode === "original") {
    return normalizeEssayText(stripInserted(docJson))
  }

  if (!docJson || typeof docJson !== "object") return ""
  const doc = docJson as { content?: unknown }
  if (!Array.isArray(doc.content)) return ""

  const statusBySid = new Map(suggestions.map((s) => [s.sid, s.status]))
  const paragraphs: string[] = []

  for (const rawParagraph of doc.content) {
    if (!rawParagraph || typeof rawParagraph !== "object") continue
    const paragraph = rawParagraph as { type?: unknown; content?: unknown }
    if (paragraph.type !== "paragraph") continue

    let buffer = ""
    if (Array.isArray(paragraph.content)) {
      for (const rawChild of paragraph.content) {
        if (!rawChild || typeof rawChild !== "object") continue
        const child = rawChild as {
          type?: unknown
          text?: unknown
          marks?: SuggestMark[]
        }
        if (child.type === "hardBreak") {
          buffer += "\n"
        } else if (child.type === "text" && typeof child.text === "string") {
          const insertSid = getSuggestionMarkSid(child, "suggestionInsert")
          if (insertSid) {
            if (statusBySid.get(insertSid) === "accepted") {
              buffer += child.text
            }
            continue
          }
          const deleteSid = getSuggestionMarkSid(child, "suggestionDelete")
          if (deleteSid && statusBySid.get(deleteSid) === "accepted") {
            continue
          }
          buffer += child.text
        }
      }
    }
    paragraphs.push(buffer)
  }

  return normalizeEssayText(paragraphs.join("\n\n"))
}
