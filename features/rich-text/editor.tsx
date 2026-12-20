"use client"

import * as React from "react"
import { EditorContent, useEditor, type Editor } from "@tiptap/react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import type { RichDoc } from "@/lib/api/types"
import {
  MAX_PASTED_IMAGES,
  blobUrlToFile,
  dataUrlToFile,
  extractPastedImagesFromHtml,
  getClipboardImageFiles,
  handleEditorImageFilesPaste,
  runEditorImageUploadBatch,
  updateImageNodeByUploadId,
  type PendingUploadEntry,
} from "./extensions/paste-images"
import {
  RichImageContext,
  sanitizeRichDocForPersistence,
} from "./extensions/rich-image"
import { legacyTextToDoc } from "./legacy/convert"
import { richDocToPlainText } from "./plain-text"
import { createRichTextExtensions } from "./schema"
import { RichTextToolbar } from "./toolbar"
import { cleanPastedHtml } from "./word-paste"

export interface RichTextEditorProps {
  /** ProseMirror JSON. Takes precedence over `legacyText`. */
  value?: RichDoc | null
  /** Old marker-based string, converted to a document when `value` is absent. */
  legacyText?: string | null
  /** Presigned URL map for rendering persisted `image` nodes without `src`. */
  richMedia?: Record<string, string>
  onChange?: (doc: RichDoc, plainText: string) => void
  placeholder?: string
  disabled?: boolean
  compact?: boolean
  minHeight?: number | string
  className?: string
  editorClassName?: string
  ariaLabel?: string
  toolbarExtra?: React.ReactNode
  onEditorReady?: (editor: Editor | null) => void
}

const UPDATE_DEBOUNCE_MS = 300

function resolveInitialDoc(
  value: RichDoc | null | undefined,
  legacyText: string | null | undefined
): RichDoc {
  return value ?? legacyTextToDoc(legacyText)
}

function htmlHasOnlyImages(html: string): boolean {
  if (!html || typeof window === "undefined" || typeof DOMParser === "undefined") {
    return false
  }
  const parsed = new DOMParser().parseFromString(html, "text/html")
  const text = (parsed.body.textContent ?? "").trim()
  return text.length === 0 && parsed.body.querySelectorAll("img").length > 0
}

/**
 * Teacher-facing WYSIWYG editor. Loaded lazily on `/teacher/*` only, so the
 * student bundle never ships TipTap.
 */
export function RichTextEditor({
  value,
  legacyText,
  richMedia,
  onChange,
  placeholder,
  disabled = false,
  compact = false,
  minHeight = 120,
  className,
  editorClassName,
  ariaLabel,
  toolbarExtra,
  onEditorReady,
}: RichTextEditorProps) {
  const initialDoc = React.useMemo(
    () => resolveInitialDoc(value, legacyText),
    // The editor is re-created by the parent with a `key` when switching docs;
    // this memo only needs the first value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  const initialJson = React.useMemo(
    () => JSON.stringify(sanitizeRichDocForPersistence(initialDoc)),
    [initialDoc]
  )

  const lastAppliedRef = React.useRef(initialJson)
  const lastEmittedRef = React.useRef("")
  const onChangeRef = React.useRef(onChange)
  const retryStoreRef = React.useRef(new Map<string, File>())
  const editorRef = React.useRef<Editor | null>(null)
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const isUserDirtyRef = React.useRef(false)

  React.useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  const emit = React.useCallback((instance: Editor) => {
    const rawDoc = instance.getJSON() as RichDoc
    const doc = sanitizeRichDocForPersistence(rawDoc)
    const json = JSON.stringify(doc)
    lastEmittedRef.current = json
    lastAppliedRef.current = json
    onChangeRef.current?.(doc, richDocToPlainText(doc))
  }, [])

  const handleRetryUpload = React.useCallback((uploadId: string) => {
    const instance = editorRef.current
    const file = retryStoreRef.current.get(uploadId)
    if (!instance || !file) return
    updateImageNodeByUploadId(instance, uploadId, {
      uploading: true,
      error: null,
    })
    void runEditorImageUploadBatch(
      instance,
      [{ uploadId, file }],
      retryStoreRef.current
    )
  }, [])

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: createRichTextExtensions({ placeholder }),
    content: initialDoc,
    editorProps: {
      attributes: {
        class: cn(
          "exam-prose max-w-none text-sm leading-relaxed",
          editorClassName
        ),
        style: `min-height:${typeof minHeight === "number" ? `${minHeight}px` : minHeight}`,
        "aria-label": ariaLabel ?? "Nội dung soạn thảo",
      },
      transformPastedHTML: (html) => cleanPastedHtml(html),
      handlePaste: (_view, event) => {
        const instance = editorRef.current
        if (!instance || disabled) return false

        const clipboard = event.clipboardData
        if (!clipboard) return false

        const rawHtml = clipboard.getData("text/html") ?? ""
        const imageFiles = getClipboardImageFiles(clipboard)

        if (imageFiles.length > 0 && (!rawHtml || htmlHasOnlyImages(rawHtml))) {
          event.preventDefault()
          return handleEditorImageFilesPaste(
            instance,
            imageFiles,
            retryStoreRef.current
          )
        }

        if (rawHtml) {
          const cleaned = cleanPastedHtml(rawHtml)
          const extracted = extractPastedImagesFromHtml(
            cleaned,
            MAX_PASTED_IMAGES
          )
          if (extracted.images.length > 0) {
            event.preventDefault()
            if (extracted.truncatedCount > 0) {
              toast.warning(
                `Chỉ hỗ trợ dán tối đa ${MAX_PASTED_IMAGES} ảnh mỗi lần.`
              )
            }
            instance.commands.insertContent(extracted.html)

            void (async () => {
              const entries: PendingUploadEntry[] = []
              for (let i = 0; i < extracted.images.length; i += 1) {
                const img = extracted.images[i]
                const file = img.isBlob
                  ? await blobUrlToFile(img.src, `pasted-image-${i + 1}`)
                  : dataUrlToFile(img.src, `pasted-image-${i + 1}`)
                if (file) {
                  entries.push({ uploadId: img.uploadId, file })
                } else {
                  updateImageNodeByUploadId(instance, img.uploadId, {
                    uploading: false,
                    error: "Không đọc được ảnh đã dán.",
                  })
                }
              }
              await runEditorImageUploadBatch(
                instance,
                entries,
                retryStoreRef.current
              )
            })()
            return true
          }
        }

        return false
      },
      handleDrop: (_view, event, _slice, moved) => {
        const instance = editorRef.current
        if (moved || !instance || disabled) return false
        const dropped = Array.from(event.dataTransfer?.files ?? []).filter((f) =>
          ["image/png", "image/jpeg", "image/jpg", "image/webp"].includes(
            f.type.toLowerCase()
          )
        )
        if (dropped.length === 0) return false
        event.preventDefault()
        return handleEditorImageFilesPaste(
          instance,
          dropped,
          retryStoreRef.current
        )
      },
    },
    onUpdate: ({ editor: instance }) => {
      isUserDirtyRef.current = true
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        timerRef.current = null
        isUserDirtyRef.current = false
        emit(instance)
      }, UPDATE_DEBOUNCE_MS)
    },
    onBlur: ({ editor: instance }) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      if (isUserDirtyRef.current) {
        isUserDirtyRef.current = false
        emit(instance)
      }
    },
  })

  React.useEffect(() => {
    editorRef.current = editor ?? null
  }, [editor])

  React.useEffect(() => {
    if (!editor) return
    if (editor.isEditable !== !disabled) {
      editor.setEditable(!disabled, false)
    }
  }, [editor, disabled])

  // Sync external document changes without resetting the caret on every
  // keystroke. See lastAppliedRef notes above.
  const incomingDoc = React.useMemo(
    () => resolveInitialDoc(value, legacyText),
    [value, legacyText]
  )
  const incomingJson = React.useMemo(
    () => JSON.stringify(sanitizeRichDocForPersistence(incomingDoc)),
    [incomingDoc]
  )

  React.useEffect(() => {
    if (!editor) return
    if (incomingJson === lastAppliedRef.current) return
    if (incomingJson === lastEmittedRef.current) {
      lastAppliedRef.current = incomingJson
      return
    }
    const currentCleanJson = JSON.stringify(
      sanitizeRichDocForPersistence(editor.getJSON() as RichDoc)
    )
    if (currentCleanJson === incomingJson) {
      lastAppliedRef.current = incomingJson
      return
    }
    editor.commands.setContent(incomingDoc, { emitUpdate: false })
    lastAppliedRef.current = incomingJson
  }, [editor, incomingDoc, incomingJson])

  React.useEffect(() => {
    onEditorReady?.(editor ?? null)
    return () => {
      onEditorReady?.(null)
    }
  }, [editor, onEditorReady])

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      const instance = editorRef.current
      if (instance && isUserDirtyRef.current) {
        isUserDirtyRef.current = false
        emit(instance)
      }
    }
  }, [emit])

  const handleToolbarImageFiles = React.useCallback(
    (files: File[]) => {
      if (!editor || disabled) return
      handleEditorImageFilesPaste(editor, files, retryStoreRef.current)
    },
    [editor, disabled]
  )

  const imageContextValue = React.useMemo(
    () => ({ richMedia, onRetryUpload: handleRetryUpload }),
    [richMedia, handleRetryUpload]
  )

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-card shadow-xs focus-within:border-primary/40",
        className
      )}
    >
      <div className="border-b border-border bg-muted/20 px-2 py-1.5">
        <RichTextToolbar
          editor={editor}
          disabled={disabled}
          compact={compact}
          onUploadImageFiles={handleToolbarImageFiles}
          extra={toolbarExtra}
        />
      </div>
      <RichImageContext.Provider value={imageContextValue}>
        <EditorContent
          editor={editor}
          className="px-3 py-2.5 [&_.ProseMirror]:min-h-full [&_.ProseMirror_table]:my-3 [&_.ProseMirror_table]:w-full [&_.ProseMirror_table]:border-collapse [&_.ProseMirror_td]:border [&_.ProseMirror_td]:border-border [&_.ProseMirror_td]:px-2.5 [&_.ProseMirror_td]:py-1.5 [&_.ProseMirror_th]:border [&_.ProseMirror_th]:border-border [&_.ProseMirror_th]:bg-muted/50 [&_.ProseMirror_th]:px-2.5 [&_.ProseMirror_th]:py-1.5 [&_.ProseMirror_th]:font-semibold"
        />
      </RichImageContext.Provider>
    </div>
  )
}
