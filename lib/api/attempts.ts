import { apiClient } from "./client"
import type {
  AntiCheatEvent,
  AttemptExamResponse,
  AttemptResult,
  AttemptReviewResponse,
  AttemptRevisionResponse,
  CandidateExam,
  ListSubmissionsParams,
  ListSubmissionsResponse,
  SkillType,
  StartAttemptResponse,
  AttemptRecoveryResponse,
  AttemptScores,
  SubmissionStatus,
  WritingOutlineDto,
  WritingOutlineTask1,
  WritingOutlineTask2,
  WritingTelemetryDelta,
} from "./types"

export type PracticeTimerMode = "default" | "unlimited" | "custom"

export interface CreateAttemptPayload {
  examId: string
  assignmentId?: string
  practiceMode?: "free" | "premium"
  timerMode?: PracticeTimerMode
  customDurationMinutes?: number
}

export async function startAttemptApi(payload: CreateAttemptPayload): Promise<StartAttemptResponse> {
  const { data } = await apiClient<StartAttemptResponse>("/api/attempts", {
    method: "POST",
    body: JSON.stringify(payload),
    timeoutMs: 30000,
  })
  return data
}

export type MyAttemptStatusToken = "in_progress" | "submitted" | "expired"

export type MyAttemptStatusFilter =
  | SubmissionStatus
  | MyAttemptStatusToken
  | `${MyAttemptStatusToken},${MyAttemptStatusToken}`
  | "in_progress,submitted,expired"

export interface ListMyAttemptsParams {
  page?: number
  limit?: number
  status?: MyAttemptStatusFilter
  examId?: string
  examKind?: "practice" | "mock"
  skill?: SkillType
  search?: string
}

export interface MyAttemptItem {
  id: string
  exam: { id: string; title: string; durationMinutes: number; skills?: string[]; kind?: "practice" | "mock" }
  assignmentId: string | null
  startedAt: string
  expiresAt: string
  isUnlimitedTime?: boolean
  customDurationMinutes?: number | null
  submittedAt: string | null
  status: SubmissionStatus
  scores: AttemptScores
  suspicious?: boolean
  showScore?: boolean
  durationSeconds?: number
  isLateSubmission?: boolean
  examKind?: "practice" | "mock"
  scoringMode?: "band" | "raw"
  examPurpose?: "standard" | "placement"
  totalPoints?: number
  rawScore?: number
  percentage?: number
  correctCount?: number
  wrongCount?: number
  blankCount?: number
}

export interface ListMyAttemptsResult {
  items: MyAttemptItem[]
  pagination: { total: number; page: number; limit: number; totalPages: number }
}

export async function getMyAttemptsApi(
  params: ListMyAttemptsParams = {}
): Promise<ListMyAttemptsResult> {
  const search = new URLSearchParams()
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  if (params.status) search.set("status", params.status)
  if (params.examId) search.set("examId", params.examId)
  if (params.examKind) search.set("examKind", params.examKind)
  if (params.skill) search.set("skill", params.skill)
  if (params.search) search.set("search", params.search)
  const qs = search.toString()
  const { data } = await apiClient<ListMyAttemptsResult>(`/api/attempts/my${qs ? `?${qs}` : ""}`)
  return data
}

export async function getAttemptRecoveryApi(attemptId: string): Promise<AttemptRecoveryResponse> {
  const { data } = await apiClient<AttemptRecoveryResponse>(`/api/attempts/${attemptId}`)
  return data
}

/**
 * Cheap content-version poll used while a student is taking the exam.
 * The caller should only fetch the full exam when `revision` changes.
 */
export async function getAttemptRevisionApi(
  attemptId: string
): Promise<AttemptRevisionResponse> {
  const { data } = await apiClient<AttemptRevisionResponse>(
    `/api/attempts/${attemptId}/revision`,
    { timeoutMs: 10000 }
  )
  return data
}

/** Fetch the current candidate exam content after a revision change. */
export async function getAttemptExamApi(attemptId: string): Promise<AttemptExamResponse> {
  const { data } = await apiClient<AttemptExamResponse>(
    `/api/attempts/${attemptId}/exam`,
    { timeoutMs: 30000 }
  )
  return data
}

export interface SaveAnswersPayload {
  answers: Array<{ questionId: string; value: string }>
  writingTelemetry?: WritingTelemetryDelta[]
}

export interface SaveAnswersResponse {
  savedCount: number
  serverRemainingSeconds: number
}

export interface UpsertWritingOutlinePayload {
  questionId: string
  task: 1 | 2
  task1?: WritingOutlineTask1
  task2?: WritingOutlineTask2
}

export async function upsertWritingOutlineApi(
  attemptId: string,
  payload: UpsertWritingOutlinePayload
): Promise<{ outline: WritingOutlineDto }> {
  const { data } = await apiClient<{ outline: WritingOutlineDto }>(
    `/api/attempts/${attemptId}/writing-outline`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function saveAttemptAnswersApi(
  attemptId: string,
  payload: SaveAnswersPayload,
  options: { keepalive?: boolean } = {}
): Promise<SaveAnswersResponse> {
  const { data } = await apiClient<SaveAnswersResponse>(`/api/attempts/${attemptId}/answers`, {
    method: "PATCH",
    body: JSON.stringify(payload),
    keepalive: options.keepalive,
  })
  return data
}

export interface SubmitAttemptResponse {
  attemptId: string
  status: "submitted" | "expired"
  submittedAt: string
  scores: AttemptScores
  message?: string
  showScore?: boolean
  isLateSubmission?: boolean
}

export async function submitAttemptApi(attemptId: string): Promise<SubmitAttemptResponse> {
  const { data } = await apiClient<SubmitAttemptResponse>(`/api/attempts/${attemptId}/submit`, {
    method: "POST",
    timeoutMs: 30000,
  })
  return data
}

export async function getAttemptResultApi(attemptId: string): Promise<AttemptResult> {
  const { data } = await apiClient<AttemptResult>(`/api/attempts/${attemptId}/result`)
  return data
}

export async function getAttemptReviewApi(attemptId: string): Promise<AttemptReviewResponse> {
  const { data } = await apiClient<AttemptReviewResponse>(`/api/attempts/${attemptId}/review`)
  return data
}

export async function listSubmissionsApi(
  params: ListSubmissionsParams = {}
): Promise<ListSubmissionsResponse> {
  const search = new URLSearchParams()
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  if (params.search) search.set("search", params.search)
  if (params.classId) search.set("classId", params.classId)
  if (params.examKind) search.set("examKind", params.examKind)
  if (params.skill) search.set("skill", params.skill)
  if (params.suspicious) search.set("suspicious", params.suspicious)
  if (params.studentId) search.set("studentId", params.studentId)
  if (params.examId) search.set("examId", params.examId)
  if (params.gradingStatus && params.gradingStatus !== "all") {
    search.set("gradingStatus", params.gradingStatus)
  }
  const qs = search.toString()
  const { data } = await apiClient<ListSubmissionsResponse>(
    `/api/attempts/submissions${qs ? `?${qs}` : ""}`
  )
  return data
}

export interface AttemptEventsResult {
  attemptId: string
  suspicious: boolean
  summary: {
    totalEvents: number
    tabSwitchOrBlur: number
    fullscreenExit: number
    paste: number
    copy: number
    cut: number
    reload: number
    contextMenu: number
    interruption: number
    suspicious: boolean
  }
  events: AntiCheatEvent[]
}

export async function getAttemptEventsApi(attemptId: string): Promise<AttemptEventsResult> {
  const { data } = await apiClient<AttemptEventsResult>(`/api/attempts/${attemptId}/events`)
  return data
}

export async function getExamDetailApi(examId: string): Promise<CandidateExam> {
  const { data } = await apiClient<CandidateExam>(`/api/exams/${examId}`)
  return data
}
