import { apiClient } from "./client"
import type {
  ExamListItem,
  CandidateExam,
  SkillType,
  QuestionGroupType,
  QuestionGroupConfig,
  MediaItem,
  ExamKind,
  ExamMetadata,
  ExamScoringMode,
  BandConversion,
  BandThreshold,
  IExamCurriculum,
  IExamPostSubmissionResources,
  IExamVocabularyItem,
  IDictationSegment,
  ILessonContent,
  IPracticeFlow,
  ISummaryWritingTask,
  IWritingDiscipline,
  LessonStepKey,
  RichDoc,
  SpeakingSupport,
} from "./types"
import type { PaginatedMeta } from "./assignments"

export type ExamListSort =
  | "date_desc"
  | "date_asc"
  | "title_asc"
  | "title_desc"
  | "collection_asc"

export interface ListExamsParams {
  status?: "draft" | "published" | "closed"
  kind?: "practice" | "mock"
  purpose?: "standard" | "placement"
  skill?: SkillType
  collectionName?: string
  hasCollection?: "true" | "false"
  search?: string
  sort?: ExamListSort
  page?: number
  limit?: number
}

export interface ListExamsResult {
  items: ExamListItem[]
  meta?: PaginatedMeta
}

export async function getExamsApi(params: ListExamsParams = {}): Promise<ListExamsResult> {
  const search = new URLSearchParams()
  if (params.status) search.set("status", params.status)
  if (params.kind) search.set("kind", params.kind)
  if (params.purpose) search.set("purpose", params.purpose)
  if (params.skill) search.set("skill", params.skill)
  if (params.collectionName) search.set("collectionName", params.collectionName)
  if (params.hasCollection) search.set("hasCollection", params.hasCollection)
  if (params.search) search.set("search", params.search)
  if (params.sort) search.set("sort", params.sort)
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  const qs = search.toString()
  const { data, meta } = await apiClient<ExamListItem[]>(`/api/exams${qs ? `?${qs}` : ""}`)
  return { items: data, meta: meta as PaginatedMeta | undefined }
}

// === Section payload types ===

export interface QuestionItemPayload {
  _id?: string
  questionNumber: number
  prompt: string
  promptDoc?: RichDoc | null
  acceptedAnswers?: string[]
  points?: number
  explanation?: string
  explanationDoc?: RichDoc | null
  mediaIds?: string[]
  speakingSupport?: SpeakingSupport | null
}

export interface QuestionGroupPayload {
  _id?: string
  groupType: QuestionGroupType
  instructions?: string
  instructionsDoc?: RichDoc | null
  config?: QuestionGroupConfig
  questions?: QuestionItemPayload[]
}

export interface CreateExamSectionPayload {
  _id?: string
  skill: SkillType
  part: number
  title?: string
  instructions?: string
  instructionsDoc?: RichDoc | null
  passageText?: string
  passageDoc?: RichDoc | null
  transcript?: string
  audioIntroEndSeconds?: number | null
  mediaIds?: string[]
  questionGroups?: QuestionGroupPayload[]
}

export interface CreateExamPayload extends ExamMetadata {
  title: string
  description?: string
  bannerUrl?: string | null
  durationMinutes?: number
  sections: CreateExamSectionPayload[]
  openAt?: string
  closeAt?: string
  kind?: ExamKind
  purpose?: "standard" | "placement"
  discussionEnabled?: boolean
  scoringMode?: ExamScoringMode
  bandConversion?: BandConversion
  disableTextSelection?: boolean
  listeningAudioMediaId?: string | null
  isPremium?: boolean
  curriculum?: IExamCurriculum
  topicTags?: string[] | null
  writingDiscipline?: IWritingDiscipline | null
  practiceFlow?: IPracticeFlow | null
  lessonContent?: ILessonContent | null
  postSubmissionResources?: IExamPostSubmissionResources
}

export interface CreateExamResponse {
  id: string
  title: string
  durationMinutes: number
  status: "draft"
  sectionsCount: number
}

export async function createExamApi(payload: CreateExamPayload): Promise<CreateExamResponse> {
  const { data } = await apiClient<CreateExamResponse>("/api/exams", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function updateExamApi(id: string, payload: Partial<CreateExamPayload>) {
  const { data } = await apiClient<{ id: string; message: string }>(`/api/exams/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
  return data
}

export interface UpdateExamMetadataPayload extends ExamMetadata {
  title?: string
  description?: string | null
  bannerUrl?: string | null
  kind?: ExamKind
  purpose?: "standard" | "placement"
  discussionEnabled?: boolean
  scoringMode?: ExamScoringMode
  bandConversion?: BandConversion | null
  disableTextSelection?: boolean
  listeningAudioMediaId?: string | null
  isPremium?: boolean
  type?: ExamKind
  curriculum?: IExamCurriculum | null
  topicTags?: string[] | null
  writingDiscipline?: IWritingDiscipline | null
  postSubmissionResources?: IExamPostSubmissionResources | null
  openAt?: string | null
  closeAt?: string | null
}

export async function updateExamMetadataApi(id: string, payload: UpdateExamMetadataPayload) {
  const { data } = await apiClient<{ id: string; message: string }>(`/api/exams/${id}/metadata`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
  return data
}

export interface DeleteExamResult {
  message: string
  deletedAssignments: number
  deletedAttempts: number
  /** Attempts that were still in progress when an admin force deleted. */
  deletedActiveAttempts?: number
}

export async function deleteExamApi(
  id: string,
  options: { force?: boolean } = {}
): Promise<DeleteExamResult> {
  const qs = options.force ? "?force=true" : ""
  const { data } = await apiClient<DeleteExamResult>(`/api/exams/${id}${qs}`, {
    method: "DELETE",
  })
  return data
}

export async function cloneExamApi(id: string): Promise<{ id: string; title: string; status: "draft" }> {
  const { data } = await apiClient<{ id: string; title: string; status: "draft" }>(
    `/api/exams/${id}/clone`,
    { method: "POST" }
  )
  return data
}

export async function publishExamApi(id: string): Promise<{ id: string; status: string }> {
  const { data } = await apiClient<{ id: string; status: string }>(`/api/exams/${id}/publish`, {
    method: "PATCH",
  })
  return data
}

export async function unpublishExamApi(id: string): Promise<{ id: string; status: string }> {
  const { data } = await apiClient<{ id: string; status: string }>(`/api/exams/${id}/unpublish`, {
    method: "PATCH",
  })
  return data
}

export async function closeExamApi(id: string): Promise<{ id: string; status: string }> {
  const { data } = await apiClient<{ id: string; status: string }>(`/api/exams/${id}/close`, {
    method: "PATCH",
  })
  return data
}

export async function reopenExamApi(
  id: string
): Promise<{ id: string; status: string; clearedCloseAt?: boolean }> {
  const { data } = await apiClient<{ id: string; status: string; clearedCloseAt?: boolean }>(
    `/api/exams/${id}/reopen`,
    { method: "PATCH" }
  )
  return data
}

export async function convertExamToDraftApi(
  id: string
): Promise<{ id: string; status: "draft" }> {
  const { data } = await apiClient<{ id: string; status: "draft" }>(
    `/api/exams/${id}/to-draft`,
    { method: "PATCH" }
  )
  return data
}

// === Teacher exam detail types (with answer data) ===

export interface TeacherQuestionItem {
  id: string
  questionNumber: number
  prompt: string
  promptDoc?: RichDoc | null
  acceptedAnswers: string[]
  points: number
  explanation?: string | null
  explanationDoc?: RichDoc | null
  mediaIds?: string[]
  speakingSupport?: SpeakingSupport | null
}

export interface TeacherQuestionGroup {
  id: string
  groupType: QuestionGroupType
  instructions: string
  instructionsDoc?: RichDoc | null
  config: QuestionGroupConfig
  /** Resolved group-level image (config.imageMediaId) with a presigned URL. */
  media?: MediaItem[]
  questions: TeacherQuestionItem[]
}

export interface TeacherExamSection {
  id?: string
  skill: SkillType
  part: number
  title: string
  instructions?: string | null
  instructionsDoc?: RichDoc | null
  passageText?: string | null
  passageDoc?: RichDoc | null
  transcript?: string | null
  audioIntroEndSeconds?: number | null
  mediaIds?: string[]
  media?: MediaItem[]
  questionGroups?: TeacherQuestionGroup[]
}

export interface TeacherExamDetail {
  id: string
  title: string
  description?: string | null
  bannerUrl?: string | null
  durationMinutes: number
  status: "draft" | "published" | "closed"
  kind?: ExamKind
  purpose?: "standard" | "placement"
  discussionEnabled?: boolean
  scoringMode?: ExamScoringMode
  bandConversion?: BandConversion
  disableTextSelection?: boolean
  listeningAudioMediaId?: string | null
  listeningAudio?: MediaItem | null
  isPremium?: boolean
  bandConversionDefaults?: {
    listening: BandThreshold[]
    readingAcademic: BandThreshold[]
    readingGeneral: BandThreshold[]
  }
  curriculum?: IExamCurriculum
  topicTags?: string[]
  writingDiscipline?: IWritingDiscipline | null
  practiceFlow?: IPracticeFlow | null
  lessonContent?: ILessonContent | null
  postSubmissionResources?: IExamPostSubmissionResources
  richMedia?: Record<string, string>
  sections: TeacherExamSection[]
  openAt?: string | null
  closeAt?: string | null
  /** Teacher view: true when at least one student has attempted this exam. */
  hasAttempts?: boolean
  /** Teacher view: true when the exam is assigned to at least one class. */
  hasAssignments?: boolean
  /** Total attempts ever started (teacher view). */
  attemptsCount?: number
  /** Attempts currently in progress (teacher view). */
  activeAttemptsCount?: number
  /** Bumped when candidate-visible content changes. */
  contentRevision?: number
}

export async function getTeacherExamDetailApi(examId: string): Promise<TeacherExamDetail> {
  const { data } = await apiClient<TeacherExamDetail>(`/api/exams/${examId}`)
  return data
}

export interface LessonQuestionItemPayload {
  _id?: string
  questionNumber: number
  prompt: string
  promptDoc?: RichDoc | null
  acceptedAnswers: string[]
  points?: number
  explanation?: string | null
  explanationDoc?: RichDoc | null
  mediaIds?: string[]
}

export interface LessonQuestionGroupPayload {
  _id?: string
  groupType: QuestionGroupType
  instructions?: string
  instructionsDoc?: RichDoc | null
  config?: QuestionGroupConfig
  questions: LessonQuestionItemPayload[]
}

export interface UpdateExamLessonPayload {
  lessonContent?: {
    preVocabulary?: {
      introDoc?: RichDoc | null
      introText?: string | null
      introImageMediaId?: string | null
      cards: IExamVocabularyItem[]
      warmupGroups?: LessonQuestionGroupPayload[] | null
    } | null
    dictation?: {
      segments: IDictationSegment[]
    } | null
    postVocabulary?: {
      imageMatching?: {
        showWordBank: boolean
        items: Array<{
          _id?: string
          cardId?: string | null
          imageMediaId: string
          acceptedAnswers: string[]
        }>
      } | null
      miniReading?: {
        passageDoc?: RichDoc | null
        passageText?: string | null
        questionGroups: LessonQuestionGroupPayload[]
      } | null
      exerciseGroups?: LessonQuestionGroupPayload[] | null
      summaryWriting?: ISummaryWritingTask | null
    } | null
    writingSupport?: {
      collocations: Array<{
        _id?: string
        phrase: string
        meaningVi?: string | null
        example?: string | null
        topic?: string | null
      }>
      outlineTips?: {
        task1?: string[]
        task2?: string[]
      } | null
    } | null
  } | null
  practiceFlow?: IPracticeFlow | null
  audioIntroBySection?: Array<{ sectionId: string; seconds: number | null }>
}

export interface ReorderCurriculumItemPayload {
  examId: string
  orderIndex: number
  collectionName?: string
}

export async function reorderCurriculumApi(
  items: ReorderCurriculumItemPayload[]
): Promise<{ updated: number }> {
  const { data } = await apiClient<{ updated: number }>("/api/exams/curriculum/reorder", {
    method: "PATCH",
    body: JSON.stringify({ items }),
  })
  return data
}

export interface UpdateExamLessonResponse {
  lessonContent: ILessonContent | null
  practiceFlow: IPracticeFlow | null
  audioIntroBySection: Array<{ sectionId: string; seconds: number }>
  steps: LessonStepKey[]
}

export async function updateExamLessonApi(
  examId: string,
  payload: UpdateExamLessonPayload
): Promise<UpdateExamLessonResponse> {
  const { data } = await apiClient<UpdateExamLessonResponse>(`/api/exams/${examId}/lesson`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
  return data
}

export type { CandidateExam }
