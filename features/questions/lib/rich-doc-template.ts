import type { QuestionItem, RichDoc } from "@/lib/api/types"
import {
  buildTemplateRemap,
  compactTemplateQuestions,
  extractTemplatePlaceholders,
  removeTemplatePlaceholder,
  rewriteTemplatePlaceholders,
} from "./completion-template"

function walkRichDocText<T>(node: T, transform: (text: string) => string): T {
  if (!node || typeof node !== "object") return node
  if (Array.isArray(node)) {
    let changed = false
    const next = node.map((child) => {
      const updated = walkRichDocText(child, transform)
      if (updated !== child) changed = true
      return updated
    })
    return (changed ? next : node) as T
  }
  const obj = node as Record<string, unknown>
  let changed = false
  let nextText = obj.text
  if (typeof obj.text === "string") {
    const updated = transform(obj.text)
    if (updated !== obj.text) {
      nextText = updated
      changed = true
    }
  }
  let nextContent = obj.content
  if (Array.isArray(obj.content)) {
    const updated = walkRichDocText(obj.content, transform)
    if (updated !== obj.content) {
      nextContent = updated
      changed = true
    }
  }
  if (!changed) return node
  return {
    ...obj,
    ...(typeof nextText === "string" ? { text: nextText } : {}),
    ...(nextContent !== undefined ? { content: nextContent } : {}),
  } as T
}

/** Flatten all visible text inside a RichDoc (to discover `[n]` tokens). */
export function extractRichDocText(node: unknown): string {
  if (!node || typeof node !== "object") return ""
  if (Array.isArray(node)) return node.map(extractRichDocText).join(" ")
  const obj = node as Record<string, unknown>
  if (obj.type === "text" && typeof obj.text === "string") return obj.text
  if (Array.isArray(obj.content)) return obj.content.map(extractRichDocText).join(" ")
  return ""
}

/** Remove every `[num]` blank from text leaves of a RichDoc without dropping marks. */
export function removeRichDocPlaceholder(
  doc: RichDoc | null | undefined,
  num: number
): RichDoc | null | undefined {
  if (!doc) return doc
  return walkRichDocText(doc, (text) => removeTemplatePlaceholder(text, num))
}

/** Rewrite `[n]` blanks inside a RichDoc using an old → new number map. */
export function rewriteRichDocPlaceholders(
  doc: RichDoc | null | undefined,
  remap: ReadonlyMap<number, number>
): RichDoc | null | undefined {
  if (!doc || remap.size === 0) return doc
  return walkRichDocText(doc, (text) => rewriteTemplatePlaceholders(text, remap))
}

/** Compact question numbers AND rewrite blanks in both `template` and `templateDoc`. */
export function compactTemplateWithDoc<T extends QuestionItem>(
  template: string,
  templateDoc: RichDoc | null | undefined,
  questions: T[]
): { questions: T[]; template: string; templateDoc: RichDoc | null | undefined } {
  const blanks = extractTemplatePlaceholders(template)
  if (questions.length === 0 || blanks.length === 0) {
    return { questions, template, templateDoc }
  }

  const start = blanks[0]
  const sorted = [...questions].sort(
    (a, b) => a.questionNumber - b.questionNumber
  )
  const remap = new Map<number, number>()
  const next = sorted.map((question, index) => {
    const questionNumber = start + index
    remap.set(question.questionNumber, questionNumber)
    return question.questionNumber === questionNumber
      ? question
      : { ...question, questionNumber }
  })

  return {
    questions: next,
    template: rewriteTemplatePlaceholders(template, remap),
    templateDoc: rewriteRichDocPlaceholders(templateDoc, remap),
  }
}

/** Align `[n]` blanks inside a RichDoc alongside or independently of plain `template`. */
export function alignRichDocPlaceholders(
  doc: RichDoc | null | undefined,
  oldNumbers: ReadonlyArray<number | null | undefined>,
  newNumbers: readonly number[],
  fallbackTemplate?: string
): RichDoc | null | undefined {
  if (!doc) return doc
  const sourceText = fallbackTemplate || extractRichDocText(doc)
  const remap = buildTemplateRemap(sourceText, oldNumbers, newNumbers)
  if (remap.size === 0) return doc
  return rewriteRichDocPlaceholders(doc, remap)
}

export { compactTemplateQuestions }
