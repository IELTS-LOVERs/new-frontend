"use client"

import * as React from "react"
import { EditorContent, useEditor, type Editor } from "@tiptap/react"
import type { SuggestDoc, WritingSuggestion } from "@/lib/api/types"
import { cn } from "@/lib/utils"
import {
  SUGGEST_BYPASS_META,
  SUGGEST_DECORATION_REFRESH_META,
  createSuggestEditorExtensions,
  type SuggestAuthorInfo,
  type SuggestEditorMode,
  type SuggestModeStorage,
} from "../extensions/suggest-mode-plugin"
import { buildViewText, type RevisionViewMode } from "../lib/strip-inserted"

export interface RevisionEditorProps {
  docJson: SuggestDoc
  suggestions: WritingSuggestion[]
  mode: SuggestEditorMode
  viewMode: RevisionViewMode
  editable: boolean
  author: SuggestAuthorInfo
  focusedSid: string | null
  fallbackText: string
  onFocusSid?: (sid: string | null) => void
  onDocChange?: (nextDoc: SuggestDoc, nextSuggestions: WritingSuggestion[]) => void
  className?: string
  ariaLabel?: string
}

function getSuggestStorage(editor: Editor | null): SuggestModeStorage | null {
  if (!editor) return null
  const storageMap = editor.storage as unknown as Record<
    string,
    SuggestModeStorage | undefined
  >
  return storageMap.suggestModePlugin ?? null
}

export function RevisionEditor({
  docJson,
  suggestions,
  mode,
  viewMode,
  editable,
  author,
  focusedSid,
  fallbackText,
  onFocusSid,
  onDocChange,
  className,
  ariaLabel = "Trình sửa bài viết Suggest Mode",
}: RevisionEditorProps) {
  const onDocChangeRef = React.useRef(onDocChange)
  const lastJsonRef = React.useRef(JSON.stringify(docJson))
  const isInternalEmitRef = React.useRef(false)

  React.useEffect(() => {
    onDocChangeRef.current = onDocChange
  }, [onDocChange])

  const extensions = React.useMemo(
    () =>
      createSuggestEditorExtensions({
        getMode: () => "suggest",
        getAuthor: () => ({ id: "teacher-local", role: "teacher", name: "Giáo viên" }),
        getSuggestions: () => [],
        getFocusedSid: () => null,
        onSuggestionsChange: () => {},
      }),
    []
  )

  const editor = useEditor({
    immediatelyRender: false,
    editable: editable && viewMode === "markup",
    extensions,
    content: docJson,
    editorProps: {
      attributes: {
        class: cn(
          "exam-prose max-w-none font-serif text-[var(--exam-prose-size,1.0625rem)] leading-relaxed focus:outline-none min-h-[220px]"
        ),
        spellcheck: "false",
        "aria-label": ariaLabel,
      },
    },
    onUpdate: ({ editor: instance, transaction }) => {
      if (transaction.getMeta(SUGGEST_BYPASS_META)) {
        return
      }
      const nextDoc = instance.getJSON() as SuggestDoc
      lastJsonRef.current = JSON.stringify(nextDoc)
      isInternalEmitRef.current = true
      const storage = getSuggestStorage(instance)
      onDocChangeRef.current?.(nextDoc, storage?.suggestions ?? [])
    },
  })

  // Sync mutable suggest-mode storage without touching refs during render
  React.useEffect(() => {
    const storage = getSuggestStorage(editor)
    if (!storage) return
    storage.mode = mode
    storage.author = author
    storage.suggestions = suggestions
    storage.focusedSid = focusedSid
  }, [editor, mode, author, suggestions, focusedSid])

  // Sync editable state
  React.useEffect(() => {
    if (!editor) return
    const shouldEdit = editable && viewMode === "markup"
    if (editor.isEditable !== shouldEdit) {
      editor.setEditable(shouldEdit, false)
    }
  }, [editor, editable, viewMode])

  // Sync external docJson updates without disturbing caret during local typing
  React.useEffect(() => {
    if (!editor) return
    const nextJson = JSON.stringify(docJson)
    if (nextJson === lastJsonRef.current) {
      isInternalEmitRef.current = false
      return
    }
    if (isInternalEmitRef.current) {
      isInternalEmitRef.current = false
      lastJsonRef.current = nextJson
      return
    }
    const parsed = editor.schema.nodeFromJSON(docJson)
    const tr = editor.state.tr
      .replaceWith(0, editor.state.doc.content.size, parsed.content)
      .setMeta(SUGGEST_BYPASS_META, true)
    editor.view.dispatch(tr)
    lastJsonRef.current = nextJson
  }, [editor, docJson])

  // Refresh status/focus decorations when suggestions or focusedSid changes
  React.useEffect(() => {
    if (!editor) return
    const tr = editor.state.tr.setMeta(SUGGEST_DECORATION_REFRESH_META, true)
    editor.view.dispatch(tr)
  }, [editor, suggestions, focusedSid])

  const handleWrapperClick = React.useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null
      const sidEl = target?.closest("[data-sid]")
      const sid = sidEl?.getAttribute("data-sid")
      if (sid) {
        onFocusSid?.(sid)
      }
    },
    [onFocusSid]
  )

  if (viewMode !== "markup") {
    const viewText = buildViewText(docJson, suggestions, viewMode)
    return (
      <div
        data-testid={`revision-view-${viewMode}`}
        className={cn(
          "exam-prose min-h-[220px] rounded-lg border border-border bg-surface p-4 font-serif whitespace-pre-line select-text text-foreground",
          className
        )}
      >
        {viewText || fallbackText}
      </div>
    )
  }

  return (
    <div
      onClick={handleWrapperClick}
      data-testid="revision-editor-markup"
      className={cn(
        "rounded-lg border border-border bg-surface p-4 transition-colors focus-within:border-primary/50",
        className
      )}
    >
      {editor ? (
        <EditorContent editor={editor} />
      ) : (
        <div className="exam-prose min-h-[220px] font-serif whitespace-pre-line select-text text-foreground">
          {fallbackText}
        </div>
      )}
    </div>
  )
}
