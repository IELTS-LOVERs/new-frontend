export const WRITING_TASK1_PARAGRAPH_LABELS = [
  "Introduction",
  "Overview",
  "Body 1",
  "Body 2",
] as const

export const WRITING_TASK2_PARAGRAPH_LABELS = [
  "Introduction",
  "Body 1",
  "Body 2",
  "Conclusion",
] as const

export const WRITING_PARAGRAPH_LABELS = WRITING_TASK1_PARAGRAPH_LABELS

export const WRITING_OPTIONAL_BODY3_LABEL = "Body 3"

export function getWritingParagraphLabels(
  task: "task1" | "task2",
  includeBody3: boolean
): readonly string[] {
  if (task === "task2") {
    return includeBody3
      ? ([
          "Introduction",
          "Body 1",
          "Body 2",
          WRITING_OPTIONAL_BODY3_LABEL,
          "Conclusion",
        ] as const)
      : WRITING_TASK2_PARAGRAPH_LABELS
  }
  return includeBody3
    ? ([...WRITING_TASK1_PARAGRAPH_LABELS, WRITING_OPTIONAL_BODY3_LABEL] as const)
    : WRITING_TASK1_PARAGRAPH_LABELS
}

export function splitWritingParagraphs(
  text: string
): [string, string, string, string] {
  const trimmed = text.replace(/^(?:\r?\n)+|(?:\r?\n)+$/g, "")
  if (!trimmed) return ["", "", "", ""]
  const parts = trimmed.split(/(?:\r?\n){2,}/)
  return [
    parts[0] ?? "",
    parts[1] ?? "",
    parts[2] ?? "",
    parts.slice(3).join("\n\n"),
  ]
}

export function splitWritingParagraphsWithBody3(
  text: string
): [string, string, string, string, string] {
  const trimmed = text.replace(/^(?:\r?\n)+|(?:\r?\n)+$/g, "")
  if (!trimmed) return ["", "", "", "", ""]
  const parts = trimmed.split(/(?:\r?\n){2,}/)
  return [
    parts[0] ?? "",
    parts[1] ?? "",
    parts[2] ?? "",
    parts[3] ?? "",
    parts.slice(4).join("\n\n"),
  ]
}

export function serializeWritingParagraphs(
  slots: readonly string[]
): string {
  return slots
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .join("\n\n")
}
