import DOMPurify from "dompurify"
import { clampRichHighlightColor } from "./style-utils"

/**
 * Allowlist for pasted HTML. Everything the editor can represent is kept;
 * everything else (scripts, styles, untrusted images, Word-specific nodes) is removed.
 */
const ALLOWED_TAGS = [
  "p",
  "br",
  "h1",
  "h2",
  "h3",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "del",
  "mark",
  "span",
  "ul",
  "ol",
  "li",
  "blockquote",
  "code",
  "pre",
  "table",
  "thead",
  "tbody",
  "tr",
  "td",
  "th",
  "hr",
  "a",
  "img",
]

const ALLOWED_ATTR = ["style", "href", "colspan", "rowspan", "src", "alt"]

export function sanitizePastedHtml(html: string): string {
  if (!html) return ""
  if (typeof window === "undefined") return ""

  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ["style", "script", "iframe", "object", "embed"],
  })

  if (typeof DOMParser === "undefined") return clean

  const doc = new DOMParser().parseFromString(clean, "text/html")
  doc.querySelectorAll("img").forEach((img) => {
    const src = (img.getAttribute("src") ?? "").trim()
    const isData = /^data:image\/(?:png|jpe?g|webp|gif);base64,/i.test(src)
    const isBlob = /^blob:/i.test(src)
    if (!isData && !isBlob) {
      img.remove()
    }
  })

  doc.querySelectorAll("mark").forEach((mark) => {
    const bg = clampRichHighlightColor(mark.style.backgroundColor)
    if (bg) {
      mark.setAttribute("data-color", bg)
      mark.setAttribute("style", `background-color:${bg};color:inherit`)
    }
  })

  return doc.body.innerHTML
}
