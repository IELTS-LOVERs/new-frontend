import { toRoman } from "./group-config-types"
import type { LabelItem, PoolItem } from "./pool-config-editor"

export const DEFAULT_PARAGRAPH_LABELS: readonly string[] = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
]

function letterAt(index: number): string {
  return String.fromCharCode(65 + index)
}

export function appendLetteredPoolItem<T extends { id: string; text: string }>(
  items: readonly T[]
): Array<{ id: string; text: string }> {
  return [...items, { id: letterAt(items.length), text: "" }]
}

export function removeLetteredPoolItem<T extends { id: string; text: string }>(
  items: readonly T[],
  index: number
): Array<{ id: string; text: string }> {
  return items
    .filter((_, i) => i !== index)
    .map((item, i) => ({ ...item, id: letterAt(i) }))
}

export function removeLetteredPoolItemById<T extends { id: string; text: string }>(
  items: readonly T[],
  id: string,
  minCount = 0
): { items: Array<{ id: string; text: string }>; removed: boolean } {
  if (items.length <= minCount) {
    return { items: [...items], removed: false }
  }
  const filtered = items
    .filter((item) => item.id !== id)
    .map((item, idx) => ({ ...item, id: letterAt(idx) }))
  return { items: filtered, removed: true }
}

export function updatePoolItemText<T extends { id: string; text: string }>(
  items: readonly T[],
  index: number,
  text: string
): Array<T> {
  const next = [...items]
  next[index] = { ...next[index], text }
  return next
}

export function appendRomanPoolItem(items: readonly PoolItem[]): PoolItem[] {
  return [...items, { id: toRoman(items.length + 1), text: "" }]
}

export function removeRomanPoolItem(
  items: readonly PoolItem[],
  index: number
): PoolItem[] {
  return items
    .filter((_, i) => i !== index)
    .map((item, i) => ({ ...item, id: toRoman(i + 1) }))
}

export function appendLabelItem(items: readonly LabelItem[]): LabelItem[] {
  return [...items, { id: letterAt(items.length), label: "" }]
}

export function removeLabelItem(
  items: readonly LabelItem[],
  index: number
): LabelItem[] {
  return items
    .filter((_, i) => i !== index)
    .map((item, i) => ({ ...item, id: letterAt(i) }))
}

export function updateLabelText(
  items: readonly LabelItem[],
  index: number,
  label: string
): LabelItem[] {
  const next = [...items]
  next[index] = { ...next[index], label }
  return next
}

export function appendParagraphLabel(labels: readonly string[]): string[] {
  return [...labels, letterAt(labels.length)]
}

export function removeParagraphLabel(
  labels: readonly string[],
  index: number
): string[] {
  return labels.filter((_, i) => i !== index)
}
