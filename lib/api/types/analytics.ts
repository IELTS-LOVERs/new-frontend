import type { SkillType } from "./common"

export interface ClassStudentAnalyticsRow {
  student: {
    id: string
    fullName: string
    email: string
  }
  attempts: number
  listening: number | null
  reading: number | null
  writing: number | null
  overall: number | null
}

export interface ClassAnalytics {
  classId: string
  className: string
  studentsCount: number
  average: {
    listening?: number | null
    reading?: number | null
    writing?: number | null
    overall?: number | null
  }
  needSupport: Array<{ studentId: string; fullName: string; overall?: number | null }>
  students: ClassStudentAnalyticsRow[]
}

export interface ExamAnalytics {
  examId: string
  examTitle: string
  attemptCount: number
  averageBand: number
  bandDistribution: Array<{ band: string; count: number }>
  sectionAccuracy: Array<{ label: string; skill: SkillType; accuracy: number }>
  hardestQuestions: Array<{
    questionId: string
    prompt: string
    skill: SkillType
    part: number
    accuracy: number
    acceptedAnswer?: string
  }>
}

export interface StudentProgressAnalytics {
  studentId: string
  student: {
    id: string
    fullName: string
    email: string
  }
  targetBand: number | null
  latest: {
    listening?: number | null
    reading?: number | null
    writing?: number | null
    overall?: number | null
  }
  deltaFromTarget: number | null
  points: Array<{
    attemptId: string
    examId: string
    examTitle: string
    submittedAt: string
    listening?: number | null
    reading?: number | null
    writing?: number | null
    overall?: number | null
    examKind?: "practice" | "mock"
    scoringMode?: "band" | "raw"
    skills?: string[]
    partLabels?: string[]
    correctCount?: number
    wrongCount?: number
    blankCount?: number
    questionCount?: number
    rawScore?: number
    totalPoints?: number
    percentage?: number
  }>
}
