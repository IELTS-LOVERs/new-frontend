import { apiClient } from "./client"
import type {
  ExamAnalytics,
  ClassAnalytics,
  ClassStudentAnalyticsRow,
  ClassAnalyticsIntelligence,
  ExamAnalyticsIntelligence,
  ExamItemAnalysisRow,
  SkillType,
  StudentProgressAnalytics,
} from "./types"

export async function getStudentProgressApi(
  studentId?: string,
  limit = 100
): Promise<StudentProgressAnalytics> {
  const params = new URLSearchParams()
  if (studentId) params.set("studentId", studentId)
  params.set("limit", String(limit))
  const qs = params.toString()
  const { data } = await apiClient<StudentProgressAnalytics>(
    `/api/analytics/student/progress${qs ? `?${qs}` : ""}`
  )
  return data
}

// ─── Adapter: hình dạng backend → type UI ───────────────────────────────────
// Backend trả { class, totalStudents, classAverages, students[] }, UI cần
// { classId, className, studentsCount, average, needSupport, students }.
interface RawClassAnalytics extends ClassAnalyticsIntelligence {
  class?: { id?: string; name?: string; code?: string; targetBand?: number | null }
  totalStudents?: number
  classAverages?: {
    listening?: number | null
    reading?: number | null
    writing?: number | null
    overall?: number | null
  }
  students?: Array<{
    student?: { id?: string; fullName?: string; email?: string }
    attempts?: number
    listening?: number | null
    reading?: number | null
    writing?: number | null
    overall?: number | null
  }>
}

export type ClassAnalyticsRange = "30d" | "90d" | "all"

export async function getClassAnalyticsApi(classId: string, range?: ClassAnalyticsRange): Promise<ClassAnalytics> {
  const query = range ? `?range=${range}` : ""
  const { data } = await apiClient<RawClassAnalytics>(`/api/analytics/classes/${classId}${query}`)

  const averages = data?.classAverages ?? {}
  const students = data?.students ?? []
  const classOverall = averages.overall ?? null

  const mappedStudents: ClassStudentAnalyticsRow[] = students.map((s) => ({
    student: {
      id: s.student?.id ?? "",
      fullName: s.student?.fullName ?? "",
      email: s.student?.email ?? "",
    },
    attempts: s.attempts ?? 0,
    listening: s.listening ?? null,
    reading: s.reading ?? null,
    writing: s.writing ?? null,
    overall: s.overall ?? null,
  }))

  const targetBand = data?.targetBand ?? data?.class?.targetBand
  const threshold = targetBand ?? classOverall
  const needSupport = data?.studentQuadrants
    ? data.studentQuadrants
        .filter((s) => s.quadrant === "high_risk" || s.quadrant === "needs_methodology")
        .map((s) => ({ studentId: s.studentId, fullName: s.fullName, overall: s.rollingBand }))
    : mappedStudents.flatMap(({ student, overall }) =>
        overall !== null && (threshold === null || overall < threshold)
          ? [{ studentId: student.id, fullName: student.fullName, overall }]
          : []
      ).sort((a, b) => a.overall - b.overall)

  return {
    classId: data?.class?.id ?? classId,
    className: data?.class?.name ?? "",
    studentsCount: data?.totalStudents ?? students.length,
    average: {
      listening: averages.listening ?? null,
      reading: averages.reading ?? null,
      writing: averages.writing ?? null,
      overall: classOverall,
    },
    needSupport,
    students: mappedStudents,
    targetBand,
    assignmentSeries: data?.assignmentSeries,
    weeklySeries: data?.weeklySeries,
    bandHistogram: data?.bandHistogram,
    groupTypeBottlenecks: data?.groupTypeBottlenecks,
    writingCriteriaAverage: data?.writingCriteriaAverage,
    speakingAverage: data?.speakingAverage,
    studentQuadrants: data?.studentQuadrants,
  }
}

// Backend trả { exam, totalAttempts, averageOverallBand, sections, bandDistribution,
// hardestQuestions } với accuracy là TỈ LỆ 0..1; UI cần percent + đổi tên field.
interface RawExamAnalytics extends Omit<ExamAnalyticsIntelligence, "allQuestionsAnalysis"> {
  exam?: { id?: string; title?: string; kind?: ExamAnalyticsIntelligence["examKind"] }
  totalAttempts?: number
  totalSubmittedAttempts?: number
  averageOverallBand?: number | null
  sections?: Array<{ title?: string; skill?: SkillType; accuracy?: number }>
  bandDistribution?: Array<{ band?: number; count?: number }>
  hardestQuestions?: Array<Partial<ExamItemAnalysisRow>>
  allQuestionsAnalysis?: Array<Partial<ExamItemAnalysisRow>>
}

const toPercent = (value?: number): number => Math.round((value ?? 0) * 100)

function toItemAnalysisRow(question: Partial<ExamItemAnalysisRow>): ExamItemAnalysisRow {
  const accuracyPct = question.accuracyPct ?? toPercent(question.accuracy)
  return {
    ...question,
    questionId: question.questionId ?? "",
    prompt: question.prompt ?? "",
    skill: question.skill ?? "listening",
    part: question.part ?? 1,
    accuracy: accuracyPct,
    accuracyPct,
  }
}

export async function getExamAnalyticsApi(examId: string, classId?: string): Promise<ExamAnalytics> {
  const query = classId ? `?${new URLSearchParams({ classId })}` : ""
  const { data } = await apiClient<RawExamAnalytics>(`/api/analytics/exams/${examId}${query}`)

  return {
    examId: data?.exam?.id ?? examId,
    examTitle: data?.exam?.title ?? "",
    attemptCount: data?.totalSubmittedAttempts ?? data?.totalAttempts ?? 0,
    averageBand: data?.averageOverallBand ?? 0,
    bandDistribution: (data?.bandDistribution ?? []).map((bucket) => ({
      band: String(bucket.band ?? ""),
      count: bucket.count ?? 0,
    })),
    sectionAccuracy: (data?.sections ?? []).map((section) => ({
      label: section.title ?? "",
      skill: (section.skill ?? "listening") as SkillType,
      accuracy: toPercent(section.accuracy),
    })),
    hardestQuestions: (data?.hardestQuestions ?? []).map(toItemAnalysisRow),
    allQuestionsAnalysis: data?.allQuestionsAnalysis?.map(toItemAnalysisRow),
    examKind: data?.examKind ?? data?.exam?.kind,
    avgDurationSeconds: data?.avgDurationSeconds,
    avgBlankRatePct: data?.avgBlankRatePct,
    practiceDistribution: data?.practiceDistribution,
    groupTypeBreakdown: data?.groupTypeBreakdown,
  }
}
