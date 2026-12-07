import * as React from "react"
import Image from "@tiptap/extension-image"
import { ReactNodeViewRenderer } from "@tiptap/react"

import type { RichDoc, RichTextNodeJSON } from "@/lib/api/types"
import { clampWidthPct } from "../style-utils"
import { RichImageNodeView } from "./rich-image-view"

export interface RichImageContextValue {
  richMedia?: Record<string, string>
  onRetryUpload?: (uploadId: string) => void
}

export const RichImageContext = React.createContext<RichImageContextValue>({})

export interface RichImageAttrs {
  mediaId?: string | null
  src?: string | null
  alt?: string | null
  caption?: string | null
  widthPct?: number | null
  uploadId?: string | null
  uploading?: boolean
  error?: string | null
}

export interface RichImageExtensionOptions {
  inline: boolean
  allowBase64: boolean
  HTMLAttributes: Record<string, unknown>
  resize: false
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    richImage: {
      setRichImage: (options: RichImageAttrs) => ReturnType
    }
  }
}

export const RichImage = Image.extend<RichImageExtensionOptions>({
  name: "image",

  addOptions() {
    return {
      ...this.parent?.(),
      inline: false,
      allowBase64: true,
      HTMLAttributes: {},
      resize: false as const,
    }
  },

  addAttributes() {
    return {
      mediaId: {
        default: null,
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-media-id") || null,
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.mediaId ? { "data-media-id": String(attributes.mediaId) } : {},
      },
      src: {
        default: null,
      },
      alt: {
        default: null,
      },
      caption: {
        default: null,
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-caption") || null,
        renderHTML: (attributes: Record<string, unknown>) =>
          attributes.caption ? { "data-caption": String(attributes.caption) } : {},
      },
      widthPct: {
        default: 100,
        parseHTML: (element: HTMLElement) => {
          const raw =
            element.getAttribute("data-width-pct") ?? element.style.width ?? null
          return clampWidthPct(raw) ?? 100
        },
        renderHTML: (attributes: Record<string, unknown>) => {
          const pct = clampWidthPct(attributes.widthPct)
          return pct ? { "data-width-pct": String(pct) } : {}
        },
      },
      uploadId: {
        default: null,
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-upload-id") || null,
        renderHTML: () => ({}),
      },
      uploading: {
        default: false,
        parseHTML: (element: HTMLElement) =>
          element.getAttribute("data-uploading") === "true",
        renderHTML: () => ({}),
      },
      error: {
        default: null,
        rendered: false,
      },
    }
  },

  parseHTML() {
    return [
      { tag: "img[data-media-id]" },
      { tag: "img[data-upload-id]" },
      { tag: 'img[src^="data:image/"]' },
      { tag: 'img[src^="blob:"]' },
    ]
  },

  addCommands() {
    return {
      ...this.parent?.(),
      setRichImage:
        (options: RichImageAttrs) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: {
              mediaId: options.mediaId ?? null,
              src: options.src ?? null,
              alt: options.alt ?? null,
              caption: options.caption ?? null,
              widthPct: clampWidthPct(options.widthPct) ?? 100,
              uploadId: options.uploadId ?? null,
              uploading: Boolean(options.uploading),
              error: options.error ?? null,
            },
          })
        },
    }
  },

  addNodeView() {
    return ReactNodeViewRenderer(RichImageNodeView)
  },
})

function cleanNodeForPersistence(node: RichTextNodeJSON): RichTextNodeJSON | null {
  if (node.type === "image") {
    const attrs = (node.attrs ?? {}) as Record<string, unknown>
    const mediaId =
      typeof attrs.mediaId === "string" ? attrs.mediaId.trim() : ""
    if (!mediaId || attrs.uploading === true || Boolean(attrs.error)) {
      return null
    }
    const alt = typeof attrs.alt === "string" && attrs.alt.trim() ? attrs.alt.trim() : undefined
    const caption =
      typeof attrs.caption === "string" && attrs.caption.trim()
        ? attrs.caption.trim()
        : undefined
    const widthPct = clampWidthPct(attrs.widthPct)

    return {
      type: "image",
      attrs: {
        mediaId,
        ...(alt ? { alt } : {}),
        ...(caption ? { caption } : {}),
        ...(widthPct !== null ? { widthPct } : {}),
      },
    }
  }

  if (!node.content) return node

  const nextContent = node.content
    .map(cleanNodeForPersistence)
    .filter((child): child is RichTextNodeJSON => child !== null)

  return {
    ...node,
    content: nextContent,
  }
}

/**
 * Strip transient upload state, un-uploaded image placeholders, and temporary
 * `src` URLs (`data:`, `blob:`, `http:`) before calling `onChange` / saving.
 */
export function sanitizeRichDocForPersistence(doc: RichDoc): RichDoc {
  const nextContent = (doc.content ?? [])
    .map(cleanNodeForPersistence)
    .filter((child): child is RichTextNodeJSON => child !== null)

  return {
    type: "doc",
    content: nextContent.length > 0 ? nextContent : [{ type: "paragraph" }],
  }
}
