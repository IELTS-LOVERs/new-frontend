import type { Editor } from "@tiptap/react"
import { createClientId } from "@/lib/utils"
import { richDocToPlainText } from "@/features/rich-text/plain-text"
import type { QuestionItem, RichDoc } from "@/lib/api/types"
import {
  compactTemplateWithDoc,
  extractTemplatePlaceholders,
  nextBlankNumber,
  reconcileTemplateQuestions,
  removeRichDocPlaceholder,
  removeTemplatePlaceholder,
} from "../lib/completion-template"
import type { GroupConfig } from "./group-config-types"
import {
  applyDocToEditorSilent,
  canCompactTemplate,
  hasUnclosedPlaceholder,
  reconcileAndCompactDoc,
  shouldReconcileTemplateRemovals,
} from "./completion-sync-helpers"

export type DebouncedSyncResult =
  | {
      kind: "compacted"
      template: string
      templateDoc?: RichDoc | null
      questions: QuestionItem[]
    }
  | {
      kind: "reconciled"
      template: string
      questions: QuestionItem[]
    }

export function computeInitialHealQuestions(
  template: string,
  questions: QuestionItem[]
): QuestionItem[] | null {
  if (template.trim().length === 0 || hasUnclosedPlaceholder(template)) {
    return null
  }
  const { questions: healed, changed } = reconcileTemplateQuestions(
    template,
    questions,
    (num) => createClientId(`q-${num}`),
    { addOnly: true }
  )
  return changed ? healed : null
}

export function computeDebouncedSyncResult(
  currentConfig: GroupConfig,
  baseQuestions: QuestionItem[],
  editor: Editor | null
): DebouncedSyncResult | null {
  const currentTemplate =
    typeof currentConfig.template === "string" ? currentConfig.template : ""
  const currentDoc =
    (currentConfig.templateDoc as RichDoc | null | undefined) ?? undefined

  const { questions: reconciled, changed } = reconcileTemplateQuestions(
    currentTemplate,
    baseQuestions,
    (num) => createClientId(`q-${num}`)
  )
  if (!changed) return null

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
    if (editor && compacted.templateDoc && compacted.templateDoc !== currentDoc) {
      applyDocToEditorSilent(editor, compacted.templateDoc)
    }
    return {
      kind: "compacted",
      template: compacted.template,
      templateDoc: compacted.templateDoc,
      questions: compacted.questions,
    }
  }

  return {
    kind: "reconciled",
    template: currentTemplate,
    questions: reconciled,
  }
}

export function computeNextBlankNumber(
  questions: QuestionItem[],
  template: string,
  editor: Editor | null
): number {
  const fromQuestions = nextBlankNumber(questions)
  const blanks = new Set(extractTemplatePlaceholders(template))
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

export function insertSnippetIntoRichEditor(
  editor: Editor,
  snippet: string,
  currentQuestions: QuestionItem[],
  lastSyncedTemplate: string | null
) {
  const preInsertPlain = richDocToPlainText(editor.getJSON() as RichDoc)
  const reconcileRemovals = shouldReconcileTemplateRemovals(
    preInsertPlain,
    lastSyncedTemplate
  )
  editor.chain().focus().insertContent(snippet).run()
  const rawDoc = editor.getJSON() as RichDoc
  const plain = richDocToPlainText(rawDoc)
  const compacted = reconcileAndCompactDoc(
    plain,
    rawDoc,
    currentQuestions,
    reconcileRemovals
  )
  if (compacted.templateDoc && compacted.templateDoc !== rawDoc) {
    applyDocToEditorSilent(editor, compacted.templateDoc)
  }
  return {
    template: compacted.template,
    questions: compacted.questions,
    templateDoc: compacted.templateDoc ?? rawDoc,
  }
}

export function computeRemovedBlankPatch(
  q: QuestionItem,
  editor: Editor | null,
  fallbackTemplate: string,
  fallbackDoc: RichDoc | null,
  currentQuestions: QuestionItem[],
  lastSyncedTemplate: string | null
) {
  const editorDoc = editor ? (editor.getJSON() as RichDoc) : null
  const currentTemplate = editorDoc
    ? richDocToPlainText(editorDoc)
    : fallbackTemplate
  const currentDoc = editorDoc ?? fallbackDoc
  const cleanedTemplate = removeTemplatePlaceholder(
    currentTemplate,
    q.questionNumber
  )
  const cleanedDoc = removeRichDocPlaceholder(currentDoc, q.questionNumber)
  const remaining = currentQuestions.filter((item) => item.id !== q.id)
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
      extractTemplatePlaceholders(lastSyncedTemplate ?? currentTemplate).length >
        0 ||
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
    applyDocToEditorSilent(editor, nextTemplate.templateDoc)
  }
  const finalBlanks = extractTemplatePlaceholders(nextTemplate.template)
  const isSynced =
    !hasUnclosedPlaceholder(nextTemplate.template) &&
    ((finalBlanks.length === 0 && nextTemplate.questions.length === 0) ||
      canCompactTemplate(nextTemplate.template, nextTemplate.questions))

  return {
    template: nextTemplate.template,
    questions: nextTemplate.questions,
    templateDoc: currentDoc ? nextTemplate.templateDoc : undefined,
    syncedTemplate: isSynced ? nextTemplate.template : null,
  }
}
