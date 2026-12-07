import type { RichDoc, RichTextNodeJSON } from "@/lib/api/types"

export interface WalkRichDocOptions {
  /** Separator between top-level blocks (`""` for DOM offset parity, `"\n\n"` for plain text). */
  blockSep: string
  /** Separator between table cells (`""` for DOM offset parity, `"\t"` for plain text). */
  cellSep: string
  /** Separator between table rows (`""` for DOM offset parity, `"\n"` for plain text). */
  rowSep: string
  /** Whether to emit `- ` / `1. ` prefixes for list items (`false` for DOM offset parity). */
  listPrefix: boolean
}

/**
 * Exact DOM `Range.toString()` / `textContent` concatenation convention used by
 * `SelectableRichDoc` + `getSelectionOffsets`.
 */
export const SELECTABLE_WALK_OPTS: WalkRichDocOptions = {
  blockSep: "",
  cellSep: "",
  rowSep: "",
  listPrefix: false,
}

/** Readable plain-text fallback convention stored alongside `*Doc` fields. */
export const PLAIN_TEXT_WALK_OPTS: WalkRichDocOptions = {
  blockSep: "\n\n",
  cellSep: "\t",
  rowSep: "\n",
  listPrefix: true,
}

function isSelectableMode(opts: WalkRichDocOptions): boolean {
  return (
    opts.blockSep === "" &&
    opts.cellSep === "" &&
    opts.rowSep === "" &&
    !opts.listPrefix
  )
}

function inlineText(node: RichTextNodeJSON, opts: WalkRichDocOptions): string {
  if (node.type === "text") return node.text ?? ""
  if (node.type === "hardBreak") return isSelectableMode(opts) ? "" : "\n"
  if (node.type === "image") return ""
  return (node.content ?? []).map((child) => inlineText(child, opts)).join("")
}

function walkCell(node: RichTextNodeJSON, opts: WalkRichDocOptions): string {
  const parts = walkBlocks(node.content ?? [], opts)
  return parts.join(opts.blockSep === "" ? "" : " ")
}

function walkTableRow(node: RichTextNodeJSON, opts: WalkRichDocOptions): string {
  const cells = (node.content ?? [])
    .filter((child) => child.type === "tableHeader" || child.type === "tableCell")
    .map((cell) => walkCell(cell, opts))
  return cells.join(opts.cellSep)
}

function walkTable(node: RichTextNodeJSON, opts: WalkRichDocOptions): string {
  const rows = (node.content ?? [])
    .filter((child) => child.type === "tableRow")
    .map((row) => walkTableRow(row, opts))
  return rows.join(opts.rowSep)
}

function walkNodeBlocks(
  node: RichTextNodeJSON,
  opts: WalkRichDocOptions
): string[] {
  switch (node.type) {
    case "doc":
      return walkBlocks(node.content ?? [], opts)
    case "paragraph":
    case "heading":
    case "codeBlock":
      return [inlineText(node, opts)]
    case "image":
    case "horizontalRule":
      return []
    case "hardBreak":
      return isSelectableMode(opts) ? [] : ["\n"]
    case "table":
      return [walkTable(node, opts)]
    case "bulletList":
      return (node.content ?? []).flatMap((item) => {
        const inner = walkNodeBlocks(item, opts)
        return opts.listPrefix ? inner.map((line) => `- ${line}`) : inner
      })
    case "orderedList": {
      const startAttr = Number(node.attrs?.start)
      const start = Number.isFinite(startAttr) && startAttr >= 1 ? startAttr : 1
      return (node.content ?? []).flatMap((item, index) => {
        const inner = walkNodeBlocks(item, opts)
        return opts.listPrefix
          ? inner.map((line) => `${start + index}. ${line}`)
          : inner
      })
    }
    case "listItem":
    case "blockquote":
      return walkBlocks(node.content ?? [], opts)
    default:
      return node.content
        ? walkBlocks(node.content, opts)
        : [inlineText(node, opts)]
  }
}

function walkBlocks(
  nodes: RichTextNodeJSON[],
  opts: WalkRichDocOptions
): string[] {
  return nodes.flatMap((node) => walkNodeBlocks(node, opts))
}

/**
 * Walk a `RichDoc` tree and concatenate visible text according to `opts`.
 * `image` nodes always contribute `""` (zero characters).
 */
export function walkRichDocText(
  doc: RichDoc | null | undefined,
  opts: WalkRichDocOptions
): string {
  if (!doc) return ""
  return walkBlocks(doc.content ?? [], opts).join(opts.blockSep)
}

/**
 * Visible plain text for a rich document. Used to keep the legacy
 * `passageText` / `instructions` / `prompt` / `explanation` fields in sync.
 */
export function richDocToPlainText(doc: RichDoc | null | undefined): string {
  if (!doc) return ""
  return walkRichDocText(doc, PLAIN_TEXT_WALK_OPTS)
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

/** True when the document has no visible text. */
export function isRichDocEmpty(doc: RichDoc | null | undefined): boolean {
  return richDocToPlainText(doc).length === 0
}
