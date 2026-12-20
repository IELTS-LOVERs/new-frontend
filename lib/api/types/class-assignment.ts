import type { SkillType, StudentMilestoneEntry } from "./common"
import type { ExamKind, ExamScoringMode } from "./exam"
import type { ExamItemAnalysisRow } from "./product-intelligence"
import type { AttemptScores, SubmissionStatus } from "./attempt"

export interface ClassScheduleSession {
  dayOfWeek: number
  startTime?: string
  endTime?: string
}

export interface ClassMetadata {
  targetBand?: number | null
  level?: string | null
  schedule?: {
    daysOfWeek?: number[]
    startTime?: string
    endTime?: string
    sessions?: ClassScheduleSession[]
    timezone?: string
    nextSessionAt?: string
  } | null
  startDate?: string | null
  endDate?: string | null
  status?: "active" | "archived"
  lastActivityAt?: string | null
}

export interface ClassSummary extends ClassMetadata {
  id: string
  name: string
  code: string
  description?: string | null
  studentsCount: number
  assignmentsCount?: number
  teacherId?: string
  // REQ-003: backend bổ sung cho role student (GET /classes).
  teacher?: { id: string; fullName: string } | null
  assignmentsTotal?: number
  assignmentsSubmitted?: number
}

export interface ClassDetail extends ClassSummary {
  teacher?: { id: string; fullName: string }
  students: Array<{
    id: string
    email?: string
    fullName: string
    targetBand?: number | null
    phone?: string | null
    parentPhone?: string | null
    classLevelLabel?: string | null
    tuitionFee?: string | null
    academicNotes?: string | null
    examDate?: string | null
    daysToExam?: number | null
    isExamWithinTwoMonths?: boolean
    milestoneTests?: StudentMilestoneEntry[]
  }>
}

export interface ClassRosterStudent {
  id: string
  fullName: string
  email: string
  targetBand?: number | null
  examDate?: string | null
  daysToExam?: number | null
  isExamWithinTwoMonths?: boolean
  attemptsCount: number
  listening?: number | null
  reading?: number | null
  writing?: number | null
  overall?: number | null
}

export type AssignmentStatus = "active" | "archived"

export interface MyAssignment {
  id: string
  examId: string
  examTitle: string
  durationMinutes: number
  deadline: string | null
  submissionStatus: SubmissionStatus
  teacherName: string
  classId?: string | null
  className: string | null
  attemptId: string | null
  scores: AttemptScores | null
  examKind?: ExamKind
  showScore?: boolean
  skills?: SkillType[]
  questionCount?: number
  maxAttempts?: number
  attemptsUsed?: number
}

export interface AssignmentSummary {
  id: string
  examId: string
  examTitle: string
  skills: SkillType[]
  targetLabel: string
  classId?: string | null
  className?: string | null
  assignedAt: string
  deadline: string | null
  maxAttempts: number
  status: AssignmentStatus
  stats: { assigned: number; submitted: number; inProgress: number }
}

export interface AssignmentDetail {
  id: string
  exam: {
    id: string
    title: string
    durationMinutes: number
    status: string
  } | null
  class: { id: string; name: string; code: string } | null
  teacher: { id: string; fullName: string } | null
  deadline: string | null
  status: AssignmentStatus
  assignedAt: string
}

export interface AssignmentStudentProgress {
  studentId: string
  studentName: string
  studentEmail: string
  status: SubmissionStatus
  listening?: number | null
  reading?: number | null
  writing?: number | null
  overall?: number | null
  submittedAt?: string | null
  attemptId?: string | null
  attemptCount?: number
  needsCheck: boolean
  isLateSubmission?: boolean
  durationSeconds?: number | null
  rawScore?: number
  totalPoints?: number
  percentage?: number
  writingGraded?: boolean
}

export interface AssignmentProgressOverview {
  totalStudents?: number
  submittedCount?: number
  submittedOnTimeCount?: number
  submittedLateCount?: number
  inProgressCount?: number
  notStartedCount?: number
  expiredNotSubmittedCount?: number
  pendingWritingCount?: number
  averageBand?: number | null
  meanAccuracyPct?: number | null
  examKind?: ExamKind
  scoringMode?: ExamScoringMode
}

export interface AssignmentProgress {
  id: string
  examId: string
  examTitle: string
  examSkills: SkillType[]
  className: string | null
  deadline: string | null
  maxAttempts: number
  status: AssignmentStatus
  averageBand: number | null
  overview?: AssignmentProgressOverview
  bandDistribution?: Array<{ band?: string | number; bucket?: string; count: number }>
  practiceDistribution?: Array<{ bucket: string; count: number }>
  topMissedQuestions?: ExamItemAnalysisRow[]
  students: AssignmentStudentProgress[]
}
