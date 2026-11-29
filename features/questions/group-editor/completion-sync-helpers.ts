import type { Editor } from "@tiptap/react"
import { htmlToTemplateDsl } from "@/features/rich-text/word-paste"
import { createClientId } from "@/lib/utils"
import type { QuestionItem, RichDoc } from "@/lib/api/types"
import {
  appendToken,
  compactTemplateQuestions,
  compactTemplateWithDoc,
  extractTemplatePlaceholders,
  insertTokenAtCursor,
  reconcileTemplateQuestions,
} from "../lib/completion-template"

/** True only while `[` or `{{` is left unclosed mid-typing (unlike blankless text). */
export function hasUnclosedPlaceholder(template: string): boolean {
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
 * `compactTemplateQuestions` / `compactTemplateWithDoc`.
 */
export function canCompactTemplate(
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

export function shouldReconcileTemplateRemovals(
  baseTemplate: string,
  lastSynced: string | null
): boolean {
  if (hasUnclosedPlaceholder(baseTemplate)) return false
  if (extractTemplatePlaceholders(baseTemplate).length === 0) return true
  return (
    baseTemplate !== lastSynced &&
    extractTemplatePlaceholders(lastSynced ?? "").length > 0
  )
}

export function applyDocToEditorSilent(editor: Editor, doc: RichDoc) {
  const { from, to } = editor.state.selection
  editor.commands.setContent(doc, { emitUpdate: false })
  editor.commands.setTextSelection({ from, to })
}

export function reconcileAndCompactPlain(
  value: string,
  currentQuestions: QuestionItem[],
  reconcileRemovals: boolean
) {
  const { questions: withBlanks } = reconcileTemplateQuestions(
    value,
    currentQuestions,
    (num) => createClientId(`q-${num}`),
    { addOnly: !reconcileRemovals }
  )
  return canCompactTemplate(value, withBlanks)
    ? compactTemplateQuestions(value, withBlanks)
    : { template: value, questions: withBlanks }
}

export function reconcileAndCompactDoc(
  plain: string,
  rawDoc: RichDoc,
  currentQuestions: QuestionItem[],
  reconcileRemovals: boolean
) {
  const { questions: withBlanks } = reconcileTemplateQuestions(
    plain,
    currentQuestions,
    (num) => createClientId(`q-${num}`),
    { addOnly: !reconcileRemovals }
  )
  return canCompactTemplate(plain, withBlanks)
    ? compactTemplateWithDoc(plain, rawDoc, withBlanks)
    : { template: plain, templateDoc: rawDoc, questions: withBlanks }
}

export function insertSnippetIntoTextarea(
  el: HTMLTextAreaElement | null,
  snippet: string,
  block: boolean,
  currentTemplate: string,
  currentQuestions: QuestionItem[],
  lastSyncedTemplate: string | null
): {
  template: string
  questions: QuestionItem[]
  caretOffset: number | null
} {
  const isFocused =
    !!el && typeof document !== "undefined" && document.activeElement === el
  const reconcileRemovals = shouldReconcileTemplateRemovals(
    currentTemplate,
    lastSyncedTemplate
  )

  if (isFocused && el) {
    const { value, caret } = insertTokenAtCursor(
      currentTemplate,
      snippet,
      el.selectionStart ?? currentTemplate.length,
      el.selectionEnd ?? el.selectionStart ?? currentTemplate.length
    )
    const compacted = reconcileAndCompactPlain(
      value,
      currentQuestions,
      reconcileRemovals
    )
    const offset = compacted.template.length - value.length
    return {
      template: compacted.template,
      questions: compacted.questions,
      caretOffset: caret + offset,
    }
  }

  const nextValue = block
    ? currentTemplate.trim().length === 0
      ? snippet
      : currentTemplate.replace(/\s+$/, "") + "\n\n" + snippet
    : appendToken(currentTemplate, snippet).value
  const compacted = reconcileAndCompactPlain(
    nextValue,
    currentQuestions,
    reconcileRemovals
  )
  return {
    template: compacted.template,
    questions: compacted.questions,
    caretOffset: null,
  }
}

export function resolveWordPasteAction(
  clipboard: DataTransfer | null | undefined
): { kind: "image" } | { kind: "dsl"; dsl: string } | null {
  if (!clipboard) return null
  const hasImage = Array.from(clipboard.items ?? []).some((item) =>
    item.type.startsWith("image/")
  )
  if (hasImage) return { kind: "image" }
  const html = clipboard.getData("text/html")
  if (!html) return null
  const dsl = htmlToTemplateDsl(html)
  if (!dsl) return null
  return { kind: "dsl", dsl }
}
