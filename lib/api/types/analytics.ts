import type { SkillType, StudentMilestoneEntry } from "./common"
import type { ClassAnalyticsIntelligence, ExamAnalyticsIntelligence, ExamItemAnalysisRow, StudentProgressIntelligence } from "./product-intelligence"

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

export interface ClassAnalytics extends ClassAnalyticsIntelligence {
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

export interface ExamAnalytics extends ExamAnalyticsIntelligence {
  examId: string
  examTitle: string
  attemptCount: number
  averageBand: number
  bandDistribution: Array<{ band: string; count: number }>
  sectionAccuracy: Array<{ label: string; skill: SkillType; accuracy: number }>
  hardestQuestions: ExamItemAnalysisRow[]
}

export interface StudentTrackingSummary {
  phone: string | null
  parentPhone: string | null
  classLevelLabel: string | null
  targetBand: number | null
  examDate: string | null
  daysToExam: number | null
  isExamWithinTwoMonths: boolean
  tuitionFee: string | null
  academicNotes: string | null
  milestoneTests: StudentMilestoneEntry[]
}

export interface StudentProgressAnalytics extends StudentProgressIntelligence {
  studentId: string
  student: {
    id: string
    fullName: string
    email: string
  }
  studentTracking?: StudentTrackingSummary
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
    submittedAt: string | null
    durationSeconds?: number
    isScoreHiddenFromStudent?: boolean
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
