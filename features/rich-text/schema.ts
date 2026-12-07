import { Extension } from "@tiptap/core"
import Highlight from "@tiptap/extension-highlight"
import Placeholder from "@tiptap/extension-placeholder"
import { TableKit } from "@tiptap/extension-table"
import TextAlign from "@tiptap/extension-text-align"
import {
  BackgroundColor,
  Color,
  FontSize,
  TextStyle,
} from "@tiptap/extension-text-style"
import StarterKit from "@tiptap/starter-kit"
import { RichImage } from "./extensions/rich-image"
import { clampLineHeight, TEXT_ALIGN_VALUES } from "./style-utils"

export {
  FONT_SIZE_OPTIONS,
  MIN_FONT_SIZE,
  MAX_FONT_SIZE,
  LINE_HEIGHT_OPTIONS,
  MIN_LINE_HEIGHT,
  MAX_LINE_HEIGHT,
  RICH_TEXT_COLORS,
  RICH_HIGHLIGHT_COLORS,
  RICH_COLOR_PALETTE,
  RICH_TEXT_COLOR_LABELS,
  RICH_HIGHLIGHT_COLOR_LABELS,
  parseCssColorToRgb,
  clampRichTextColor,
  clampRichHighlightColor,
  mapToPaletteColor,
  clampWidthPct,
  clampFontSize,
  clampLineHeight,
  type TextAlignValue,
  TEXT_ALIGN_VALUES,
  clampTextAlign,
  textAlignStyle,
  blockStyle,
} from "./style-utils"

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    blockLineHeight: {
      setBlockLineHeight: (lineHeight: string) => ReturnType
      unsetBlockLineHeight: () => ReturnType
    }
  }
}

export const BlockLineHeight = Extension.create<{ types: string[] }>({
  name: "blockLineHeight",

  addOptions() {
    return {
      types: ["paragraph", "heading"],
    }
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (element) =>
              clampLineHeight(element.style.lineHeight) ?? null,
            renderHTML: (attributes) => {
              const value = clampLineHeight(attributes.lineHeight)
              return value ? { style: `line-height: ${value}` } : {}
            },
          },
        },
      },
    ]
  },

  addCommands() {
    return {
      setBlockLineHeight:
        (lineHeight: string) =>
        ({ commands }) => {
          const valid = clampLineHeight(lineHeight)
          if (!valid) return false
          return this.options.types
            .map((type) =>
              commands.updateAttributes(type, { lineHeight: valid })
            )
            .some(Boolean)
        },
      unsetBlockLineHeight:
        () =>
        ({ commands }) => {
          return this.options.types
            .map((type) => commands.resetAttributes(type, "lineHeight"))
            .some(Boolean)
        },
    }
  },
})

export function createRichTextExtensions(options?: { placeholder?: string }) {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: {
        openOnClick: false,
        autolink: false,
        HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
      },
    }),
    TextStyle,
    Color,
    BackgroundColor,
    FontSize,
    BlockLineHeight,
    TextAlign.configure({
      types: ["paragraph", "heading"],
      alignments: TEXT_ALIGN_VALUES,
      defaultAlignment: "left",
    }),
    Highlight.configure({ multicolor: true }),
    TableKit.configure({
      table: {
        resizable: false,
      },
    }),
    RichImage,
    ...(options?.placeholder
      ? [Placeholder.configure({ placeholder: options.placeholder })]
      : []),
  ]
}
