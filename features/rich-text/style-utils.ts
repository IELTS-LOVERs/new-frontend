import type { CSSProperties } from "react"

/** Font sizes offered by the toolbar. Free-form px values are not allowed. */
export const FONT_SIZE_OPTIONS = [14, 16, 18, 20, 24, 28] as const

export const MIN_FONT_SIZE = 12
export const MAX_FONT_SIZE = 28

/** Line-height multipliers offered by the toolbar. */
export const LINE_HEIGHT_OPTIONS = ["1.2", "1.4", "1.6", "1.8", "2.0", "2.5"] as const

export const MIN_LINE_HEIGHT = 1.0
export const MAX_LINE_HEIGHT = 3.0

/**
 * Curated 10-color Sapphire Studio / Category text color allowlist.
 * Must stay 1:1 with backend `RICH_TEXT_COLORS` in `rich-doc.validation.ts`.
 */
export const RICH_TEXT_COLORS = [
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
] as const

/**
 * Curated 10-color highlight/background allowlist.
 * Must stay 1:1 with backend `RICH_HIGHLIGHT_COLORS` in `rich-doc.validation.ts`.
 */
export const RICH_HIGHLIGHT_COLORS = [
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
] as const

export const RICH_COLOR_PALETTE = {
  text: RICH_TEXT_COLORS,
  highlight: RICH_HIGHLIGHT_COLORS,
} as const

export const RICH_TEXT_COLOR_LABELS: Record<(typeof RICH_TEXT_COLORS)[number], string> = {
  "#11161f": "Đen mực",
  "#3f495a": "Xám đậm",
  "#5a6577": "Xám nhạt",
  "#1749b8": "Xanh Sapphire",
  "#0f766e": "Xanh ngọc",
  "#145900": "Xanh lá",
  "#8c4d07": "Nâu đồng",
  "#b83b14": "Cam đất",
  "#c9303a": "Đỏ son",
  "#0b4f63": "Xanh biển sâu",
}

export const RICH_HIGHLIGHT_COLOR_LABELS: Record<(typeof RICH_HIGHLIGHT_COLORS)[number], string> = {
  "#fef08a": "Vàng phấn",
  "#b9d7ff": "Xanh dương nhạt",
  "#9ae2f4": "Xanh lơ",
  "#a9e2d6": "Bạc hà",
  "#bce0bb": "Xanh lá nhạt",
  "#fae19e": "Hổ phách nhạt",
  "#ffc7a1": "Cam đào",
  "#ffc4be": "Đỏ hồng nhạt",
  "#ffc0d7": "Hồng phấn",
  "#e2e2e2": "Xám khói",
}

const RICH_TEXT_COLOR_SET = new Set<string>(RICH_TEXT_COLORS)
const RICH_HIGHLIGHT_COLOR_SET = new Set<string>(RICH_HIGHLIGHT_COLORS)

const NAMED_CSS_COLORS: Record<string, [number, number, number]> = {
  black: [0, 0, 0],
  white: [255, 255, 255],
  red: [255, 0, 0],
  green: [0, 128, 0],
  blue: [0, 0, 255],
  yellow: [255, 255, 0],
  orange: [255, 165, 0],
  purple: [128, 0, 128],
  pink: [255, 192, 203],
  cyan: [0, 255, 255],
  aqua: [0, 255, 255],
  teal: [0, 128, 128],
  navy: [0, 0, 128],
  maroon: [128, 0, 0],
  olive: [128, 128, 0],
  lime: [0, 255, 0],
  gray: [128, 128, 128],
  grey: [128, 128, 128],
  silver: [192, 192, 192],
  fuchsia: [255, 0, 255],
  magenta: [255, 0, 255],
  brown: [165, 42, 42],
  gold: [255, 215, 0],
}

/** Parse a CSS hex (`#rgb`, `#rrggbb`), `rgb()`/`rgba()`, or named color into `[r, g, b]`. */
export function parseCssColorToRgb(value: unknown): [number, number, number] | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim().toLowerCase()
  if (!trimmed) return null

  const hex6 = /^#([0-9a-f]{6})$/.exec(trimmed)
  if (hex6) {
    const num = Number.parseInt(hex6[1], 16)
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
  }

  const hex3 = /^#([0-9a-f]{3})$/.exec(trimmed)
  if (hex3) {
    const [r, g, b] = hex3[1].split("").map((ch) => Number.parseInt(ch + ch, 16))
    return [r, g, b]
  }

  const rgbMatch =
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([\d.]+))?\s*\)$/.exec(
      trimmed
    )
  if (rgbMatch) {
    if (rgbMatch[4] !== undefined && Number.parseFloat(rgbMatch[4]) <= 0) {
      return null
    }
    const r = Math.min(255, Math.max(0, Number.parseInt(rgbMatch[1], 10)))
    const g = Math.min(255, Math.max(0, Number.parseInt(rgbMatch[2], 10)))
    const b = Math.min(255, Math.max(0, Number.parseInt(rgbMatch[3], 10)))
    return [r, g, b]
  }

  return NAMED_CSS_COLORS[trimmed] ?? null
}

function rgbToHex([r, g, b]: [number, number, number]): string {
  const toHex = (n: number) => n.toString(16).padStart(2, "0")
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

/** Strict allowlist validator for text colors (returns lowercase hex or `null`). */
export function clampRichTextColor(value: unknown): string | null {
  const rgb = parseCssColorToRgb(value)
  if (!rgb) return null
  const hex = rgbToHex(rgb)
  return RICH_TEXT_COLOR_SET.has(hex) ? hex : null
}

/** Strict allowlist validator for highlight/background colors (returns lowercase hex or `null`). */
export function clampRichHighlightColor(value: unknown): string | null {
  const rgb = parseCssColorToRgb(value)
  if (!rgb) return null
  const hex = rgbToHex(rgb)
  return RICH_HIGHLIGHT_COLOR_SET.has(hex) ? hex : null
}

/** Map an arbitrary pasted CSS color onto the closest color in a palette. */
export function mapToPaletteColor(
  value: unknown,
  palette: readonly string[]
): string | null {
  const rgb = parseCssColorToRgb(value)
  if (!rgb || palette.length === 0) return null
  const exact = rgbToHex(rgb)
  if (palette.includes(exact)) return exact

  let best = palette[0]
  let bestDist = Number.POSITIVE_INFINITY
  for (const candidate of palette) {
    const cRgb = parseCssColorToRgb(candidate)
    if (!cRgb) continue
    const dr = rgb[0] - cRgb[0]
    const dg = rgb[1] - cRgb[1]
    const db = rgb[2] - cRgb[2]
    const dist = 2 * dr * dr + 4 * dg * dg + 3 * db * db
    if (dist < bestDist) {
      bestDist = dist
      best = candidate
    }
  }
  return best
}

/** Clamp an authored image width percentage into 10–100%. */
export function clampWidthPct(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null
  const parsed = typeof value === "number" ? value : Number.parseFloat(String(value))
  if (!Number.isFinite(parsed)) return null
  return Math.round(Math.min(100, Math.max(10, parsed)))
}

/** Clamp an authored `fontSize` value into the supported range. */
export function clampFontSize(
  value: string | number | null | undefined
): string | null {
  if (value === null || value === undefined || value === "") return null
  const parsed =
    typeof value === "number" ? value : Number.parseFloat(String(value))
  if (!Number.isFinite(parsed)) return null
  const clamped = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, parsed))
  return `${Math.round(clamped)}px`
}

/** Clamp an authored unitless `lineHeight` multiplier into 1.0–3.0. */
export function clampLineHeight(
  value: string | number | null | undefined
): string | null {
  if (value === null || value === undefined || value === "") return null
  if (typeof value === "string") {
    const trimmed = value.trim()
    if (!/^\d+(?:\.\d+)?$/.test(trimmed)) return null
  }
  const parsed = typeof value === "number" ? value : Number.parseFloat(String(value))
  if (!Number.isFinite(parsed)) return null
  const clamped = Math.min(MAX_LINE_HEIGHT, Math.max(MIN_LINE_HEIGHT, parsed))
  const rounded = Math.round(clamped * 100) / 100
  return String(rounded)
}

/** Paragraph/heading alignment choices offered by the toolbar. */
export type TextAlignValue = "left" | "center" | "right"

export const TEXT_ALIGN_VALUES: TextAlignValue[] = ["left", "center", "right"]

const TEXT_ALIGN_SET = new Set<string>(TEXT_ALIGN_VALUES)

/**
 * Normalise a persisted `textAlign` attribute. `null` means "no explicit
 * alignment": left/justify are the default flow so they are not stored, which
 * keeps the JSON small and older documents untouched.
 */
export function clampTextAlign(
  value: unknown
): TextAlignValue | null {
  if (typeof value !== "string") return null
  const normalized = value.trim().toLowerCase()
  return TEXT_ALIGN_SET.has(normalized) ? (normalized as TextAlignValue) : null
}

/** Inline style for an aligned block, or `undefined` when nothing to apply. */
export function textAlignStyle(
  value: unknown
): CSSProperties | undefined {
  const align = clampTextAlign(value)
  return align ? { textAlign: align } : undefined
}

/** Combined block-level style (`textAlign` + `lineHeight`), or `undefined`. */
export function blockStyle(
  attrs?: Record<string, unknown> | null
): CSSProperties | undefined {
  if (!attrs) return undefined
  const textAlign = clampTextAlign(attrs.textAlign)
  const lineHeight = clampLineHeight(
    typeof attrs.lineHeight === "string" || typeof attrs.lineHeight === "number"
      ? attrs.lineHeight
      : null
  )
  if (!textAlign && !lineHeight) return undefined
  return {
    ...(textAlign ? { textAlign } : {}),
    ...(lineHeight ? { lineHeight } : {}),
  }
}
