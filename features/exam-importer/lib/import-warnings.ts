import type { ExamImportWarning, ExamImportWarningCode, SkillType } from "@/lib/api/types"

export interface ParsedWarningTarget {
  sectionIndex?: number
  groupIndex?: number
  questionIndex?: number
}

export function parseWarningPath(path: string): ParsedWarningTarget {
  if (!path) return {}
  const match = path.match(
    /^sections\.(\d+)(?:\.questionGroups\.(\d+)(?:\.questions\.(\d+))?)?$/
  )
  if (!match) return {}

  const sectionIndex = Number.parseInt(match[1], 10)
  const groupIndex = match[2] !== undefined ? Number.parseInt(match[2], 10) : undefined
  const questionIndex = match[3] !== undefined ? Number.parseInt(match[3], 10) : undefined

  return {
    sectionIndex,
    ...(groupIndex !== undefined ? { groupIndex } : {}),
    ...(questionIndex !== undefined ? { questionIndex } : {}),
  }
}

export function countSectionWarnings(
  warnings: readonly ExamImportWarning[],
  sectionIndex: number
): number {
  return warnings.filter((w) => parseWarningPath(w.path).sectionIndex === sectionIndex).length
}

export function countGroupWarnings(
  warnings: readonly ExamImportWarning[],
  sectionIndex: number,
  groupIndex: number
): number {
  return warnings.filter((w) => {
    const target = parseWarningPath(w.path)
    return target.sectionIndex === sectionIndex && target.groupIndex === groupIndex
  }).length
}

export function getGroupWarnings(
  warnings: readonly ExamImportWarning[],
  sectionIndex: number,
  groupIndex: number
): ExamImportWarning[] {
  return warnings.filter((w) => {
    const target = parseWarningPath(w.path)
    return target.sectionIndex === sectionIndex && target.groupIndex === groupIndex
  })
}

export function getWarningCodeMeta(code: ExamImportWarningCode): {
  label: string
  variant: "warning" | "destructive" | "info" | "neutral"
} {
  switch (code) {
    case "missing_answer":
      return { label: "Thiếu đáp án", variant: "warning" }
    case "needs_image":
      return { label: "Cần gắn ảnh", variant: "warning" }
    case "needs_audio":
      return { label: "Cần gắn audio", variant: "info" }
    case "low_confidence_type":
      return { label: "Kiểm tra dạng câu", variant: "warning" }
    case "count_mismatch":
      return { label: "Lệch số lượng câu", variant: "destructive" }
    case "points_over_40":
      return { label: "Vượt quá 40 điểm", variant: "destructive" }
    case "unsupported_block":
    default:
      return { label: "Nội dung cần rà soát", variant: "neutral" }
  }
}

export const IMPORT_SKILL_BADGE_VARIANT: Record<
  SkillType,
  "categoryBlue" | "categoryTeal" | "categoryOrange" | "categoryYellow"
> = {
  reading: "categoryBlue",
  listening: "categoryTeal",
  writing: "categoryOrange",
  speaking: "categoryYellow",
}
