import type { RichDoc, SkillType } from "./common"
import type { ExamKind } from "./exam"

export interface GroupTypeMasterySummary {
  skill: "listening" | "reading"
  groupType: string
  totalQuestions: number
  correctCount: number
  wrongCount: number
  blankCount: number
  accuracyPct: number
  errorRatePct: number
  recentAccuracyPct?: number | null
  trendDelta?: number | null
  masteryStatus: "strong" | "improving" | "bottleneck" | "insufficient_data"
}

export interface SpeakingEvaluationItem {
  id: string
  evaluatedAt: string
  classId?: string | null
  className?: string | null
  teacherName?: string
  sessionLabel?: string | null
  topic?: string | null
  criteria?: { fc: number; lr: number; gra: number; p: number } | null
  overallBand: number
  notes?: string | null
  nextFocus?: string | null
  audioUrl?: string | null
  studentId?: string
  teacherId?: string
  audioMediaId?: string | null
  attemptId?: string
  examId?: string
  source?: "class_session" | "attempt"
  countsTowardBand?: boolean
  perQuestion?: Array<{
    questionId: string
    note?: string
    markers?: Array<{ atSec: number; note: string }>
  }>
}

export interface StudentDashboardIntelligence {
  rollingMockBand?: {
    listening: number | null
    reading: number | null
    writing: number | null
    speaking: number | null // null nếu 0 bản ghi SpeakingEvaluation
    overall: number | null
    windowSizeUsed: number  // 0..3
  }
  baselineBand?: { overall: number | null; submittedAt: string | null } | null
  targetBand?: number | null
  deltaFromTarget?: number | null // rollingOverall - targetBand (>= 0 = đạt/vượt mục tiêu)
  gapToTarget?: number | null     // targetBand - rollingOverall (> 0 = phần Band còn thiếu)
  examDate?: string | null
  daysToExam?: number | null
  practiceStats?: {
    attemptsCount: number
    questionsPracticed: number
    accuracyPct: number | null
    streakDays: number
    activeDaysLast7: number
  }
  weakestGroupType?: GroupTypeMasterySummary | null
  speakingEvaluationsCount?: number
}

export interface StudentProgressIntelligence {
  gapToTarget?: number | null // targetBand - rollingMockBand.overall (số dương = còn thiếu)
  examDate?: string | null
  daysToExam?: number | null
  rollingMockBand?: {
    listening: number | null
    reading: number | null
    writing: number | null
    speaking: number | null
    overall: number | null
    mockAttemptsCount: number
  }
  baselineBand?: {
    listening: number | null
    reading: number | null
    writing: number | null
    overall: number | null
    submittedAt: string | null
  } | null
  practiceSummary?: {
    attemptsCount: number
    questionsPracticed: number
    accuracyPct: number | null
    listeningAccuracyPct: number | null
    readingAccuracyPct: number | null
  }
  groupTypeMatrix?: GroupTypeMasterySummary[]
  writingCriteriaAvg?: {
    taOrTr: number | null
    cc: number | null
    lr: number | null
    gra: number | null
    reviewCount: number
    topErrorTags: Array<{ tag: string; count: number }>
  } | null
  speakingEvaluations?: SpeakingEvaluationItem[]
  pacingStats?: {
    sampleCount: number
    avgSecondsPerQuestion: number | null
    avgBlankRatePct: number | null
    rushingCount: number
  } | null
}

export interface ResultDiagnostics {
  nextHalfBandGaps?: Array<{
    skill: "listening" | "reading"
    currentBand: number
    nextBand: number
    currentCorrect: number
    questionCount: number
    questionsNeeded: number
    isNormalizedFromNon40: boolean
  }>
  sectionBreakdown?: Array<{
    skill: "listening" | "reading"
    part: number
    title: string
    total: number
    correct: number
    wrong: number
    blank: number
    accuracyPct: number
    estimatedSeconds?: number | null
  }>
  pacingDiagnosis?: {
    durationSeconds: number
    blankRatePct: number
    avgSecondsPerQuestion: number
    diagnosis: "time_management" | "rushing_careless" | "balanced"
  }
}

export interface UpcomingExamStudentAlert {
  studentId: string
  fullName: string
  email: string
  targetBand: number | null
  examDate: string | null
  daysToExam: number
  parentPhone: string | null
  phone: string | null
  classLevelLabel: string | null
  classIds: string[]
  classNames: string[]
  rollingBand: number | null
}

export interface TeacherDashboardIntelligence {
  suspiciousAttemptsCount?: number
  upcomingExamCount?: number
  upcomingExamStudents?: UpcomingExamStudentAlert[]
  classSummaries?: Array<{
    classId: string
    name: string
    code: string
    targetBand: number | null
    studentsCount: number
    nextSessionAt: string | null
    rollingClassBand: number | null
    activeCompletionRatePct: number | null
    atRiskCount: number
  }>
  assignmentTriage?: Array<{
    assignmentId: string
    examId: string
    examTitle: string
    examKind: ExamKind
    classId: string | null
    className: string | null
    deadline: string | null
    totalStudents: number
    submittedOnTimeCount: number
    submittedLateCount: number
    inProgressCount: number
    notStartedCount: number
    expiredNotSubmittedCount: number
    pendingWritingCount: number
  }>
  writingSlaSummary?: {
    under24h: number
    between24And48h: number
    over48h: number
    urgentItems: Array<{
      attemptId: string
      studentName: string
      classId: string | null
      className: string | null
      examTitle: string
      submittedAt: string
      waitingHours: number
      slaTier: "overdue_48h" | "warning_24h" | "normal"
      wordCount: number
      hasSuspiciousActivity: boolean
    }>
  }
  atRiskStudents?: Array<{
    studentId: string
    fullName: string
    classId: string
    className: string
    rollingBand: number | null
    targetBand: number | null
    daysSinceLastAttempt: number | null
    onTimeCompletionRate30d: number | null
    signals: Array<{
      code: "INACTIVE_7D" | "INACTIVE_14D" | "SCORE_DROP" | "MISSED_DEADLINES" | "HIGH_BLANK_RATE"
      severity: "warning" | "critical"
      label: string
    }>
  }>
  topMissedQuestions?: Array<{
    assignmentId: string
    assignmentTitle: string
    className: string | null
    questionId: string
    questionNumber: number
    groupType: string
    skill: "listening" | "reading"
    wrongRatePct: number
    totalSubmitted: number
  }>
}

export interface ClassAnalyticsIntelligence {
  targetBand?: number | null
  assignmentSeries?: Array<{
    assignmentId: string
    title: string
    date: string
    label: string
    examKind: ExamKind
    meanBand: number | null
    medianBand: number | null
    listeningMean: number | null
    readingMean: number | null
    writingMean: number | null
    meanPracticePct: number | null
    submittedCount: number
    totalStudents: number
    submissionRatePct: number
  }>
  weeklySeries?: Array<{
    weekKey: string
    label: string
    mockMeanBand: number | null
    practiceAccuracyPct: number | null
    speakingMeanBand: number | null
    activeStudentsCount: number
  }>
  bandHistogram?: Array<{ bucket: string; count: number }>
  groupTypeBottlenecks?: GroupTypeMasterySummary[]
  writingCriteriaAverage?: {
    taOrTr: number | null
    cc: number | null
    lr: number | null
    gra: number | null
    topErrorTags: Array<{ tag: string; count: number }>
  } | null
  speakingAverage?: number | null
  studentQuadrants?: Array<{
    studentId: string
    fullName: string
    rollingBand: number | null
    practiceAccuracyPct: number | null
    targetBand: number
    onTimeCompletionRatePct: number
    sessionsLast14d: number
    quadrant: "exceeding" | "potential_discipline" | "needs_methodology" | "high_risk"
    atRiskSignals: string[]
  }>
}

export interface ExamItemAnalysisRow {
  questionId: string
  questionNumber?: number
  prompt: string
  promptDoc?: RichDoc | null
  skill: SkillType
  part: number
  groupType?: string
  totalSubmitted?: number
  answered?: number
  correct?: number
  wrongCount?: number
  blankCount?: number
  accuracy: number
  accuracyPct?: number
  wrongRatePct?: number
  blankRatePct?: number
  acceptedAnswer?: string
  topWrongAnswer?: { value: string; count: number; pct: number } | null
  discriminationIndex?: number | null
  discriminationFlag?: "good" | "moderate" | "poor_review_key" | null
}

export interface ExamAnalyticsIntelligence {
  examKind?: ExamKind
  avgDurationSeconds?: number | null
  avgBlankRatePct?: number | null
  practiceDistribution?: Array<{ bucket: string; count: number }>
  groupTypeBreakdown?: GroupTypeMasterySummary[]
  allQuestionsAnalysis?: ExamItemAnalysisRow[]
}

export type WritingTask1Criteria = { ta: number; cc: number; lr: number; gra: number }
export type WritingTask2Criteria = { tr: number; cc: number; lr: number; gra: number }

export interface Task1CriteriaComments {
  ta?: string
  cc?: string
  lr?: string
  gra?: string
}

export interface Task2CriteriaComments {
  tr?: string
  cc?: string
  lr?: string
  gra?: string
}

export type GradingClaimKind = "writing" | "speaking"

export interface ActiveGradingClaimSummary {
  teacherId: string
  teacherName: string
  claimedAt: string
  expiresAt: string
}

export interface GradingClaim {
  attemptId: string
  kind: GradingClaimKind
  teacherId: string
  teacherName: string
  claimedAt: string
  expiresAt: string
  heldByMe: boolean
}

export interface WritingStudentContext {
  targetBand: number | null
  examDate: string | null
  className: string | null
  last3WritingReviews: Array<{
    attemptId: string
    examTitle: string
    submittedAt: string | null
    overallWritingScore: number
    task1Criteria?: WritingTask1Criteria | null
    task2Criteria?: WritingTask2Criteria | null
    errorTags?: string[]
    generalFeedback?: string | null
  }>
}

export type WritingSlaTier = "overdue_48h" | "warning_24h" | "normal"

export interface AdminOperationsIntelligence {
  operationsHealth?: {
    learningHealth: {
      studentDau: number
      studentWau: number
      previousStudentWau: number
      wauDeltaPct: number | null
      teacherWau: number
      stickinessPct: number
      weeklyVelocity: Array<{
        weekKey: string
        label: string
        mockCount: number
        practiceCount: number
        activeStudents: number
      }>
    }
    bottlenecks: {
      pendingUsersOver24h: number
      oldestPendingHours: number | null
      writingSlaBacklog: {
        under24h: number
        between24And48h: number
        over48h: number
        totalPending: number
        byTeacher: Array<{
          teacherId: string
          teacherName: string
          under24h: number
          between24And48h: number
          over48h: number
          total: number
          oldestWaitingHours: number
        }>
      }
      staleClasses: Array<{
        classId: string
        name: string
        code: string
        teacherName: string
        studentsCount: number
        daysInactive: number
      }>
      inactiveTeachers: Array<{
        teacherId: string
        fullName: string
        activeClassesCount: number
        daysSinceLastActivity: number | null
      }>
    }
    storageStats: {
      mediaCount: number
      totalStorageBytes: number
      audioCount: number
      audioBytes: number
      imageCount: number
      imageBytes: number
      orphanedPendingCount: number
      orphanedPendingBytes: number
    }
  }
}
