import { apiClient, downloadCsv } from "./client"
import type {
  PracticeCatalogResponse,
  PracticeCatalogSkill,
  PracticeCatalogSort,
  PracticeHeatmapResponse,
  PracticeProgressStatus,
  PracticeTopicsResponse,
  QuestionGroupType,
  WeeklyReportResponse,
  IndividualWeeklyReport,
  IExamCurriculum,
  IExamPostSubmissionResources,
  WritingTaskType,
} from "./types"

export interface PracticeCatalogParams {
  collectionName?: string
  skill?: PracticeCatalogSkill | string
  part?: number
  questionType?: QuestionGroupType | WritingTaskType | string
  questionTypes?: string[]
  writingTaskType?: WritingTaskType | string
  topic?: string
  sort?: PracticeCatalogSort | string
  status?: PracticeProgressStatus
  search?: string
  page?: number
  limit?: number
}

export async function getPracticeCatalogApi(
  params: PracticeCatalogParams = {}
): Promise<PracticeCatalogResponse> {
  const search = new URLSearchParams()
  if (params.collectionName) search.set("collectionName", params.collectionName)
  if (params.skill) search.set("skill", params.skill)
  if (params.part !== undefined && (params.part === -1 || params.part > 0)) {
    search.set("part", String(params.part))
  }
  if (params.writingTaskType) {
    search.set("writingTaskType", params.writingTaskType)
  }
  const normalizedTypes = (params.questionTypes ?? [])
    .map((item) => item.trim())
    .filter(Boolean)
  if (normalizedTypes.length > 0) {
    search.set("questionTypes", normalizedTypes.join(","))
  } else if (params.questionType) {
    search.set("questionType", params.questionType)
  }
  if (params.topic?.trim()) search.set("topic", params.topic.trim())
  if (params.sort) search.set("sort", params.sort)
  if (params.status) search.set("status", params.status)
  if (params.search) search.set("search", params.search)
  if (params.page && params.page > 0) search.set("page", String(params.page))
  if (params.limit && params.limit > 0) search.set("limit", String(params.limit))
  const qs = search.toString()
  const { data } = await apiClient<PracticeCatalogResponse>(
    `/api/practice/catalog${qs ? `?${qs}` : ""}`
  )
  return data
}

export async function getPracticeTopicsApi(
  skill?: PracticeCatalogSkill | string
): Promise<PracticeTopicsResponse> {
  const search = new URLSearchParams()
  if (skill) search.set("skill", skill)
  const qs = search.toString()
  const { data } = await apiClient<PracticeTopicsResponse>(
    `/api/practice/topics${qs ? `?${qs}` : ""}`
  )
  return data
}

export interface PracticeHeatmapParams {
  from?: string
  to?: string
  studentId?: string
}

export async function getPracticeHeatmapApi(
  params: PracticeHeatmapParams = {}
): Promise<PracticeHeatmapResponse> {
  const search = new URLSearchParams()
  if (params.from) search.set("from", params.from)
  if (params.to) search.set("to", params.to)
  if (params.studentId) search.set("studentId", params.studentId)
  const qs = search.toString()
  const { data } = await apiClient<PracticeHeatmapResponse>(
    `/api/practice/heatmap${qs ? `?${qs}` : ""}`
  )
  return data
}

export interface WeeklyReportParams {
  weekStart?: string
  studentId?: string
}

export async function getIndividualWeeklyReportApi(
  classId: string,
  studentId: string,
  params: WeeklyReportParams = {}
): Promise<IndividualWeeklyReport> {
  const search = new URLSearchParams()
  if (params.weekStart) search.set("weekStart", params.weekStart)
  const query = search.size ? `?${search}` : ""
  const { data } = await apiClient<IndividualWeeklyReport>(
    `/api/classes/${classId}/reports/weekly/students/${studentId}${query}`
  )
  return data
}

export async function getClassWeeklyReportApi(
  classId: string,
  params: WeeklyReportParams = {}
): Promise<WeeklyReportResponse> {
  const search = new URLSearchParams()
  if (params.weekStart) search.set("weekStart", params.weekStart)
  if (params.studentId) search.set("studentId", params.studentId)
  const qs = search.toString()
  const { data } = await apiClient<WeeklyReportResponse>(
    `/api/classes/${classId}/reports/weekly${qs ? `?${qs}` : ""}`
  )
  return data
}

export function getClassWeeklyReportCsvUrl(
  classId: string,
  params: { weekStart?: string } = {}
): string {
  const search = new URLSearchParams()
  if (params.weekStart) search.set("weekStart", params.weekStart)
  const qs = search.toString()
  return `/api/classes/${classId}/reports/weekly.csv${qs ? `?${qs}` : ""}`
}

export async function downloadWeeklyReportCsvApi(
  classId: string,
  params: { weekStart?: string; filename?: string } = {}
): Promise<void> {
  const url = getClassWeeklyReportCsvUrl(classId, { weekStart: params.weekStart })
  await downloadCsv(url, params.filename ?? `bao-cao-tuan-${classId}.csv`)
}

export async function updateExamResourcesApi(
  examId: string,
  payload: Partial<IExamPostSubmissionResources>
): Promise<{ id: string; message: string }> {
  const { data } = await apiClient<{ id: string; message: string }>(
    `/api/exams/${examId}/resources`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function updateExamCurriculumApi(
  examId: string,
  payload: Partial<IExamCurriculum>
): Promise<{ id: string; message: string }> {
  const { data } = await apiClient<{ id: string; message: string }>(
    `/api/exams/${examId}/curriculum`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  )
  return data
}
