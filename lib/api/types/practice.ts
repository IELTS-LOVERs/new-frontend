import type { SkillType } from "./common"
import type { ExamMetadata, IExamCurriculum } from "./exam"
import type { GroupTypeMasterySummary, SpeakingEvaluationItem, StudentProgressIntelligence } from "./product-intelligence"

export type PracticeProgressStatus = "not_started" | "in_progress" | "completed"

export type PracticeCatalogSkill = SkillType

export interface SkillPracticeCounts {
  listening: number
  reading: number
  writing: number
  speaking: number
}

export type PracticeCatalogSort =
  | "curriculum"
  | "group"
  | "date_desc"
  | "date_asc"
  | "title_asc"
  | "title_desc"
  | "newest"
  | "popular"

export interface PracticeCatalogProgress {
  status: PracticeProgressStatus
  attemptId?: string
  lastSubmittedAt?: string
  rawScore?: number
  totalPoints?: number
  percentage?: number
  correctCount?: number
  wrongCount?: number
  blankCount?: number
  showScore?: boolean
  bestPercentage?: number
  bestRawScore?: number
  attemptsCount?: number
  writingReviewStatus?: "pending" | "graded"
  latestWritingBand?: number
  bestWritingBand?: number
}

export interface PracticeCatalogItem extends ExamMetadata {
  examId: string
  title: string
  bannerUrl?: string
  durationMinutes: number
  /** Ngày tạo/đăng bài (ISO string) — dùng để sắp xếp theo ngày. */
  createdAt?: string
  questionCount: number
  totalPoints?: number
  kind: "practice"
  isPremium?: boolean
  hasPostSubmissionResources?: boolean
  curriculum?: IExamCurriculum
  skills: PracticeCatalogSkill[]
  parts?: number[]
  sections?: Array<{
    skill: PracticeCatalogSkill
    part: number
    title?: string
  }>
  questionTypes?: string[]
  totalAttempts?: number
  topicTags?: string[]
  previewQuestions?: string[]
  progress: PracticeCatalogProgress
}

export interface PracticeTopicItem {
  tag: string
  count: number
}

export interface PracticeTopicsResponse {
  items: PracticeTopicItem[]
}

export interface PracticeCatalogResponse {
  items: PracticeCatalogItem[]
  pagination?: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export type DailyPracticeStatus = "both" | "listening_only" | "reading_only" | "none"

export interface PracticeHeatmapDay {
  date: string
  status: DailyPracticeStatus
  listening: number
  reading: number
  /** Writing practice attempts on that day (teacher-graded). */
  writing?: number
  /** Speaking practice attempts on that day. */
  speaking?: number
  attemptsCount?: number
}

export interface PracticeHeatmapResponse {
  range: {
    from: string
    to: string
    timezone: string
  }
  days: PracticeHeatmapDay[]
  streak: {
    current: number
    longest: number
  }
}

export interface WeeklyReportDayCell {
  date: string
  status: DailyPracticeStatus
  listening: number
  reading: number
  /** Writing practice attempts on that day (teacher-graded). */
  writing?: number
  /** Speaking practice attempts on that day. */
  speaking?: number
  practiceCount: number
  mockCount: number
}

export interface WeeklyReportStudentItem {
  student: {
    id: string
    fullName: string
  }
  days: WeeklyReportDayCell[]
  assignmentsDue: number
  assignmentsCompleted: number
  completionRate: number | null
  practiceAttempts: number
  practiceAccuracy: number | null
  mockAverageBand: number | null
}

export interface IndividualWeeklyReport extends WeeklyReportStudentItem {
  class: WeeklyReportResponse["class"]
  week: WeeklyReportResponse["week"]
  teacherName?: string
  rollingSkills?: StudentProgressIntelligence["rollingMockBand"]
  weakestGroupType?: GroupTypeMasterySummary | null
  recentWritingFeedback?: string | null
  speakingEvaluation?: SpeakingEvaluationItem | null
  zaloPlainTextSummary?: string
}

export interface WeeklyReportResponse {
  class: {
    id: string
    name: string
    code: string
  }
  week: {
    from: string
    to: string
    timezone: string
  }
  students: WeeklyReportStudentItem[]
  totals: {
    students: number
    assignmentsDue: number
    assignmentsCompleted: number
    completionRate: number | null
  }
}
