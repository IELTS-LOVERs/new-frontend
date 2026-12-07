"use client"

import * as React from "react"
import { ExamImage } from "@/features/exam-engine/components/exam-media"
import { parseMarkdownTable } from "@/features/exam-engine/lib/template-layout"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { applyMarks } from "@/features/rich-text/render"
import { blockStyle, clampWidthPct, textAlignStyle } from "@/features/rich-text/style-utils"
import type { RichDoc, RichTextNodeJSON } from "@/lib/api/types"

/** Render DSL text with `[n]` blanks turned into visible chips. */
export function TemplatePreviewText({
  text,
  keyPrefix,
}: {
  text: string
  keyPrefix: string
}) {
  return (
    <>
      {text
        .split(/(\[\d+\])/g)
        .filter((chunk) => chunk.length > 0)
        .map((chunk, index) => {
          const blank = /^\[(\d+)\]$/.exec(chunk)
          if (blank) {
            return (
              <span
                key={`${keyPrefix}-blank-${index}`}
                className="mx-0.5 inline-flex min-w-6 items-center justify-center rounded border border-primary/40 bg-primary/10 px-1 font-mono text-[10px] font-bold text-primary"
              >
                {blank[1]}
              </span>
            )
          }
          return <RichText key={`${keyPrefix}-text-${index}`} text={chunk} />
        })}
    </>
  )
}

/**
 * Live preview of the completion template DSL. Mirrors what candidates see
 * (GFM table / bullet list / inline blanks) without changing the persisted
 * string, so authoring and rendering can never drift apart.
 */
function PreviewRichTextChunk({
  value,
  marks,
  keyPrefix,
}: {
  value: string
  marks?: RichTextNodeJSON["marks"]
  keyPrefix: string
}) {
  return (
    <>
      {value
        .split(/(\[\d+\])/g)
        .filter((chunk) => chunk.length > 0)
        .map((chunk, index) => {
          const blank = /^\[(\d+)\]$/.exec(chunk)
          if (blank) {
            return (
              <span
                key={`${keyPrefix}-blank-${index}`}
                className="mx-0.5 inline-flex min-w-6 items-center justify-center rounded border border-primary/40 bg-primary/10 px-1 font-mono text-[10px] font-bold text-primary"
              >
                {blank[1]}
              </span>
            )
          }
          return (
            <React.Fragment key={`${keyPrefix}-txt-${index}`}>
              {applyMarks(chunk, marks)}
            </React.Fragment>
          )
        })}
    </>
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

function renderRichDocPreviewTable(
  node: RichTextNodeJSON,
  key: string,
  richMedia?: Record<string, string>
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
      className="rich-table-scroll my-2 max-w-full overflow-x-auto rounded-lg border border-border bg-surface"
    >
      <table className="w-full border-collapse text-left text-xs [&_p]:mb-0">
        {headRows.length > 0 && (
          <thead className="bg-muted/50">
            {headRows.map((row, rIdx) =>
              renderRichDocPreviewNode(row, `${key}-h-${rIdx}`, richMedia)
            )}
          </thead>
        )}
        {bodyRows.length > 0 && (
          <tbody>
            {bodyRows.map((row, rIdx) =>
              renderRichDocPreviewNode(row, `${key}-b-${rIdx}`, richMedia)
            )}
          </tbody>
        )}
      </table>
    </div>
  )
}

function renderRichDocPreviewNode(
  node: RichTextNodeJSON,
  key: string,
  richMedia?: Record<string, string>
): React.ReactNode {
  const children = (node.content ?? []).map((child, idx) =>
    renderRichDocPreviewNode(child, `${key}-${idx}`, richMedia)
  )
  switch (node.type) {
    case "text":
      return (
        <PreviewRichTextChunk
          key={key}
          value={node.text ?? ""}
          marks={node.marks}
          keyPrefix={key}
        />
      )
    case "hardBreak":
      return <br key={key} />
    case "horizontalRule":
      return <hr key={key} />
    case "paragraph":
      return (
        <p key={key} style={blockStyle(node.attrs)}>
          {children.length > 0 ? children : <br />}
        </p>
      )
    case "heading": {
      const rawLevel = Number(node.attrs?.level ?? 1)
      const level = Math.min(3, Math.max(1, Number.isFinite(rawLevel) ? rawLevel : 1))
      return React.createElement(`h${level}`, { key, style: blockStyle(node.attrs) }, ...children)
    }
    case "bulletList":
      return <ul key={key}>{children}</ul>
    case "orderedList":
      return <ol key={key}>{children}</ol>
    case "listItem":
      return <li key={key}>{children}</li>
    case "blockquote":
      return <blockquote key={key}>{children}</blockquote>
    case "codeBlock":
      return (
        <pre key={key}>
          <code>{children}</code>
        </pre>
      )
    case "table":
      return renderRichDocPreviewTable(node, key, richMedia)
    case "tableRow":
      return <tr key={key}>{children}</tr>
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
          className="border border-border px-2.5 py-1.5 font-semibold text-foreground align-top"
        >
          {children}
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
          className="border border-border px-2.5 py-1.5 align-top"
        >
          {children}
        </td>
      )
    }
    case "image": {
      const mediaId =
        typeof node.attrs?.mediaId === "string" ? node.attrs.mediaId : ""
      const signedUrl = mediaId ? richMedia?.[mediaId] : undefined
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
            className="my-2 flex items-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"
          >
            Hình ảnh chưa sẵn sàng
          </div>
        )
      }

      return (
        <figure
          key={key}
          className="my-2 mx-auto max-w-full"
          style={{ width: `${widthPct}%` }}
        >
          <ExamImage
            src={signedUrl}
            alt={alt}
            zoomable
            className="w-full rounded-lg border border-border"
          />
          {caption && (
            <figcaption className="mt-1 text-center text-[11px] text-muted-foreground">
              {caption}
            </figcaption>
          )}
        </figure>
      )
    }
    default:
      return <React.Fragment key={key}>{children}</React.Fragment>
  }
}

export function TemplateLivePreview({
  template,
  templateDoc,
  groupType,
  richMedia,
}: {
  template: string
  templateDoc?: RichDoc | null
  groupType: string
  richMedia?: Record<string, string>
}) {
  const table = React.useMemo(() => parseMarkdownTable(template), [template])

  if (!table && templateDoc && groupType !== "table_completion") {
    const content = templateDoc.content ?? []
    if (content.length === 0) return null
    return (
      <div className="space-y-1.5 rounded-lg border border-dashed border-border bg-muted/15 p-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          Xem trước{groupType === "flow_chart_completion" ? " · Sơ đồ quy trình" : ""}
        </p>
        <div className="exam-prose text-xs leading-relaxed">
          {content.map((node, index) =>
            renderRichDocPreviewNode(node, `doc-${index}`, richMedia)
          )}
        </div>
      </div>
    )
  }

  if (table) {
    return (
      <div className="space-y-1.5 rounded-lg border border-dashed border-border bg-muted/15 p-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          Xem trước
        </p>
        {table.preamble && (
          <p className="text-xs leading-relaxed text-foreground">
            <TemplatePreviewText text={table.preamble} keyPrefix="pre" />
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                {table.header.map((cell, index) => (
                  <th
                    key={`th-${index}`}
                    className="border border-border bg-muted/40 px-2 py-1 text-left font-semibold"
                  >
                    <TemplatePreviewText text={cell} keyPrefix={`th-${index}`} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rowIndex) => (
                <tr key={`tr-${rowIndex}`}>
                  {row.map((cell, cellIndex) => (
                    <td
                      key={`td-${rowIndex}-${cellIndex}`}
                      className="border border-border px-2 py-1 align-top"
                    >
                      <TemplatePreviewText
                        text={cell}
                        keyPrefix={`td-${rowIndex}-${cellIndex}`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {table.trailing && (
          <p className="text-xs leading-relaxed text-foreground">
            <TemplatePreviewText text={table.trailing} keyPrefix="post" />
          </p>
        )}
      </div>
    )
  }

  const lines = template.replace(/\r\n/g, "\n").split("\n")
  const blocks: Array<
    { type: "paragraph"; text: string } | { type: "bullet"; text: string }
  > = []
  let paragraph: string[] = []

  const flush = () => {
    if (paragraph.length === 0) return
    const text = paragraph.join("\n").trim()
    if (text) blocks.push({ type: "paragraph", text })
    paragraph = []
  }

  for (const line of lines) {
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line)
    if (bullet) {
      flush()
      blocks.push({ type: "bullet", text: bullet[1] })
    } else if (line.trim() === "") {
      flush()
    } else {
      paragraph.push(line)
    }
  }
  flush()

  if (blocks.length === 0) return null

  return (
    <div className="space-y-1.5 rounded-lg border border-dashed border-border bg-muted/15 p-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        Xem trước{groupType === "flow_chart_completion" ? " · Sơ đồ quy trình" : ""}
      </p>
      <div className="exam-prose text-xs leading-relaxed">
        {blocks.map((block, index) =>
          block.type === "bullet" ? (
            <ul key={`block-${index}`} className="my-0.5 list-disc pl-4">
              <li>
                <TemplatePreviewText
                  text={block.text}
                  keyPrefix={`bullet-${index}`}
                />
              </li>
            </ul>
          ) : (
            <p key={`block-${index}`} className="my-0.5 whitespace-pre-line">
              <TemplatePreviewText
                text={block.text}
                keyPrefix={`para-${index}`}
              />
            </p>
          )
        )}
      </div>
    </div>
  )
}
