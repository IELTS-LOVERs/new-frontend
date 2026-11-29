import type { ClassSummary, ExamListItem } from "@/lib/api/types"

export function pickDefaultClassId(classes: ClassSummary[]): string {
  if (classes.length === 0) return ""
  const populated = classes
    .filter((c) => (c.studentsCount ?? 0) > 0 && (c.assignmentsCount ?? 0) > 0)
    .sort(
      (a, b) =>
        (b.assignmentsCount ?? 0) - (a.assignmentsCount ?? 0) ||
        (b.studentsCount ?? 0) - (a.studentsCount ?? 0)
    )
  if (populated.length > 0) return populated[0].id

  const withStudents = classes
    .filter((c) => (c.studentsCount ?? 0) > 0)
    .sort((a, b) => (b.studentsCount ?? 0) - (a.studentsCount ?? 0))
  if (withStudents.length > 0) return withStudents[0].id

  const withAssignments = classes
    .filter((c) => (c.assignmentsCount ?? 0) > 0)
    .sort((a, b) => (b.assignmentsCount ?? 0) - (a.assignmentsCount ?? 0))
  if (withAssignments.length > 0) return withAssignments[0].id

  return classes[0].id
}

export function pickDefaultExamId(exams: ExamListItem[]): string {
  if (exams.length === 0) return ""
  const hasRealAttempts = (e: ExamListItem) =>
    (e.attemptsCount ?? 0) > 0 || e.hasAttempts === true
  const sortByAttemptsDesc = (a: ExamListItem, b: ExamListItem) =>
    (b.attemptsCount ?? 0) - (a.attemptsCount ?? 0) ||
    (b.scoringMode === "band" ? 1 : 0) - (a.scoringMode === "band" ? 1 : 0)

  const publishedBandWithAttempts = exams
    .filter(
      (e) =>
        e.status === "published" &&
        e.scoringMode !== "raw" &&
        hasRealAttempts(e)
    )
    .sort(sortByAttemptsDesc)
  if (publishedBandWithAttempts.length > 0) return publishedBandWithAttempts[0].id

  const publishedWithAttempts = exams
    .filter((e) => e.status === "published" && hasRealAttempts(e))
    .sort(sortByAttemptsDesc)
  if (publishedWithAttempts.length > 0) return publishedWithAttempts[0].id

  const publishedFallback =
    exams.find((e) => e.status === "published" && e.scoringMode !== "raw")?.id ??
    exams.find((e) => e.status === "published")?.id
  if (publishedFallback) return publishedFallback

  const anyWithAttempts = exams
    .filter((e) => hasRealAttempts(e))
    .sort(sortByAttemptsDesc)
  if (anyWithAttempts.length > 0) return anyWithAttempts[0].id

  return exams[0].id
}
