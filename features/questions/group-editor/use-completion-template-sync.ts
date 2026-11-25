"use client"

import * as React from "react"
import type { Editor } from "@tiptap/react"
import { toast } from "sonner"
import { createClientId } from "@/lib/utils"
import { richDocToPlainText } from "@/features/rich-text/plain-text"
import { htmlToTemplateDsl } from "@/features/rich-text/word-paste"
import type { QuestionGroupType, QuestionItem, RichDoc } from "@/lib/api/types"
import {
  appendToken,
  buildSampleTable,
  compactTemplateQuestions,
  compactTemplateWithDoc,
  extractTemplatePlaceholders,
  insertTokenAtCursor,
  nextBlankNumber,
  reconcileTemplateQuestions,
  removeRichDocPlaceholder,
  removeTemplatePlaceholder,
} from "../lib/completion-template"
import {
  isTemplateCompletionGroupType,
  type GroupConfig,
} from "./group-config-types"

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

/** True only while `[` or `{{` is left unclosed mid-typing (unlike blankless text). */
function hasUnclosedPlaceholder(template: string): boolean {
  let inBracket = false
  let inBrace = false
  for (let i = 0; i < template.length; i++) {
    const ch = template[i]
    if (ch === "[") {
      if (inBracket) return true
      inBracket = true
      continue
    }
    if (ch === "]") {
      inBracket = false
      continue
    }
    if (ch === "{" && template[i + 1] === "{") {
      if (inBrace) return true
      inBrace = true
      i += 1
      continue
    }
    if (ch === "}" && template[i + 1] === "}") {
      inBrace = false
      i += 1
    }
  }
  return inBracket || inBrace
}

/**
 * Strict 1-to-1 bijection check required before calling
 * `compactTemplateQuestions` / `compactTemplateWithDoc` so unreferenced
 * questions never shift newly inserted placeholders.
 */
function canCompactTemplate(
  template: string,
  questions: ReadonlyArray<QuestionItem>
): boolean {
  const blanks = extractTemplatePlaceholders(template)
  if (blanks.length === 0 || questions.length !== blanks.length) return false
  const blankSet = new Set(blanks)
  const seen = new Set<number>()
  for (const q of questions) {
    if (!blankSet.has(q.questionNumber) || seen.has(q.questionNumber)) {
      return false
    }
    seen.add(q.questionNumber)
  }
  return true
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

  /**
   * The template and the answer rows below change together synchronously (insert
   * a blank / delete a row), so this remembers the latest in-flight update
   * between clicks before the parent re-renders.
   */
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

  // Clear optimistic buffer only when committed template/questions/groupId change.
  React.useEffect(() => {
    pendingUpdateRef.current = null
  }, [groupId, templateValue, templateDocValue, questions])

  const readQuestions = (): QuestionItem[] => {
    const pending = pendingUpdateRef.current
    return pending ? pending.questions : latestRef.current.questions
  }

  const readTemplateValue = (): string => {
    const pending = pendingUpdateRef.current
    if (pending) return pending.template
    const raw = latestRef.current.config.template
    return typeof raw === "string" ? raw : ""
  }

  const readTemplateDoc = (): RichDoc | null => {
    const pending = pendingUpdateRef.current
    if (pending && pending.templateDoc !== undefined) {
      return pending.templateDoc
    }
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

  // Realtime two-way sync: adding/removing a `[X]` blank in the template
  // reconciles the answer rows below automatically. The first run only records
  // the loaded template (and heals missing questions add-only).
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
      if (
        templateValue.trim().length === 0 ||
        hasUnclosedPlaceholder(templateValue)
      ) {
        return
      }
      const { changed } = reconcileTemplateQuestions(
        templateValue,
        latestRef.current.questions,
        (num) => createClientId(`q-${num}`),
        { addOnly: true }
      )
      if (!changed) return
      const handle = setTimeout(() => {
        if (pendingUpdateRef.current) return
        const rawTemplate = latestRef.current.config.template
        const latestTemplate =
          typeof rawTemplate === "string" ? rawTemplate : ""
        if (
          latestTemplate.trim().length === 0 ||
          hasUnclosedPlaceholder(latestTemplate)
        ) {
          return
        }
        const { questions: freshHealed, changed: freshChanged } =
          reconcileTemplateQuestions(
            latestTemplate,
            latestRef.current.questions,
            (num) => createClientId(`q-${num}`),
            { addOnly: true }
          )
        if (!freshChanged) return
        latestRef.current.onUpdateGroup({ questions: freshHealed })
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
      const currentTemplate =
        typeof currentConfig.template === "string" ? currentConfig.template : ""
      const currentDoc =
        (currentConfig.templateDoc as RichDoc | null | undefined) ?? undefined
      const baseQuestions = latestRef.current.questions

      const { questions: reconciled, changed } = reconcileTemplateQuestions(
        currentTemplate,
        baseQuestions,
        (num) => createClientId(`q-${num}`)
      )
      if (!changed) return

      const compacted = canCompactTemplate(currentTemplate, reconciled)
        ? compactTemplateWithDoc(currentTemplate, currentDoc, reconciled)
        : {
            template: currentTemplate,
            templateDoc: currentDoc,
            questions: reconciled,
          }
      if (
        compacted.template !== currentTemplate ||
        compacted.templateDoc !== currentDoc
      ) {
        const editor = latestRef.current.useRichTemplateEditor
          ? templateEditorRef.current
          : null
        if (
          editor &&
          compacted.templateDoc &&
          compacted.templateDoc !== currentDoc
        ) {
          const { from, to } = editor.state.selection
          editor.commands.setContent(compacted.templateDoc, {
            emitUpdate: false,
          })
          editor.commands.setTextSelection({ from, to })
        }
        pendingUpdateRef.current = {
          template: compacted.template,
          questions: compacted.questions,
          ...(compacted.templateDoc !== undefined
            ? { templateDoc: compacted.templateDoc }
            : {}),
        }
        lastSyncedTemplate.current = compacted.template
        latestRef.current.onUpdateGroup({
          config: {
            ...currentConfig,
            template: compacted.template,
            ...(compacted.templateDoc !== undefined
              ? { templateDoc: compacted.templateDoc }
              : {}),
          },
          questions: compacted.questions,
        })
        return
      }

      pendingUpdateRef.current = {
        template: currentTemplate,
        questions: reconciled,
      }
      latestRef.current.onUpdateGroup({
        config: {
          ...currentConfig,
          template: currentTemplate,
        },
        questions: reconciled,
      })
    }, 400)

    return () => clearTimeout(handle)
  }, [groupId, isTemplateCompletion, templateValue])

  const nextBlank = nextBlankNumber(questions)

  const shouldReconcileRemovals = (baseTemplate: string): boolean => {
    if (hasUnclosedPlaceholder(baseTemplate)) return false
    if (extractTemplatePlaceholders(baseTemplate).length === 0) return true
    return (
      baseTemplate !== lastSyncedTemplate.current &&
      extractTemplatePlaceholders(lastSyncedTemplate.current ?? "").length > 0
    )
  }

  const getNextBlankNum = (): number => {
    const fromQuestions = nextBlankNumber(readQuestions())
    const blanks = new Set(extractTemplatePlaceholders(readTemplateValue()))
    const editor = latestRef.current.useRichTemplateEditor
      ? templateEditorRef.current
      : null
    if (editor) {
      for (const n of extractTemplatePlaceholders(
        richDocToPlainText(editor.getJSON() as RichDoc)
      )) {
        blanks.add(n)
      }
    }
    const fromTemplate = blanks.size > 0 ? Math.max(...blanks) + 1 : 1
    return Math.max(fromQuestions, fromTemplate)
  }

  const insertTemplateText = (snippet: string, block = false) => {
    const editor = latestRef.current.useRichTemplateEditor
      ? templateEditorRef.current
      : null
    if (editor) {
      const currentQuestions = readQuestions()
      const preInsertPlain = richDocToPlainText(editor.getJSON() as RichDoc)
      const reconcileRemovals = shouldReconcileRemovals(preInsertPlain)
      editor.chain().focus().insertContent(snippet).run()
      const rawDoc = editor.getJSON() as RichDoc
      const plain = richDocToPlainText(rawDoc)
      const { questions: withBlanks } = reconcileTemplateQuestions(
        plain,
        currentQuestions,
        (num) => createClientId(`q-${num}`),
        { addOnly: !reconcileRemovals }
      )
      const compacted = canCompactTemplate(plain, withBlanks)
        ? compactTemplateWithDoc(plain, rawDoc, withBlanks)
        : { template: plain, templateDoc: rawDoc, questions: withBlanks }
      if (compacted.templateDoc && compacted.templateDoc !== rawDoc) {
        const { from, to } = editor.state.selection
        editor.commands.setContent(compacted.templateDoc, { emitUpdate: false })
        editor.commands.setTextSelection({ from, to })
      }
      lastSyncedTemplate.current = compacted.template
      applyTemplate(
        compacted.template,
        compacted.questions,
        compacted.templateDoc ?? rawDoc
      )
      return
    }

    const el = textareaRef.current
    const isFocused =
      !!el && typeof document !== "undefined" && document.activeElement === el
    const currentQuestions = readQuestions()
    const currentTemplate = readTemplateValue()
    const reconcileRemovals = shouldReconcileRemovals(currentTemplate)

    const commit = (value: string) => {
      const { questions: withBlanks } = reconcileTemplateQuestions(
        value,
        currentQuestions,
        (num) => createClientId(`q-${num}`),
        { addOnly: !reconcileRemovals }
      )
      const compacted = canCompactTemplate(value, withBlanks)
        ? compactTemplateQuestions(value, withBlanks)
        : { template: value, questions: withBlanks }
      lastSyncedTemplate.current = compacted.template
      applyTemplate(compacted.template, compacted.questions)
      return compacted.template
    }

    if (isFocused && el) {
      const { value, caret } = insertTokenAtCursor(
        currentTemplate,
        snippet,
        el.selectionStart ?? currentTemplate.length,
        el.selectionEnd ?? el.selectionStart ?? currentTemplate.length
      )
      const nextTemplate = commit(value)
      requestAnimationFrame(() => {
        const node = textareaRef.current
        if (node) {
          node.focus()
          const offset = nextTemplate.length - value.length
          node.setSelectionRange(caret + offset, caret + offset)
        }
      })
      return
    }

    let nextValue: string
    if (block) {
      nextValue =
        currentTemplate.trim().length === 0
          ? snippet
          : currentTemplate.replace(/\s+$/, "") + "\n\n" + snippet
    } else {
      nextValue = appendToken(currentTemplate, snippet).value
    }
    commit(nextValue)
  }

  const handleInsertBlank = () => {
    const blankNum = getNextBlankNum()
    insertTemplateText(`[${blankNum}]`)
  }

  const handleInsertTableTemplate = () => {
    const blankNum = getNextBlankNum()
    insertTemplateText(buildSampleTable(blankNum), true)
  }

  const handleRemoveBlankQuestion = (q: QuestionItem) => {
    const editor = latestRef.current.useRichTemplateEditor
      ? templateEditorRef.current
      : null
    const editorDoc = editor ? (editor.getJSON() as RichDoc) : null
    const currentTemplate = editorDoc
      ? richDocToPlainText(editorDoc)
      : readTemplateValue()
    const currentDoc = editorDoc ?? readTemplateDoc()
    const cleanedTemplate = removeTemplatePlaceholder(
      currentTemplate,
      q.questionNumber
    )
    const cleanedDoc = removeRichDocPlaceholder(currentDoc, q.questionNumber)
    const remaining = readQuestions().filter((item) => item.id !== q.id)
    let nextQuestions = remaining
    if (!hasUnclosedPlaceholder(cleanedTemplate)) {
      if (extractTemplatePlaceholders(cleanedTemplate).length > 0) {
        nextQuestions = reconcileTemplateQuestions(
          cleanedTemplate,
          remaining,
          (num) => createClientId(`q-${num}`),
          { addOnly: false }
        ).questions
      } else if (
        extractTemplatePlaceholders(
          lastSyncedTemplate.current ?? currentTemplate
        ).length > 0 ||
        extractTemplatePlaceholders(currentTemplate).length > 0
      ) {
        nextQuestions = []
      }
    }
    const nextTemplate = canCompactTemplate(cleanedTemplate, nextQuestions)
      ? compactTemplateWithDoc(cleanedTemplate, cleanedDoc, nextQuestions)
      : {
          template: cleanedTemplate,
          templateDoc: cleanedDoc,
          questions: nextQuestions,
        }
    if (
      editor &&
      nextTemplate.templateDoc &&
      nextTemplate.templateDoc !== currentDoc
    ) {
      const { from, to } = editor.state.selection
      editor.commands.setContent(nextTemplate.templateDoc, {
        emitUpdate: false,
      })
      editor.commands.setTextSelection({ from, to })
    }
    const finalBlanks = extractTemplatePlaceholders(nextTemplate.template)
    const isSynced =
      !hasUnclosedPlaceholder(nextTemplate.template) &&
      ((finalBlanks.length === 0 && nextTemplate.questions.length === 0) ||
        canCompactTemplate(nextTemplate.template, nextTemplate.questions))
    if (isSynced) {
      lastSyncedTemplate.current = nextTemplate.template
    }
    applyTemplate(
      nextTemplate.template,
      nextTemplate.questions,
      currentDoc ? nextTemplate.templateDoc : undefined
    )
  }

  const handleTemplatePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const clipboard = e.clipboardData
    if (!clipboard) return
    const hasImage = Array.from(clipboard.items ?? []).some((item) =>
      item.type.startsWith("image/")
    )
    if (hasImage) {
      e.preventDefault()
      toast.info(
        "Ảnh trong clipboard chưa được dán vào mẫu. Hãy thêm ảnh qua mục “Ảnh của nhóm”."
      )
      return
    }
    const html = clipboard.getData("text/html")
    if (!html) return
    const dsl = htmlToTemplateDsl(html)
    if (!dsl) return
    e.preventDefault()
    const el = e.currentTarget
    const currentTemplate = readTemplateValue()
    const currentQuestions = readQuestions()
    const start = el.selectionStart ?? currentTemplate.length
    const end = el.selectionEnd ?? start
    const nextValue =
      currentTemplate.slice(0, start) + dsl + currentTemplate.slice(end)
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
        const caret = start + dsl.length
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
