"use client"

import * as React from "react"

import { ExamImage } from "@/features/exam-engine/components/exam-media"
import type { RichDoc, RichTextNodeJSON } from "@/lib/api/types"
import { cn } from "@/lib/utils"
import {
  blockStyle,
  clampFontSize,
  clampLineHeight,
  clampRichHighlightColor,
  clampRichTextColor,
  clampWidthPct,
  textAlignStyle,
} from "./style-utils"

const ALLOWED_LINK_PROTOCOLS = ["http:", "https:", "mailto:"]

function safeHref(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null
  try {
    const url = new URL(value, "https://example.invalid")
    if (!ALLOWED_LINK_PROTOCOLS.includes(url.protocol)) return null
    return value
  } catch {
    return null
  }
}

export function applyMarks(
  content: React.ReactNode,
  marks: RichTextNodeJSON["marks"] = []
): React.ReactNode {
  let wrapped: React.ReactNode = content
  let fontSize: string | null = null
  let lineHeight: string | null = null
  let textColor: string | null = null
  let backgroundColor: string | null = null

  for (const mark of marks ?? []) {
    switch (mark.type) {
      case "bold":
        wrapped = <strong>{wrapped}</strong>
        break
      case "italic":
        wrapped = <em>{wrapped}</em>
        break
      case "underline":
        wrapped = <u>{wrapped}</u>
        break
      case "strike":
        wrapped = <s>{wrapped}</s>
        break
      case "code":
        wrapped = <code>{wrapped}</code>
        break
      case "highlight": {
        const hlColor = clampRichHighlightColor(mark.attrs?.color)
        wrapped = hlColor ? (
          <mark
            className="rounded px-0.5"
            style={{ backgroundColor: hlColor, color: "#11161f" }}
          >
            {wrapped}
          </mark>
        ) : (
          <mark className="rounded bg-[var(--exam-mark-bg)] px-0.5 text-[var(--exam-mark-fg)]">
            {wrapped}
          </mark>
        )
        break
      }
      case "link": {
        const href = safeHref(mark.attrs?.href)
        wrapped = href ? (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {wrapped}
          </a>
        ) : (
          wrapped
        )
        break
      }
      case "textStyle":
        fontSize = clampFontSize(mark.attrs?.fontSize as string | undefined)
        lineHeight = clampLineHeight(mark.attrs?.lineHeight as string | undefined)
        textColor = clampRichTextColor(mark.attrs?.color) ?? textColor
        backgroundColor =
          clampRichHighlightColor(mark.attrs?.backgroundColor) ?? backgroundColor
        break
      default:
        break
    }
  }

  if (fontSize || lineHeight || textColor || backgroundColor) {
    wrapped = (
      <span
        style={{
          ...(fontSize ? { fontSize: `calc(${fontSize} * var(--exam-zoom, 1))` } : {}),
          ...(lineHeight ? { lineHeight } : {}),
          ...(textColor ? { color: textColor } : {}),
          ...(backgroundColor
            ? { backgroundColor, borderRadius: "0.2rem", paddingInline: "0.15rem" }
            : {}),
        }}
      >
        {wrapped}
      </span>
    )
  }

  return wrapped
}

interface RenderContext {
  richMedia?: Record<string, string>
  zoomableImages?: boolean
}

function renderText(
  node: RichTextNodeJSON,
  key: string
): React.ReactNode {
  return (
    <React.Fragment key={key}>
      {applyMarks(node.text ?? "", node.marks)}
    </React.Fragment>
  )
}

function renderChildren(
  node: RichTextNodeJSON,
  keyPrefix: string,
  ctx: RenderContext
): React.ReactNode[] {
  return (node.content ?? []).map((child, index) =>
    renderNode(child, `${keyPrefix}-${index}`, ctx)
  )
}

function isHeaderOnlyRow(row: RichTextNodeJSON): boolean {
  const cells = row.content ?? []
  return cells.length > 0 && cells.every((cell) => cell.type === "tableHeader")
}

function positiveSpan(value: unknown): number | undefined {
  const num = Number(value)
  return Number.isInteger(num) && num > 1 ? num : undefined
}

function renderTable(
  node: RichTextNodeJSON,
  key: string,
  ctx: RenderContext
): React.ReactNode {
  const rows = (node.content ?? []).filter((child) => child.type === "tableRow")
  let splitIndex = 0
  while (splitIndex < rows.length && isHeaderOnlyRow(rows[splitIndex])) {
    splitIndex += 1
  }
  const headRows = rows.slice(0, splitIndex)
  const bodyRows = rows.slice(splitIndex)

  return (
    <div
      key={key}
      tabIndex={0}
      role="region"
      aria-label="Bảng nội dung"
      className="rich-table-scroll my-3 max-w-full overflow-x-auto rounded-lg border border-border bg-surface"
    >
      <table className="w-full border-collapse text-left text-sm [&_p]:mb-0">
        {headRows.length > 0 && (
          <thead className="bg-muted/50">
            {headRows.map((row, rIdx) => renderNode(row, `${key}-h-${rIdx}`, ctx))}
          </thead>
        )}
        {bodyRows.length > 0 && (
          <tbody>
            {bodyRows.map((row, rIdx) => renderNode(row, `${key}-b-${rIdx}`, ctx))}
          </tbody>
        )}
      </table>
    </div>
  )
}

function renderNode(
  node: RichTextNodeJSON,
  key: string,
  ctx: RenderContext = {}
): React.ReactNode {
  switch (node.type) {
    case "text":
      return renderText(node, key)
    case "hardBreak":
      return <br key={key} />
    case "horizontalRule":
      return <hr key={key} />
    case "paragraph": {
      const children = renderChildren(node, key, ctx)
      return (
        <p key={key} style={blockStyle(node.attrs)}>
          {children.length > 0 ? children : <br />}
        </p>
      )
    }
    case "heading": {
      const rawLevel = Number(node.attrs?.level ?? 1)
      const level = Math.min(3, Math.max(1, Number.isFinite(rawLevel) ? rawLevel : 1))
      return React.createElement(
        `h${level}`,
        { key, style: blockStyle(node.attrs) },
        ...renderChildren(node, key, ctx)
      )
    }
    case "bulletList":
      return <ul key={key}>{renderChildren(node, key, ctx)}</ul>
    case "orderedList": {
      const start = Number(node.attrs?.start)
      return (
        <ol key={key} start={Number.isFinite(start) && start !== 1 ? start : undefined}>
          {renderChildren(node, key, ctx)}
        </ol>
      )
    }
    case "listItem":
      return <li key={key}>{renderChildren(node, key, ctx)}</li>
    case "blockquote":
      return <blockquote key={key}>{renderChildren(node, key, ctx)}</blockquote>
    case "codeBlock":
      return (
        <pre key={key}>
          <code>{node.content?.map((child) => child.text ?? "").join("") ?? ""}</code>
        </pre>
      )
    case "table":
      return renderTable(node, key, ctx)
    case "tableRow":
      return <tr key={key}>{renderChildren(node, key, ctx)}</tr>
    case "tableHeader": {
      const colSpan = positiveSpan(node.attrs?.colspan)
      const rowSpan = positiveSpan(node.attrs?.rowspan)
      const style = textAlignStyle(node.attrs?.align ?? node.attrs?.textAlign)
      return (
        <th
          key={key}
          colSpan={colSpan}
          rowSpan={rowSpan}
          style={style}
          className="border border-border px-3 py-2 font-semibold text-foreground align-top"
        >
          {renderChildren(node, key, ctx)}
        </th>
      )
    }
    case "tableCell": {
      const colSpan = positiveSpan(node.attrs?.colspan)
      const rowSpan = positiveSpan(node.attrs?.rowspan)
      const style = textAlignStyle(node.attrs?.align ?? node.attrs?.textAlign)
      return (
        <td
          key={key}
          colSpan={colSpan}
          rowSpan={rowSpan}
          style={style}
          className="border border-border px-3 py-2 align-top"
        >
          {renderChildren(node, key, ctx)}
        </td>
      )
    }
    case "image": {
      const mediaId =
        typeof node.attrs?.mediaId === "string" ? node.attrs.mediaId : ""
      const signedUrl = mediaId ? ctx.richMedia?.[mediaId] : undefined
      const alt =
        typeof node.attrs?.alt === "string" && node.attrs.alt.trim()
          ? node.attrs.alt
          : "Hình ảnh minh hoạ"
      const caption =
        typeof node.attrs?.caption === "string" && node.attrs.caption.trim()
          ? node.attrs.caption
          : null
      const widthPct = clampWidthPct(node.attrs?.widthPct) ?? 100

      if (!signedUrl) {
        return (
          <div
            key={key}
            className="my-3 flex items-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
          >
            Hình ảnh chưa sẵn sàng
          </div>
        )
      }

      return (
        <figure
          key={key}
          className="my-3 mx-auto max-w-full"
          style={{ width: `${widthPct}%` }}
        >
          <ExamImage
            src={signedUrl}
            alt={alt}
            zoomable={ctx.zoomableImages ?? true}
            className="w-full rounded-lg border border-border"
          />
          {caption && (
            <figcaption className="mt-1.5 text-center text-xs text-muted-foreground">
              {caption}
            </figcaption>
          )}
        </figure>
      )
    }
    default:
      return <React.Fragment key={key}>{renderChildren(node, key, ctx)}</React.Fragment>
  }
}

/**
 * Student-safe renderer for a rich document. Builds React elements only — no
 * `dangerouslySetInnerHTML` — so authored content cannot inject markup.
 */
export function RichDocView({
  doc,
  richMedia,
  zoomableImages = true,
  className,
}: {
  doc: RichDoc | null | undefined
  richMedia?: Record<string, string>
  zoomableImages?: boolean
  className?: string
}) {
  if (!doc) return null
  const ctx: RenderContext = { richMedia, zoomableImages }
  return (
    <div className={cn("exam-prose", className)}>
      {(doc.content ?? []).map((node, index) => renderNode(node, `doc-${index}`, ctx))}
    </div>
  )
}

/** Inline renderer for content that must live inside a `<p>`/`<span>`. */
export function RichDocInline({
  doc,
  className,
}: {
  doc: RichDoc | null | undefined
  className?: string
}) {
  if (!doc) return null

  const inline = (nodes: RichTextNodeJSON[], keyPrefix: string): React.ReactNode[] =>
    nodes.flatMap((node, index) => {
      const key = `${keyPrefix}-${index}`
      if (node.type === "text" || node.type === "hardBreak") {
        return [renderNode(node, key)]
      }
      if (node.type === "image") {
        return []
      }
      if (node.type === "listItem") {
        return [
          ...inline(node.content ?? [], key),
          <React.Fragment key={`${key}-space`}> </React.Fragment>,
        ]
      }
      return inline(node.content ?? [], key)
    })

  return (
    <span className={cn("exam-prose inline", className)}>
      {inline(doc.content ?? [], "inline")}
    </span>
  )
}
