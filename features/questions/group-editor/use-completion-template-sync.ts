"use client"

import * as React from "react"
import type { Editor } from "@tiptap/react"
import { toast } from "sonner"
import type { QuestionGroupType, QuestionItem, RichDoc } from "@/lib/api/types"
import { buildSampleTable, nextBlankNumber } from "../lib/completion-template"
import {
  isTemplateCompletionGroupType,
  type GroupConfig,
} from "./group-config-types"
import {
  hasUnclosedPlaceholder,
  insertSnippetIntoTextarea,
  resolveWordPasteAction,
} from "./completion-sync-helpers"
import {
  computeDebouncedSyncResult,
  computeInitialHealQuestions,
  computeNextBlankNumber,
  computeRemovedBlankPatch,
  insertSnippetIntoRichEditor,
} from "./completion-sync-rich-doc"

export interface UseCompletionTemplateSyncParams {
  groupId: string
  groupType: QuestionGroupType
  config: GroupConfig
  questions: QuestionItem[]
  useRichTemplateEditor: boolean
  onUpdateGroup: (patch: Record<string, unknown>) => void
}

export interface UseCompletionTemplateSyncResult {
  templateValue: string
  templateDocValue: RichDoc | null
  nextBlank: number
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
  tableTemplateContainerRef: React.RefObject<HTMLDivElement | null>
  templateEditorRef: React.MutableRefObject<Editor | null>
  handleInsertBlank: () => void
  handleInsertTableTemplate: () => void
  handleRemoveBlankQuestion: (q: QuestionItem) => void
  handleTemplatePaste: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void
}

export function useCompletionTemplateSync({
  groupId,
  groupType,
  config,
  questions,
  useRichTemplateEditor,
  onUpdateGroup,
}: UseCompletionTemplateSyncParams): UseCompletionTemplateSyncResult {
  const isTemplateCompletion = isTemplateCompletionGroupType(groupType)
  const templateValue: string =
    typeof config.template === "string" ? config.template : ""
  const templateDocValue =
    (config.templateDoc as RichDoc | null | undefined) ?? null

  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null)
  const tableTemplateContainerRef = React.useRef<HTMLDivElement | null>(null)
  const templateEditorRef = React.useRef<Editor | null>(null)

  const lastGroupIdRef = React.useRef<string>(groupId)
  const lastSyncedTemplate = React.useRef<string | null>(null)
  const templateInitialized = React.useRef(false)

  const pendingUpdateRef = React.useRef<{
    template: string
    questions: QuestionItem[]
    templateDoc?: RichDoc | null
  } | null>(null)

  const latestRef = React.useRef({
    config,
    questions,
    onUpdateGroup,
    useRichTemplateEditor,
  })

  React.useEffect(() => {
    latestRef.current = {
      config,
      questions,
      onUpdateGroup,
      useRichTemplateEditor,
    }
  }, [config, questions, onUpdateGroup, useRichTemplateEditor])

  React.useEffect(() => {
    pendingUpdateRef.current = null
  }, [groupId, templateValue, templateDocValue, questions])

  const readQuestions = (): QuestionItem[] =>
    pendingUpdateRef.current?.questions ?? latestRef.current.questions

  const readTemplateValue = (): string => {
    if (pendingUpdateRef.current) return pendingUpdateRef.current.template
    const raw = latestRef.current.config.template
    return typeof raw === "string" ? raw : ""
  }

  const readTemplateDoc = (): RichDoc | null => {
    const pending = pendingUpdateRef.current
    if (pending && pending.templateDoc !== undefined) return pending.templateDoc
    return (
      (latestRef.current.config.templateDoc as RichDoc | null | undefined) ??
      null
    )
  }

  const applyTemplate = (
    template: string,
    nextQuestions: QuestionItem[],
    templateDoc?: RichDoc | null
  ) => {
    pendingUpdateRef.current = {
      template,
      questions: nextQuestions,
      ...(templateDoc !== undefined ? { templateDoc } : {}),
    }
    latestRef.current.onUpdateGroup({
      config: {
        ...latestRef.current.config,
        template,
        ...(templateDoc !== undefined ? { templateDoc } : {}),
      },
      questions: nextQuestions,
    })
  }

  React.useEffect(() => {
    if (lastGroupIdRef.current !== groupId) {
      lastGroupIdRef.current = groupId
      templateInitialized.current = false
      lastSyncedTemplate.current = null
      pendingUpdateRef.current = null
    }

    if (!isTemplateCompletion) return

    if (!templateInitialized.current) {
      templateInitialized.current = true
      lastSyncedTemplate.current = templateValue
      if (!computeInitialHealQuestions(templateValue, latestRef.current.questions)) {
        return
      }
      const handle = setTimeout(() => {
        if (pendingUpdateRef.current) return
        const rawTemplate = latestRef.current.config.template
        const latestTemplate =
          typeof rawTemplate === "string" ? rawTemplate : ""
        const healed = computeInitialHealQuestions(
          latestTemplate,
          latestRef.current.questions
        )
        if (!healed) return
        latestRef.current.onUpdateGroup({ questions: healed })
      }, 0)
      return () => clearTimeout(handle)
    }

    if (templateValue === lastSyncedTemplate.current) return
    if (
      templateValue.trim().length === 0 ||
      hasUnclosedPlaceholder(templateValue)
    ) {
      return
    }

    const handle = setTimeout(() => {
      if (pendingUpdateRef.current) return
      lastSyncedTemplate.current = templateValue
      const currentConfig = latestRef.current.config
      const editor = latestRef.current.useRichTemplateEditor
        ? templateEditorRef.current
        : null
      const result = computeDebouncedSyncResult(
        currentConfig,
        latestRef.current.questions,
        editor
      )
      if (!result) return

      if (result.kind === "compacted") {
        lastSyncedTemplate.current = result.template
        applyTemplate(result.template, result.questions, result.templateDoc)
        return
      }
      applyTemplate(result.template, result.questions)
    }, 400)

    return () => clearTimeout(handle)
  }, [groupId, isTemplateCompletion, templateValue])

  const nextBlank = nextBlankNumber(questions)

  const getNextBlankNum = () =>
    computeNextBlankNumber(
      readQuestions(),
      readTemplateValue(),
      latestRef.current.useRichTemplateEditor ? templateEditorRef.current : null
    )

  const insertTemplateText = (snippet: string, block = false) => {
    const editor = latestRef.current.useRichTemplateEditor
      ? templateEditorRef.current
      : null
    if (editor) {
      const res = insertSnippetIntoRichEditor(
        editor,
        snippet,
        readQuestions(),
        lastSyncedTemplate.current
      )
      lastSyncedTemplate.current = res.template
      applyTemplate(res.template, res.questions, res.templateDoc)
      return
    }

    const res = insertSnippetIntoTextarea(
      textareaRef.current,
      snippet,
      block,
      readTemplateValue(),
      readQuestions(),
      lastSyncedTemplate.current
    )
    lastSyncedTemplate.current = res.template
    applyTemplate(res.template, res.questions)
    if (res.caretOffset !== null) {
      const caret = res.caretOffset
      requestAnimationFrame(() => {
        const node = textareaRef.current
        if (node) {
          node.focus()
          node.setSelectionRange(caret, caret)
        }
      })
    }
  }

  const handleInsertBlank = () => insertTemplateText(`[${getNextBlankNum()}]`)
  const handleInsertTableTemplate = () =>
    insertTemplateText(buildSampleTable(getNextBlankNum()), true)

  const handleRemoveBlankQuestion = (q: QuestionItem) => {
    const editor = latestRef.current.useRichTemplateEditor
      ? templateEditorRef.current
      : null
    const res = computeRemovedBlankPatch(
      q,
      editor,
      readTemplateValue(),
      readTemplateDoc(),
      readQuestions(),
      lastSyncedTemplate.current
    )
    if (res.syncedTemplate !== null) {
      lastSyncedTemplate.current = res.syncedTemplate
    }
    applyTemplate(res.template, res.questions, res.templateDoc)
  }

  const handleTemplatePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const action = resolveWordPasteAction(e.clipboardData)
    if (!action) return
    e.preventDefault()
    if (action.kind === "image") {
      toast.info(
        "Ảnh trong clipboard chưa được dán vào mẫu. Hãy thêm ảnh qua mục “Ảnh của nhóm”."
      )
      return
    }
    const el = e.currentTarget
    const currentTemplate = readTemplateValue()
    const currentQuestions = readQuestions()
    const start = el.selectionStart ?? currentTemplate.length
    const end = el.selectionEnd ?? start
    const nextValue =
      currentTemplate.slice(0, start) + action.dsl + currentTemplate.slice(end)
    pendingUpdateRef.current = {
      template: nextValue,
      questions: currentQuestions,
    }
    latestRef.current.onUpdateGroup({
      config: { ...latestRef.current.config, template: nextValue },
    })
    requestAnimationFrame(() => {
      const node = textareaRef.current
      if (node) {
        node.focus()
        const caret = start + action.dsl.length
        node.setSelectionRange(caret, caret)
      }
    })
    toast.success("Đã chuyển nội dung dán từ Word sang định dạng mẫu.")
  }

  return {
    templateValue,
    templateDocValue,
    nextBlank,
    textareaRef,
    tableTemplateContainerRef,
    templateEditorRef,
    handleInsertBlank,
    handleInsertTableTemplate,
    handleRemoveBlankQuestion,
    handleTemplatePaste,
  }
}
