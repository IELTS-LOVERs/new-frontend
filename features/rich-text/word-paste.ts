import { sanitizePastedHtml } from "./sanitize"
import {
  RICH_HIGHLIGHT_COLORS,
  RICH_TEXT_COLORS,
  mapToPaletteColor,
} from "./style-utils"

/**
 * Word / Google Docs clipboard normalisation.
 *
 * Word puts list bullets in `mso-list` paragraph styles instead of real
 * `<ul>/<ol>` elements, uses `<span style="font-weight:bold">` instead of
 * `<strong>`, and adds a large amount of `mso-*` noise. The helpers below turn
 * that HTML into the small subset the TipTap schema understands, and can also
 * convert a pasted document into the completion-template DSL.
 */

const FONT_SIZE_SCALE = [14, 16, 18, 20, 24, 28] as const

const EXTERNAL_IMAGE_PLACEHOLDER =
  "[Hình ảnh chưa tải được — dùng nút Chèn ảnh]"

function parseFontSize(style: string): string | null {
  const match = /font-size\s*:\s*([\d.]+)\s*(pt|px)/i.exec(style)
  if (!match) return null
  const value = Number.parseFloat(match[1])
  if (!Number.isFinite(value)) return null
  const px = match[2].toLowerCase() === "pt" ? value * 1.3333 : value
  // Ignore body-sized Word text so the editor default (15px) wins.
  if (px < 17) return null
  const nearest = FONT_SIZE_SCALE.reduce((best, candidate) =>
    Math.abs(candidate - px) < Math.abs(best - px) ? candidate : best
  )
  return `${nearest}px`
}

function isIgnoredWordTextColor(raw: string): boolean {
  const lower = raw.trim().toLowerCase()
  return (
    !lower ||
    lower === "windowtext" ||
    lower === "initial" ||
    lower === "inherit" ||
    lower === "auto" ||
    lower === "currentcolor" ||
    lower === "black" ||
    lower === "#000" ||
    lower === "#000000" ||
    /^rgb\(\s*0\s*,\s*0\s*,\s*0\s*\)$/.test(lower)
  )
}

function isIgnoredWordBackground(raw: string): boolean {
  const lower = raw.trim().toLowerCase()
  return (
    !lower ||
    lower === "transparent" ||
    lower === "none" ||
    lower === "white" ||
    lower === "#fff" ||
    lower === "#ffffff" ||
    lower === "initial" ||
    lower === "inherit" ||
    lower === "auto" ||
    /^rgb\(\s*255\s*,\s*255\s*,\s*255\s*\)$/.test(lower) ||
    /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0(?:\.0+)?\s*\)$/.test(lower)
  )
}

function isWordListParagraph(el: Element): boolean {
  if (el.tagName.toLowerCase() !== "p") return false
  return (
    /mso-list/i.test(el.getAttribute("style") ?? "") ||
    /MsoListParagraph/i.test(el.getAttribute("class") ?? "")
  )
}

function wordListLevel(el: Element): number {
  const match = /level(\d+)/i.exec(el.getAttribute("style") ?? "")
  return match ? Math.max(1, Number.parseInt(match[1], 10)) : 1
}

function isOrderedWordList(el: Element): boolean {
  const text = (el.textContent ?? "").trim()
  return /^(?:\d+|[a-zA-Z])[.)]\s/.test(text)
}

/**
 * Map a Word `text-align` (inline style, `align` attribute or `MsoXAlign`
 * class) onto the `text-align` inline style the TipTap text-align extension
 * reads when parsing pasted HTML.
 */
function parseWordLineHeight(style: string): string | null {
  const match = /line-height\s*:\s*([^;]+)/i.exec(style)?.[1]?.trim()
  if (!match) return null
  if (/^\d+(?:\.\d+)?$/.test(match)) {
    const val = Number.parseFloat(match)
    if (Number.isFinite(val) && val >= 1.0 && val <= 3.0) {
      return String(Math.round(val * 100) / 100)
    }
  }
  const pct = /^(\d+(?:\.\d+)?)%$/.exec(match)
  if (pct) {
    const val = Number.parseFloat(pct[1]) / 100
    if (Number.isFinite(val) && val >= 1.0 && val <= 3.0) {
      return String(Math.round(val * 100) / 100)
    }
  }
  return null
}

function applyWordAlignment(el: Element): void {
  if (el.tagName.toLowerCase() === "li") return
  const style = el.getAttribute("style") ?? ""
  const className = el.getAttribute("class") ?? ""
  const raw =
    /text-align\s*:\s*([a-z-]+)/i.exec(style)?.[1] ??
    el.getAttribute("align") ??
    (/Mso(?:Center|Right|Justify)Align/i.exec(className)?.[0] ?? "")

  const value = raw.toLowerCase()
  const align =
    value.includes("center")
      ? "center"
      : value.includes("right")
        ? "right"
        : value.includes("justify")
          ? "justify"
          : value.includes("left")
            ? "left"
            : null
  const lineHeight = parseWordLineHeight(style)
  if (!align && !lineHeight) return

  const nextStyle = style
    .replace(/text-align\s*:[^;]*;?/gi, "")
    .replace(/line-height\s*:[^;]*;?/gi, "")
    .trim()
    .replace(/;$/, "")

  const parts: string[] = []
  if (nextStyle.length > 0) parts.push(nextStyle)
  if (align) parts.push(`text-align: ${align}`)
  if (lineHeight) parts.push(`line-height: ${lineHeight}`)
  el.setAttribute("style", parts.join("; "))
}

function stripWordListMarker(el: Element): void {
  const marker = el.querySelector(
    'span[style*="mso-list:Ignore"], span[style*="mso-list: ignore"]'
  )
  if (marker) {
    marker.remove()
    return
  }

  const walker = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const first = walker.nextNode()
  if (first?.nodeValue) {
    first.nodeValue = first.nodeValue.replace(
      /^\s*(?:[•·▪◦o]|(?:\d+|[a-zA-Z])[.)])\s+/,
      ""
    )
  }
}

/** Convert Word's `mso-list` paragraphs into real nested `<ul>/<ol>` lists. */
function convertWordLists(doc: Document): void {
  const paragraphs = Array.from(doc.querySelectorAll("p")).filter(isWordListParagraph)
  if (paragraphs.length === 0) return

  const stacks: HTMLElement[] = []
  let lastItem: HTMLElement | null = null

  for (const paragraph of paragraphs) {
    const level = wordListLevel(paragraph)
    const ordered = isOrderedWordList(paragraph)
    const tag = ordered ? "ol" : "ul"

    // A normal paragraph between list items ends the current list run.
    const previous = paragraph.previousElementSibling
    const previousIsList =
      !!previous && ["ul", "ol"].includes(previous.tagName.toLowerCase())
    if (
      !previous ||
      (!isWordListParagraph(previous) &&
        !previousIsList &&
        previous.tagName.toLowerCase() !== "li")
    ) {
      stacks.length = 0
      lastItem = null
    }

    stacks.length = Math.min(stacks.length, level)

    let list = stacks[level - 1]
    if (!list || list.tagName.toLowerCase() !== tag) {
      list = doc.createElement(tag)
      if (level > 1 && lastItem) {
        lastItem.appendChild(list)
      } else {
        paragraph.parentNode?.insertBefore(list, paragraph)
      }
      stacks[level - 1] = list
      stacks.length = level
    }

    stripWordListMarker(paragraph)
    const item = doc.createElement("li")
    item.innerHTML = paragraph.innerHTML
    list.appendChild(item)
    lastItem = item
    paragraph.remove()
  }
}

/** Rewrite Word's inline style spans into semantic marks + normalized palette colors. */
function normalizeInlineStyles(doc: Document): void {
  doc.querySelectorAll("span").forEach((span) => {
    const style = span.getAttribute("style") ?? ""
    const fontSize = parseFontSize(style)
    const bold = /font-weight\s*:\s*(?:bold|[6-9]00)/i.test(style)
    const italic = /font-style\s*:\s*italic/i.test(style)
    const underline = /text-decoration[^;]*underline/i.test(style)
    const strike = /text-decoration[^;]*line-through/i.test(style)

    const rawColor = /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(style)?.[1]?.trim()
    const mappedColor =
      rawColor && !isIgnoredWordTextColor(rawColor)
        ? mapToPaletteColor(rawColor, RICH_TEXT_COLORS)
        : null

    const rawBg = /(?:background-color|mso-highlight)\s*:\s*([^;]+)/i
      .exec(style)?.[1]
      ?.trim()
    const mappedHighlight =
      rawBg && !isIgnoredWordBackground(rawBg)
        ? mapToPaletteColor(rawBg, RICH_HIGHLIGHT_COLORS)
        : null

    if (
      !fontSize &&
      !bold &&
      !italic &&
      !underline &&
      !strike &&
      !mappedColor &&
      !mappedHighlight
    ) {
      span.replaceWith(...Array.from(span.childNodes))
      return
    }

    let wrapper: HTMLElement = span.ownerDocument.createElement("span")
    const spanStyles: string[] = []
    if (fontSize) spanStyles.push(`font-size:${fontSize}`)
    if (mappedColor) spanStyles.push(`color:${mappedColor}`)
    if (spanStyles.length > 0) {
      wrapper.setAttribute("style", spanStyles.join(";"))
    }
    wrapper.append(...Array.from(span.childNodes))

    if (mappedHighlight) {
      const mark = span.ownerDocument.createElement("mark")
      mark.setAttribute("data-color", mappedHighlight)
      mark.setAttribute("style", `background-color:${mappedHighlight};color:inherit`)
      mark.appendChild(wrapper)
      wrapper = mark
    }

    const marks: string[] = []
    if (bold) marks.push("strong")
    if (italic) marks.push("em")
    if (underline) marks.push("u")
    if (strike) marks.push("s")

    for (const tag of marks.reverse()) {
      const element = span.ownerDocument.createElement(tag)
      element.appendChild(wrapper)
      wrapper = element
    }

    span.replaceWith(wrapper)
  })
}

function normalizePastedImages(doc: Document): void {
  doc.querySelectorAll("v\\:imagedata, v\\:shape").forEach((node) => node.remove())

  doc.querySelectorAll("img").forEach((img) => {
    const src = (img.getAttribute("src") ?? "").trim()
    const isData = /^data:image\/(?:png|jpe?g|webp|gif);base64,/i.test(src)
    const isBlob = /^blob:/i.test(src)

    if (isData || isBlob) {
      const alt = img.getAttribute("alt")
      for (const attr of Array.from(img.attributes)) {
        if (attr.name !== "src" && attr.name !== "alt") {
          img.removeAttribute(attr.name)
        }
      }
      if (alt !== null) img.setAttribute("alt", alt)
      return
    }

    if (/^https?:\/\//i.test(src)) {
      img.replaceWith(doc.createTextNode(EXTERNAL_IMAGE_PLACEHOLDER))
      return
    }

    // Untrusted relative / local file / javascript: img tags are stripped.
    img.remove()
  })
}

/**
 * Normalise clipboard HTML coming from Word / Google Docs / Excel.
 * Safe to call with arbitrary HTML; returns an empty string on the server.
 */
export function normalizePastedHtml(html: string): string {
  if (!html) return ""
  if (typeof window === "undefined" || typeof DOMParser === "undefined") return ""

  const doc = new DOMParser().parseFromString(html, "text/html")

  doc
    .querySelectorAll("style, meta, link, title, xml, script, iframe, object, embed")
    .forEach((node) => node.remove())

  normalizePastedImages(doc)

  // <o:p> is an empty Word paragraph wrapper; keep any children just in case.
  doc.querySelectorAll("o\\:p").forEach((node) => {
    node.replaceWith(...Array.from(node.childNodes))
  })

  const comments: ChildNode[] = []
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_COMMENT)
  while (walker.nextNode()) comments.push(walker.currentNode as ChildNode)
  comments.forEach((node) => node.remove())

  // Preserve <font color="..."> before unwrapping <font> elements.
  doc.querySelectorAll("font").forEach((font) => {
    const color = font.getAttribute("color")
    if (color) {
      const span = doc.createElement("span")
      span.setAttribute("style", `color:${color}`)
      span.append(...Array.from(font.childNodes))
      font.replaceWith(span)
    } else {
      font.replaceWith(...Array.from(font.childNodes))
    }
  })

  convertWordLists(doc)
  normalizeInlineStyles(doc)
  doc
    .querySelectorAll("p, h1, h2, h3, h4, h5, h6, td, th")
    .forEach(applyWordAlignment)

  doc.querySelectorAll("h4, h5, h6").forEach((heading) => {
    const h3 = doc.createElement("h3")
    h3.innerHTML = heading.innerHTML
    heading.replaceWith(h3)
  })

  doc.querySelectorAll("span").forEach((span) => {
    if (!span.getAttribute("style")) {
      span.replaceWith(...Array.from(span.childNodes))
    }
  })

  return doc.body.innerHTML
}

/** Full clipboard pipeline used by the TipTap editor. */
export function cleanPastedHtml(html: string): string {
  return sanitizePastedHtml(normalizePastedHtml(html))
}

// ─── Template DSL conversion ────────────────────────────────────────────────

function escapeTablePipes(value: string): string {
  return value.replace(/\|/g, "/")
}

function inlineToDsl(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.nodeValue ?? ""
  if (node.nodeType !== Node.ELEMENT_NODE) return ""

  const element = node as HTMLElement
  const tag = element.tagName.toLowerCase()
  if (tag === "br") return "\n"

  const inner = Array.from(element.childNodes).map(inlineToDsl).join("")
  switch (tag) {
    case "strong":
    case "b":
      return inner.trim() ? `**${inner}**` : inner
    case "em":
    case "i":
      return inner.trim() ? `*${inner}*` : inner
    case "mark":
      return inner.trim() ? `==${inner}==` : inner
    case "s":
    case "strike":
    case "del":
      return inner.trim() ? `~~${inner}~~` : inner
    default:
      return inner
  }
}

function listToDsl(list: Element, depth = 0): string {
  return Array.from(list.children)
    .filter((child) => child.tagName.toLowerCase() === "li")
    .map((item) => {
      const nested = Array.from(item.children).filter((child) =>
        ["ul", "ol"].includes(child.tagName.toLowerCase())
      )
      const own = Array.from(item.childNodes)
        .filter(
          (child) =>
            !(
              child.nodeType === Node.ELEMENT_NODE &&
              ["ul", "ol"].includes((child as Element).tagName.toLowerCase())
            )
        )
        .map(inlineToDsl)
        .join("")
        .trim()
      const line = `${"  ".repeat(depth)}- ${own}`.trimEnd()
      const children = nested.map((child) => listToDsl(child, depth + 1))
      return [line, ...children].join("\n")
    })
    .join("\n")
}

function tableToDsl(table: Element): string {
  const rows = Array.from(table.querySelectorAll("tr"))
    .map((row) =>
      Array.from(row.querySelectorAll("th, td")).map((cell) =>
        escapeTablePipes(
          Array.from(cell.childNodes).map(inlineToDsl).join(" ").replace(/\s+/g, " ").trim()
        )
      )
    )
    .filter((cells) => cells.length > 0)

  if (rows.length === 0) return ""

  const width = Math.max(...rows.map((row) => row.length))
  const padded = rows.map((row) => [
    ...row,
    ...Array.from({ length: width - row.length }, () => ""),
  ])
  const [header, ...body] = padded
  const lines = [
    `| ${header.join(" | ")} |`,
    `| ${Array.from({ length: width }, () => "---").join(" | ")} |`,
    ...body.map((row) => `| ${row.join(" | ")} |`),
  ]
  return lines.join("\n")
}

function blockToDsl(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = (node.nodeValue ?? "").trim()
    return text
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return ""

  const element = node as HTMLElement
  const tag = element.tagName.toLowerCase()
  if (tag === "ul" || tag === "ol") return listToDsl(element)
  if (tag === "table") return tableToDsl(element)
  if (tag === "hr") return "---"
  if (["p", "h1", "h2", "h3", "blockquote", "pre", "div"].includes(tag)) {
    return Array.from(element.childNodes)
      .map(inlineToDsl)
      .join("")
      .trim()
  }
  return Array.from(element.childNodes).map(blockToDsl).filter(Boolean).join("\n\n")
}

/**
 * Convert pasted HTML into the completion-template DSL (`- bullet`, GFM table,
 * `**bold**`, `[1]` blanks are preserved as plain text).
 */
export function htmlToTemplateDsl(html: string): string {
  if (!html) return ""
  if (typeof window === "undefined" || typeof DOMParser === "undefined") return ""

  const safe = sanitizePastedHtml(normalizePastedHtml(html))
  const doc = new DOMParser().parseFromString(safe, "text/html")
  return Array.from(doc.body.childNodes)
    .map(blockToDsl)
    .filter((block) => block.trim().length > 0)
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}
