import type { RichDoc } from "@/lib/api/types"

export interface WritingInstructionLayout {
  /** Fixed official IELTS timing + minimum word guidance displayed in the top header bar. */
  headerGuidance: string
  /** Pre-prompt lead-in shown ABOVE the prompt box (outside the box), e.g. "Write about the following topic:". */
  leadIn: string | null
  /** Remaining post-prompt instructions shown BELOW the prompt box. */
  afterPrompt: string | null
  /** Filtered RichDoc (if provided) with header/lead-in boilerplate paragraphs removed. */
  afterPromptDoc: RichDoc | null
}

const SPEND_TIME_RE =
  /^You should spend about \d+ minutes? on this task\.?(?:\s*Write at least \d+ words\.?)?$/i
const MIN_WORDS_RE = /^Write at least \d+ words\.?$/i
const LEAD_IN_RE = /^Write about the following topic:?$/i

function isBoilerplateLine(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed) return true
  return (
    SPEND_TIME_RE.test(trimmed) ||
    MIN_WORDS_RE.test(trimmed) ||
    LEAD_IN_RE.test(trimmed)
  )
}

function cleanLine(line: string): string {
  return line
    .trim()
    .replace(/^You should spend about \d+ minutes? on this task\.?\s*/i, "")
    .replace(/^Write at least \d+ words\.?\s*/i, "")
    .replace(/^Write about the following topic:?\s*/i, "")
    .replace(/\s*Write at least \d+ words\.?$/i, "")
    .trim()
}

function extractNodeText(node: unknown): string {
  if (!node || typeof node !== "object") return ""
  const rec = node as { text?: unknown; content?: unknown[] }
  if (typeof rec.text === "string") return rec.text
  if (Array.isArray(rec.content)) {
    return rec.content.map(extractNodeText).join("")
  }
  return ""
}

function filterBoilerplateDoc(doc: RichDoc): RichDoc | null {
  if (!doc || !Array.isArray(doc.content)) return null
  const remaining = doc.content.filter((node) => {
    const text = extractNodeText(node).trim()
    return text.length > 0 && !isBoilerplateLine(text)
  })
  if (remaining.length === 0) return null
  return { ...doc, content: remaining }
}

/**
 * Splits a Writing task's instructions into official IELTS layout slots:
 * 1. Top header bar: "You should spend about 20/40 minutes on this task. Write at least 150/250 words."
 * 2. Above prompt box (Task 2 only, outside the prompt box): "Write about the following topic:"
 * 3. Prompt box (authored question)
 * 4. Below prompt box: remaining task instructions (e.g. "Summarise the information..." or "Give reasons for your answer...")
 */
export function partitionWritingInstructions(
  task: "task1" | "task2",
  rawText?: string | null,
  rawDoc?: RichDoc | null
): WritingInstructionLayout {
  const headerGuidance =
    task === "task1"
      ? "You should spend about 20 minutes on this task. Write at least 150 words."
      : "You should spend about 40 minutes on this task. Write at least 250 words."

  const leadIn = task === "task2" ? "Write about the following topic:" : null

  const afterPromptDoc = rawDoc ? filterBoilerplateDoc(rawDoc) : null

  const cleanedLines = (rawText ?? "")
    .split(/\r?\n/)
    .map((line) => (isBoilerplateLine(line) ? "" : cleanLine(line)))
    .filter((line) => line.length > 0)

  const afterPrompt = cleanedLines.length > 0 ? cleanedLines.join("\n\n") : null

  return {
    headerGuidance,
    leadIn,
    afterPrompt,
    afterPromptDoc,
  }
}
