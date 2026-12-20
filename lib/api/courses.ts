import { apiClient, ApiError } from "./client"
import { formatApiError, formatHttpStatusError } from "./error-messages"
import { refreshAccessTokenSingleFlight } from "./refresh"
import { forceLogout } from "@/lib/auth-session"
import { useAuthStore } from "@/stores/auth.store"
import type { PaginatedMeta } from "./assignments"
import type {
  CommentDto,
  CourseAccessModel,
  CourseEnrollmentRow,
  CourseLessonDetail,
  CreateCourseChapterPayload,
  CreateCourseLessonPayload,
  CreateDiscussionPayload,
  CreateTeacherCoursePayload,
  DiscussionListResponse,
  DiscussionSortMode,
  GrantCourseEnrollmentPayload,
  PublicCourseDetail,
  PublicCourseItem,
  SkillType,
  TeacherCourseDetail,
  TeacherCourseSummary,
  UpdateCourseChapterPayload,
  UpdateCourseEnrollmentPayload,
  UpdateCourseLessonPayload,
  UpdateCourseLessonProgressPayload,
  UpdateCourseLessonProgressResponse,
  UpdateTeacherCoursePayload,
} from "./types"

export interface ListPublicCoursesParams {
  skill?: SkillType
  accessModel?: CourseAccessModel
  search?: string
}

export async function listPublicCoursesApi(
  params: ListPublicCoursesParams = {}
): Promise<PublicCourseItem[]> {
  const search = new URLSearchParams()
  if (params.skill) search.set("skill", params.skill)
  if (params.accessModel) search.set("accessModel", params.accessModel)
  if (params.search?.trim()) search.set("search", params.search.trim())
  const qs = search.toString()
  const { data } = await apiClient<PublicCourseItem[]>(
    `/api/courses${qs ? `?${qs}` : ""}`
  )
  return data
}

export async function getCourseBySlugApi(slug: string): Promise<PublicCourseDetail> {
  const { data } = await apiClient<PublicCourseDetail>(
    `/api/courses/${encodeURIComponent(slug)}`
  )
  return data
}

export async function enrollInCourseApi(slug: string) {
  const { data } = await apiClient(
    `/api/courses/${encodeURIComponent(slug)}/enroll`,
    { method: "POST" }
  )
  return data
}

export async function getCourseLessonApi(
  slug: string,
  lessonId: string
): Promise<CourseLessonDetail> {
  const { data } = await apiClient<CourseLessonDetail>(
    `/api/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}`
  )
  return data
}

export async function updateCourseLessonProgressApi(
  slug: string,
  lessonId: string,
  payload: UpdateCourseLessonProgressPayload
): Promise<UpdateCourseLessonProgressResponse> {
  const { data } = await apiClient<UpdateCourseLessonProgressResponse>(
    `/api/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(lessonId)}/progress`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
      keepalive: true,
    }
  )
  return data
}

/**
 * Fetches protected PDF bytes through the authenticated backend proxy using Bearer
 * JWT + single-flight token refresh. Never pass a bare URL directly to pdfjs-dist.
 */
export async function fetchProtectedLessonPdfBytes(
  slug: string,
  lessonId: string,
  docId: string,
  signal?: AbortSignal
): Promise<ArrayBuffer> {
  const url = `/api/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(
    lessonId
  )}/pdf/${encodeURIComponent(docId)}`

  const buildHeaders = (token?: string | null): HeadersInit =>
    token ? { Authorization: `Bearer ${token}` } : {}

  let token = useAuthStore.getState().accessToken
  let res = await fetch(url, {
    method: "GET",
    headers: buildHeaders(token),
    credentials: "include",
    cache: "no-store",
    signal,
  })

  if (res.status === 401) {
    let originalCode: string | undefined
    try {
      const cloned = await res.clone().json()
      originalCode = cloned?.error?.code as string | undefined
    } catch {
      // ignore non-json
    }
    const attempt = await refreshAccessTokenSingleFlight()
    if (attempt.token) {
      token = attempt.token
      res = await fetch(url, {
        method: "GET",
        headers: buildHeaders(token),
        credentials: "include",
        cache: "no-store",
        signal,
      })
    } else {
      forceLogout(
        attempt.errorCode === "SESSION_REPLACED" || originalCode === "SESSION_REPLACED"
          ? "session_replaced"
          : attempt.errorCode === "TOKEN_REVOKED" || originalCode === "TOKEN_REVOKED"
            ? "token_revoked"
            : "session_expired"
      )
      throw new ApiError(
        401,
        attempt.errorCode ?? originalCode ?? "UNAUTHORIZED",
        "Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại."
      )
    }
  }

  if (!res.ok) {
    let code = "HTTP_ERROR"
    let serverMsg: string | undefined
    try {
      const ct = res.headers.get("content-type") || ""
      if (ct.includes("application/json")) {
        const json = (await res.json()) as {
          error?: { code?: string; message?: string }
        }
        if (json?.error?.code) code = json.error.code
        if (json?.error?.message) serverMsg = json.error.message
      }
    } catch {
      // ignore parse error
    }
    throw new ApiError(
      res.status,
      code,
      formatApiError({ status: res.status, code, message: serverMsg }, formatHttpStatusError(res.status))
    )
  }

  return res.arrayBuffer()
}

export async function listCourseLessonDiscussionsApi(params: {
  slug: string
  lessonId: string
  sort?: DiscussionSortMode
  cursor?: string
  limit?: number
}): Promise<DiscussionListResponse> {
  const search = new URLSearchParams()
  if (params.sort) search.set("sort", params.sort)
  if (params.cursor) search.set("cursor", params.cursor)
  if (params.limit) search.set("limit", String(params.limit))
  const qs = search.toString()
  const { data } = await apiClient<DiscussionListResponse>(
    `/api/courses/${encodeURIComponent(params.slug)}/lessons/${encodeURIComponent(
      params.lessonId
    )}/discussions${qs ? `?${qs}` : ""}`
  )
  return data
}

export async function createCourseLessonDiscussionApi(
  slug: string,
  lessonId: string,
  payload: Omit<CreateDiscussionPayload, "examId" | "courseLessonId">
): Promise<CommentDto> {
  const { data } = await apiClient<CommentDto>(
    `/api/courses/${encodeURIComponent(slug)}/lessons/${encodeURIComponent(
      lessonId
    )}/discussions`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

// ---------- Teacher / Admin Course Builder ----------

export async function listTeacherCoursesApi(): Promise<TeacherCourseSummary[]> {
  const { data } = await apiClient<TeacherCourseSummary[]>("/api/teacher/courses")
  return data
}

export async function createTeacherCourseApi(
  payload: CreateTeacherCoursePayload
): Promise<{ id?: string; _id?: string; slug: string; title: string }> {
  const { data } = await apiClient<{ id?: string; _id?: string; slug: string; title: string }>(
    "/api/teacher/courses",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function getTeacherCourseDetailApi(
  courseId: string
): Promise<TeacherCourseDetail> {
  const { data } = await apiClient<TeacherCourseDetail>(
    `/api/teacher/courses/${encodeURIComponent(courseId)}`
  )
  return data
}

export async function updateTeacherCourseApi(
  courseId: string,
  payload: UpdateTeacherCoursePayload
) {
  const { data } = await apiClient(
    `/api/teacher/courses/${encodeURIComponent(courseId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function deleteTeacherCourseApi(
  courseId: string
): Promise<{ archived: boolean; deleted: boolean }> {
  const { data } = await apiClient<{ archived: boolean; deleted: boolean }>(
    `/api/teacher/courses/${encodeURIComponent(courseId)}`,
    { method: "DELETE" }
  )
  return data
}

export async function createCourseChapterApi(
  courseId: string,
  payload: CreateCourseChapterPayload
) {
  const { data } = await apiClient(
    `/api/teacher/courses/${encodeURIComponent(courseId)}/chapters`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function updateCourseChapterApi(
  courseId: string,
  chapterId: string,
  payload: UpdateCourseChapterPayload
) {
  const { data } = await apiClient(
    `/api/teacher/courses/${encodeURIComponent(courseId)}/chapters/${encodeURIComponent(
      chapterId
    )}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function deleteCourseChapterApi(courseId: string, chapterId: string) {
  const { data } = await apiClient(
    `/api/teacher/courses/${encodeURIComponent(courseId)}/chapters/${encodeURIComponent(
      chapterId
    )}`,
    { method: "DELETE" }
  )
  return data
}

export async function reorderCourseChaptersApi(
  courseId: string,
  chapterIds: string[]
) {
  const { data } = await apiClient(
    `/api/teacher/courses/${encodeURIComponent(courseId)}/chapters/reorder`,
    {
      method: "PATCH",
      body: JSON.stringify({ chapterIds }),
    }
  )
  return data
}

export async function createCourseLessonApi(
  courseId: string,
  payload: CreateCourseLessonPayload
) {
  const { data } = await apiClient(
    `/api/teacher/courses/${encodeURIComponent(courseId)}/lessons`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function updateCourseLessonApi(
  courseId: string,
  lessonId: string,
  payload: UpdateCourseLessonPayload
) {
  const { data } = await apiClient(
    `/api/teacher/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(
      lessonId
    )}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function deleteCourseLessonApi(courseId: string, lessonId: string) {
  const { data } = await apiClient(
    `/api/teacher/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(
      lessonId
    )}`,
    { method: "DELETE" }
  )
  return data
}

export async function reorderCourseLessonsApi(
  courseId: string,
  items: Array<{ lessonId: string; chapterId: string; order: number }>
) {
  const { data } = await apiClient(
    `/api/teacher/courses/${encodeURIComponent(courseId)}/lessons/reorder`,
    {
      method: "PATCH",
      body: JSON.stringify({ items }),
    }
  )
  return data
}

export interface ListCourseEnrollmentsParams {
  page?: number
  limit?: number
  status?: "active" | "expired" | "revoked"
}

export async function listCourseEnrollmentsApi(
  courseId: string,
  params: ListCourseEnrollmentsParams = {}
): Promise<{ items: CourseEnrollmentRow[]; meta?: PaginatedMeta }> {
  const search = new URLSearchParams()
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  if (params.status) search.set("status", params.status)
  const qs = search.toString()
  const { data, meta } = await apiClient<CourseEnrollmentRow[]>(
    `/api/teacher/courses/${encodeURIComponent(courseId)}/enrollments${
      qs ? `?${qs}` : ""
    }`
  )
  return { items: data, meta: meta as PaginatedMeta | undefined }
}

export async function grantCourseEnrollmentsApi(
  courseId: string,
  payload: GrantCourseEnrollmentPayload
): Promise<{ grantedCount: number; userIds: string[] }> {
  const { data } = await apiClient<{ grantedCount: number; userIds: string[] }>(
    `/api/teacher/courses/${encodeURIComponent(courseId)}/enrollments/grant`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function updateCourseEnrollmentApi(
  courseId: string,
  enrollmentId: string,
  payload: UpdateCourseEnrollmentPayload
) {
  const { data } = await apiClient(
    `/api/teacher/courses/${encodeURIComponent(courseId)}/enrollments/${encodeURIComponent(
      enrollmentId
    )}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function revokeCourseEnrollmentApi(
  courseId: string,
  enrollmentId: string
) {
  const { data } = await apiClient(
    `/api/teacher/courses/${encodeURIComponent(courseId)}/enrollments/${encodeURIComponent(
      enrollmentId
    )}`,
    { method: "DELETE" }
  )
  return data
}
