import type { Node as PmNode } from "@tiptap/pm/model"

function hasInsertMark(node: PmNode): boolean {
  return node.marks.some((mark) => mark.type.name === "suggestionInsert")
}

/**
 * Extracts normalized base text (ignoring `suggestionInsert` text nodes) directly
 * from a live ProseMirror document. Mirrors backend `stripInserted(docJson)`.
 */
export function getBaseTextFromPmDoc(doc: PmNode): string {
  const paragraphs: string[] = []
  doc.forEach((paragraph) => {
    if (paragraph.type.name !== "paragraph") return
    let buffer = ""
    paragraph.forEach((child) => {
      if (child.type.name === "hardBreak") {
        buffer += "\n"
      } else if (child.isText && !hasInsertMark(child)) {
        buffer += child.text ?? ""
      }
    })
    paragraphs.push(buffer)
  })
  return paragraphs.join("\n\n")
}

export type OffsetBias = "beforeInsert" | "afterInsert"

/**
 * Maps a character offset in `baseText` (where paragraphs are separated by `\n\n`,
 * `hardBreak` is `\n`, and `suggestionInsert` nodes are excluded) to a ProseMirror
 * document position inside `doc`.
 */
export function baseOffsetToPos(
  doc: PmNode,
  targetOffset: number,
  bias: OffsetBias = "beforeInsert"
): number | null {
  if (!Number.isFinite(targetOffset) || targetOffset < 0) return null

  let baseCursor = 0
  let pPos = 0
  let paragraphIndex = 0
  let lastValidEndPos: number | null = null

  for (let i = 0; i < doc.childCount; i += 1) {
    const paragraph = doc.child(i)
    const contentStart = pPos + 1
    if (paragraph.type.name === "paragraph") {
      if (paragraphIndex > 0) {
        if (targetOffset <= baseCursor) {
          return lastValidEndPos ?? contentStart
        }
        baseCursor += 2 // "\n\n" between paragraphs
      }
      paragraphIndex += 1

      if (targetOffset < baseCursor) {
        return contentStart
      }

      let childPos = contentStart
      let matchedPos: number | null = null

      for (let j = 0; j < paragraph.childCount; j += 1) {
        const child = paragraph.child(j)
        if (child.type.name === "hardBreak") {
          const nextCursor = baseCursor + 1
          if (bias === "beforeInsert" && targetOffset <= baseCursor) {
            return childPos
          }
          if (bias === "afterInsert" && targetOffset < baseCursor) {
            return childPos
          }
          if (
            (bias === "beforeInsert" && targetOffset <= nextCursor) ||
            (bias === "afterInsert" && targetOffset < nextCursor)
          ) {
            return childPos + child.nodeSize
          }
          baseCursor = nextCursor
          if (bias === "afterInsert" && targetOffset === baseCursor) {
            matchedPos = childPos + child.nodeSize
          }
        } else if (child.isText) {
          if (!hasInsertMark(child)) {
            const len = (child.text ?? "").length
            if (bias === "beforeInsert" && targetOffset <= baseCursor + len) {
              return childPos + (targetOffset - baseCursor)
            }
            if (bias === "afterInsert" && targetOffset < baseCursor + len) {
              return childPos + (targetOffset - baseCursor)
            }
            baseCursor += len
            if (bias === "afterInsert" && targetOffset === baseCursor) {
              matchedPos = childPos + child.nodeSize
            }
          }
        }
        childPos += child.nodeSize
      }

      if (matchedPos !== null) {
        return matchedPos
      }

      lastValidEndPos = contentStart + paragraph.content.size
      if (targetOffset === baseCursor) {
        return lastValidEndPos
      }
    }
    pPos += paragraph.nodeSize
  }

  return targetOffset === baseCursor ? lastValidEndPos : null
}

/**
 * Maps a `[start, end)` range in `baseText` to ProseMirror `{ from, to }`.
 */
export function baseRangeToPos(
  doc: PmNode,
  start: number,
  end: number
): { from: number; to: number } | null {
  if (start < 0 || end < start) return null
  const from = baseOffsetToPos(doc, start, start === end ? "beforeInsert" : "afterInsert")
  const to = baseOffsetToPos(doc, end, "beforeInsert")
  if (from === null || to === null) return null
  return { from, to }
}
