export interface VocabMatchTarget {
  id: string
  word: string
}

export interface VocabTextSegment {
  text: string
  cardId?: string
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/**
 * Splits `text` around whole-word (case-insensitive) occurrences of `vocabCards`
 * without adding or removing a single character, preserving DOM character offsets.
 */
export function splitTextByVocabWords(
  text: string,
  vocabCards?: readonly VocabMatchTarget[]
): VocabTextSegment[] {
  if (!text || !vocabCards || vocabCards.length === 0) {
    return text ? [{ text }] : []
  }

  const normalized = vocabCards
    .map((c) => ({ id: c.id, word: c.word.trim() }))
    .filter((c) => c.id && c.word.length > 0)
    .sort((a, b) => b.word.length - a.word.length)

  if (normalized.length === 0) {
    return [{ text }]
  }

  const wordToId = new Map<string, string>()
  const patterns: string[] = []
  for (const item of normalized) {
    const key = item.word.toLowerCase()
    if (!wordToId.has(key)) {
      wordToId.set(key, item.id)
      patterns.push(escapeRegExp(item.word))
    }
  }

  const regex = new RegExp(
    `(?<![a-zA-Z0-9])(${patterns.join("|")})(?![a-zA-Z0-9])`,
    "gi"
  )

  const segments: VocabTextSegment[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null = regex.exec(text)

  while (match !== null) {
    const start = match.index
    const matchedText = match[0]
    if (start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, start) })
    }
    const cardId = wordToId.get(matchedText.toLowerCase())
    segments.push({ text: matchedText, cardId })
    lastIndex = start + matchedText.length
    match = regex.exec(text)
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex) })
  }

  return segments.length > 0 ? segments : [{ text }]
}

/**
 * Normalizes a word to a basic lexeme stem for matching simple English
 * inflections (s/es/ies, ed/ied, ing, trailing e) in Summary target checklist.
 */
export function normalizeLexeme(raw: string): string {
  const clean = raw
    .toLowerCase()
    .trim()
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "")
  if (clean.length <= 3) return clean
  if (clean.endsWith("ies") && clean.length > 4) return `${clean.slice(0, -3)}y`
  if (clean.endsWith("ied") && clean.length > 4) return `${clean.slice(0, -3)}y`
  if (clean.endsWith("ing") && clean.length > 5) return clean.slice(0, -3)
  if (clean.endsWith("es") && clean.length > 4) return clean.slice(0, -2)
  if (clean.endsWith("ed") && clean.length > 4) return clean.slice(0, -2)
  if (clean.endsWith("s") && !clean.endsWith("ss") && clean.length > 3) {
    return clean.slice(0, -1)
  }
  return clean
}

function stripTrailingE(stem: string): string {
  return stem.length > 3 && stem.endsWith("e") ? stem.slice(0, -1) : stem
}

/**
 * Checks whether a target word/phrase appears in `text`, accounting for
 * inflections (e.g. `technology` ↔ `technologies`, `mitigate` ↔ `mitigated`/`mitigating`).
 */
export function isTargetWordInText(targetWord: string, text: string): boolean {
  const trimmedTarget = targetWord.trim().toLowerCase()
  if (!trimmedTarget || !text.trim()) return false

  // Direct phrase/word substring boundary match first
  const escaped = escapeRegExp(trimmedTarget)
  if (new RegExp(`(?<![a-zA-Z0-9])${escaped}(?![a-zA-Z0-9])`, "i").test(text)) {
    return true
  }

  // Single-word inflection check
  if (!trimmedTarget.includes(" ")) {
    const targetStem = stripTrailingE(normalizeLexeme(trimmedTarget))
    const tokens = text.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? []
    for (const token of tokens) {
      const tokenStem = stripTrailingE(normalizeLexeme(token))
      if (tokenStem === targetStem) return true
    }
  }

  return false
}
