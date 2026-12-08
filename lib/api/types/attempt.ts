import type { AiWritingFeedbackSummary } from "./ai-feedback"
import type { MediaItem, RichDoc, SkillType } from "./common"
import type { CandidateExam, ExamKind, ExamScoringMode, IExamPostSubmissionResources } from "./exam"
import type { LessonStepKey } from "./lesson"
import type { WritingRevision } from "./writing-revision"

import type {
  ActiveGradingClaimSummary,
  GradingClaim,
  ResultDiagnostics,
  StudentDashboardIntelligence,
  Task1CriteriaComments,
  Task2CriteriaComments,
  TeacherDashboardIntelligence,
  WritingSlaTier,
  WritingStudentContext,
  WritingTask1Criteria,
  WritingTask2Criteria,
} from "./product-intelligence"

export type SubmissionStatus = "not_started" | "in_progress" | "submitted" | "expired"

export interface AttemptScores {
  listeningRaw?: number
  listeningBand?: number
  readingRaw?: number
  readingBand?: number
  writingTask1Band?: number
  writingTask2Band?: number
  writingBand?: number
  speakingBand?: number
  overallBand?: number
}

export interface StartAttemptResponse {
  attemptId: string
  examId: string
  startedAt: string
  expiresAt: string
  remainingSeconds: number
  isUnlimitedTime?: boolean
  customDurationMinutes?: number | null
  status: "in_progress"
  exam: CandidateExam
  /** Content revision of the exam when this attempt was started/resumed. */
  revision: number
}

export type WritingTask2Organisation =
  | "parallel"
  | "single_point"
  | "counter_argument"
  | "it_depends"

export interface WritingOutlineTask1 {
  diagramAbout?: string
  overview?: string
  bodyGroups?: Array<{ label: string; details: string }>
}

export interface WritingOutlineTask2 {
  position?: string
  organisation?: WritingTask2Organisation
  paragraphs?: Array<{
    point?: string
    explanation?: string
    example?: string
    link?: string
  }>
}

export interface WritingOutlineDto {
  questionId: string
  task: 1 | 2
  task1?: WritingOutlineTask1
  task2?: WritingOutlineTask2
  updatedAt: string
}

export interface WritingTelemetryDto {
  questionId: string
  activeWritingMs: number
  firstInputAt?: string
  lastInputAt?: string
  keystrokes?: number
  blockedPasteCount?: number
  suspectedInsertCount?: number
  structuredModeMs?: number
}

export interface WritingTelemetryDelta {
  questionId: string
  activeWritingMsDelta?: number
  keystrokesDelta?: number
  blockedPasteCountDelta?: number
  suspectedInsertCountDelta?: number
  structuredModeMsDelta?: number
}

export interface AttemptRecoveryResponse {
  attemptId: string
  startedAt?: string
  status: "in_progress" | "submitted" | "expired"
  remainingSeconds: number
  isUnlimitedTime?: boolean
  customDurationMinutes?: number | null
  answers: Array<{ questionId: string; value: string }>
  writingOutlines?: WritingOutlineDto[]
  exam: CandidateExam
  /** Current content revision of the exam. */
  revision: number
}

/** Lightweight poll response used while the student is taking the exam. */
export interface AttemptRevisionResponse {
  revision: number
  status: "in_progress" | "submitted" | "expired"
  remainingSeconds: number
  isUnlimitedTime?: boolean
}

/** Full exam content response used after a revision change. */
export interface AttemptExamResponse {
  exam: CandidateExam
  writingOutlines?: WritingOutlineDto[]
  revision: number
  remainingSeconds: number
  isUnlimitedTime?: boolean
  updatedAt: string
}

export interface WritingReview {
  id: string
  attemptId: string
  task1?: {
    score: number
    comment?: string | null
    criteria?: WritingTask1Criteria | null
    criteriaComments?: Task1CriteriaComments | null
  }
  task2?: {
    score: number
    comment?: string | null
    criteria?: WritingTask2Criteria | null
    criteriaComments?: Task2CriteriaComments | null
  }
  overallWritingScore: number
  generalFeedback?: string | null
  teacherId?: string
  gradedBy?: string
  gradedAt?: string
  errorTags?: string[]
  createdAt: string
  updatedAt: string
}

export interface AttemptResultDetail {
  questionId: string
  questionNumber?: number
  groupType?: string
  /** Skill of the question; Writing is teacher-graded and has no answer key. */
  skill?: SkillType
  studentAnswer: string
  acceptedAnswers: string[]
  isCorrect: boolean
  explanation?: string | null
  explanationDoc?: RichDoc | null
  /** Maximum points of the question at snapshot time. */
  points?: number
  /** Question prompt frozen at submit time (survives later exam edits). */
  prompt?: string
}

export interface AttemptGradingRequestSummary {
  id: string
  skill: "writing" | "speaking"
  status:
    | "pending_assignment"
    | "queued"
    | "assigned"
    | "completed"
    | "cancelled"
  createdAt: string
  completedAt?: string | null
}

export interface AttemptResult extends ResultDiagnostics {
  attemptId: string
  examId?: string
  examTitle?: string
  examDurationMinutes?: number
  studentName?: string
  studentEmail?: string
  status: "submitted" | "expired"
  showScore?: boolean
  revisionAvailable?: boolean
  gradingRequests?: AttemptGradingRequestSummary[]
  isLateSubmission?: boolean
  startedAt?: string
  submittedAt?: string
  durationSeconds?: number
  scores: AttemptScores
  writingReview?: WritingReview | null
  speakingEvaluation?: import("./speaking").SpeakingEvaluation | null
  details: AttemptResultDetail[]
  examKind?: ExamKind
  scoreMode?: ExamScoringMode
  practiceMode?: "free" | "premium"
  resourcesLocked?: boolean
  questionCount?: number
  totalPoints?: number
  rawScore?: number
  percentage?: number
  correctCount?: number
  wrongCount?: number
  blankCount?: number
  postSubmissionResources?: IExamPostSubmissionResources | null
  postLessonSteps?: LessonStepKey[]
  richMedia?: Record<string, string>
  assignmentId?: string | null
  maxAttempts?: number | null
  attemptsUsed?: number
  canRetake?: boolean
}

export interface AttemptReviewResponse {
  attemptId: string
  status: "in_progress" | "submitted" | "expired"
  showScore: boolean
  practiceMode?: "free" | "premium"
  resourcesLocked?: boolean
  exam: CandidateExam
  richMedia?: Record<string, string>
  answers: Array<{ questionId: string; value: string }>
}

export interface TeacherSubmissionItem {
  attemptId: string
  studentId: string
  studentName: string
  studentEmail?: string | null
  examId: string
  examTitle: string
  examKind: ExamKind
  scoringMode: ExamScoringMode
  practiceMode?: "free" | "premium"
  skills: string[]
  partLabels: string[]
  startedAt: string
  submittedAt: string | null
  durationSeconds: number | null
  overallBand: number | null
  listeningBand: number | null
  readingBand: number | null
  writingBand: number | null
  speakingBand?: number | null
  rawScore?: number
  totalPoints?: number
  correctCount?: number
  wrongCount?: number
  blankCount?: number
  questionCount?: number
  percentage?: number
  suspicious: boolean
  writingGraded: boolean
  speakingGraded?: boolean
  isLateSubmission?: boolean
}

export interface ListSubmissionsParams {
  page?: number
  limit?: number
  search?: string
  classId?: string
  examKind?: ExamKind
  skill?: SkillType
  suspicious?: "true" | "false"
  studentId?: string
  examId?: string
  gradingStatus?: "all" | "pending_writing" | "pending_speaking" | "graded"
}

export interface ListSubmissionsResponse {
  items: TeacherSubmissionItem[]
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface StudentDashboardStats extends StudentDashboardIntelligence {
  assignedCount: number
  inProgressCount: number
  submittedCount: number
  averageBand: number | null
  recentAttempts: Array<{
    id: string
    examTitle?: string
    exam?: { id?: string; title?: string; kind?: "practice" | "mock"; skills?: string[] }
    showScore?: boolean
    durationSeconds?: number
    isLateSubmission?: boolean
    submittedAt: string | null
    scores: AttemptScores
    status: SubmissionStatus
    examKind?: "practice" | "mock"
    scoringMode?: "band" | "raw"
    totalPoints?: number
    rawScore?: number
    percentage?: number
    correctCount?: number
    wrongCount?: number
    blankCount?: number
  }>
  upcomingAssignments: Array<{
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
  }>
}

export interface TeacherDashboardStats extends TeacherDashboardIntelligence {
  totalClasses: number
  totalStudents: number
  pendingGradingCount: number
  averageScore: number | null
  recentSubmissions: Array<{
    attemptId: string
    studentId: string
    studentName: string
    examTitle: string
    submittedAt: string | null
    overallBand: number | null
    suspicious: boolean
    examKind?: ExamKind
    scoringMode?: ExamScoringMode
    skills?: string[]
    partLabels?: string[]
    rawScore?: number
    totalPoints?: number
    correctCount?: number
    questionCount?: number
    percentage?: number
  }>
}

export interface PendingGradingParams {
  page?: number
  limit?: number
  classId?: string
  examId?: string
  search?: string
  suspicious?: "true" | "false"
  excludeClaimed?: "true" | "false"
}

export interface PendingWritingSubmission {
  attemptId: string
  studentName: string
  studentEmail: string
  examTitle: string
  submittedAt: string
  hasSuspiciousActivity: boolean
  waitingHours?: number
  slaTier?: WritingSlaTier
  classId?: string | null
  className?: string | null
  wordCount?: number
  activeClaim?: ActiveGradingClaimSummary | null
}

export interface WritingTaskGradingView {
  task: 1 | 2
  prompt: string
  promptDoc?: RichDoc | null
  instructions?: string | null
  instructionsDoc?: RichDoc | null
  writingTaskType?: string | null
  media?: MediaItem[]
  studentContent: string
  wordCount: number
}

export type GradingWritingTask = WritingTaskGradingView

export interface AttemptGradingView {
  attemptId: string
  student: { id: string; fullName: string }
  writingTasks: WritingTaskGradingView[]
  examTitle?: string
  submittedAt?: string | null
  suspicious?: boolean
  waitingHours?: number
  slaTier?: WritingSlaTier
  studentContext?: WritingStudentContext
  existingReview?: {
    task1?: {
      score: number
      comment?: string
      criteria?: WritingTask1Criteria | null
      criteriaComments?: Task1CriteriaComments | null
    }
    task2?: {
      score: number
      comment?: string
      criteria?: WritingTask2Criteria | null
      criteriaComments?: Task2CriteriaComments | null
    }
    errorTags?: string[]
    generalFeedback?: string
  } | null
  claim?: GradingClaim | null
  adjacentPending?: {
    prevId: string | null
    nextId: string | null
    remainingCount: number
  }
  writingOutlines?: WritingOutlineDto[]
  writingTelemetry?: WritingTelemetryDto[]
  revision?: {
    task1?: WritingRevision
    task2?: WritingRevision
  }
  aiFeedback?: AiWritingFeedbackSummary | null
}
