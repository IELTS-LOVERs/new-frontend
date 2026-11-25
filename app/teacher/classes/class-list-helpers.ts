import type { ClassSummary } from "@/lib/api/types"

export interface ClassListStats {
  totalClasses: number
  totalStudents: number
  totalAssignments: number
  avgStudentsPerClass: number
}

export function computeClassListStats(classes: readonly ClassSummary[]): ClassListStats {
  const totalClasses = classes.length
  const totalStudents = classes.reduce((sum, c) => sum + c.studentsCount, 0)
  const totalAssignments = classes.reduce((sum, c) => sum + (c.assignmentsCount ?? 0), 0)
  const avgStudentsPerClass =
    totalClasses > 0 ? Math.round(totalStudents / totalClasses) : 0

  return {
    totalClasses,
    totalStudents,
    totalAssignments,
    avgStudentsPerClass,
  }
}

export function filterClasses(
  classes: readonly ClassSummary[],
  query: string
): ClassSummary[] {
  const q = query.toLowerCase().trim()
  if (!q) return [...classes]
  return classes.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      Boolean(c.description && c.description.toLowerCase().includes(q))
  )
}
