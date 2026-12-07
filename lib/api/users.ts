import { apiClient } from "./client"
import type {
  AccountTier,
  StudentMilestoneEntry,
  StudentWarning,
  TeacherProfileDetail,
  UpdateTeacherProfilePayload,
  User,
  UserRole,
  UserStatus,
} from "./types"
import type { PaginatedMeta } from "./assignments"

export interface ListUsersParams {
  role?: UserRole
  status?: UserStatus
  accountTier?: AccountTier
  search?: string
  sort?: "created_asc" | "created_desc"
  page?: number
  limit?: number
}

export interface UsersSummary {
  total: number
  byRole: {
    student: number
    teacher: number
    admin: number
  }
  byStatus: {
    pending: number
    active: number
    inactive: number
    suspended: number
    rejected: number
  }
}

export interface UsersListMeta extends PaginatedMeta {
  summary?: UsersSummary
}

export interface ListUsersResult {
  items: User[]
  meta?: UsersListMeta
}

export async function getUsersApi(params: ListUsersParams = {}): Promise<ListUsersResult> {
  const search = new URLSearchParams()
  if (params.role) search.set("role", params.role)
  if (params.status) search.set("status", params.status)
  if (params.accountTier) search.set("accountTier", params.accountTier)
  if (params.search) search.set("search", params.search)
  if (params.sort) search.set("sort", params.sort)
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  const qs = search.toString()
  const { data, meta } = await apiClient<User[]>(`/api/users${qs ? `?${qs}` : ""}`)
  return { items: data, meta: meta as UsersListMeta | undefined }
}

export interface StudentClassRef {
  id: string
  name: string
  code: string
}

/** Học sinh đã đăng ký + các lớp hiện tại (rỗng = chưa vào lớp nào). */
export interface RegisteredStudent extends User {
  classes: StudentClassRef[]
  warningCount?: number
}

export interface ListStudentsParams {
  status?: UserStatus
  accountTier?: AccountTier
  search?: string
  /** Chỉ lấy học sinh chưa thuộc lớp nào. */
  unassigned?: boolean
  forClassPicker?: boolean
  examSoon?: boolean
  includeUpcomingCount?: boolean
  excludeClassId?: string
  page?: number
  limit?: number
}

export interface StudentsListMeta extends PaginatedMeta {
  upcomingExamCount?: number
}

export interface ListStudentsResult {
  items: RegisteredStudent[]
  meta?: StudentsListMeta
}

/**
 * Danh sách học sinh đã đăng ký — dành cho giáo viên để biết bạn nào còn chưa
 * vào lớp. Khác với `getUsersApi` (chỉ admin), endpoint này không trả giáo viên
 * hay quản trị viên.
 */
export async function getRegisteredStudentsApi(
  params: ListStudentsParams = {}
): Promise<ListStudentsResult> {
  const search = new URLSearchParams()
  if (params.status) search.set("status", params.status)
  if (params.accountTier) search.set("accountTier", params.accountTier)
  if (params.search) search.set("search", params.search)
  if (params.unassigned) search.set("unassigned", "true")
  if (params.forClassPicker) search.set("forClassPicker", "true")
  if (params.examSoon) search.set("examSoon", "true")
  if (params.includeUpcomingCount) search.set("includeUpcomingCount", "true")
  if (params.excludeClassId) search.set("excludeClassId", params.excludeClassId)
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  const qs = search.toString()
  const { data, meta } = await apiClient<RegisteredStudent[]>(
    `/api/users/students${qs ? `?${qs}` : ""}`
  )
  return { items: data, meta: meta as StudentsListMeta | undefined }
}

export interface UpdateStudentTrackingPayload {
  phone?: string | null
  parentPhone?: string | null
  classLevelLabel?: string | null
  targetBand?: number | null
  examDate?: string | null
  tuitionFee?: string | null
  academicNotes?: string | null
  milestoneTests?: Array<{
    milestoneKey: StudentMilestoneEntry["milestoneKey"]
    label?: string
    testDate?: string | null
    listening?: number | null
    reading?: number | null
    writing?: number | null
    speaking?: number | null
    notes?: string
  }>
}

export async function updateStudentTrackingApi(
  id: string,
  payload: UpdateStudentTrackingPayload
): Promise<User> {
  const { data } = await apiClient<User>(`/api/users/${id}/tracking`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
  return data
}

export interface CreateUserPayload {
  email: string
  password: string
  fullName: string
  phone?: string
  role?: "teacher" | "admin"
  targetBand?: number
  accountTier?: AccountTier
}

export async function createUserApi(payload: CreateUserPayload): Promise<User> {
  const { data } = await apiClient<User>("/api/users", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function approveUserApi(
  id: string,
  accountTier: AccountTier = "free"
): Promise<User> {
  const { data } = await apiClient<User>(`/api/users/${id}/approve`, {
    method: "POST",
    body: JSON.stringify({ accountTier }),
  })
  return data
}

export async function rejectUserApi(id: string, reason?: string): Promise<User> {
  const { data } = await apiClient<User>(`/api/users/${id}/reject`, {
    method: "POST",
    body: JSON.stringify(reason ? { reason } : {}),
  })
  return data
}

export async function updateUserTierApi(
  id: string,
  accountTier: AccountTier
): Promise<User> {
  const { data } = await apiClient<User>(`/api/users/${id}/tier`, {
    method: "PATCH",
    body: JSON.stringify({ accountTier }),
  })
  return data
}

export async function updateUserStatusApi(id: string, status: UserStatus): Promise<User> {
  const { data } = await apiClient<User>(`/api/users/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  })
  return data
}

export async function deleteUserApi(id: string): Promise<string> {
  const { data } = await apiClient<{ message: string }>(`/api/users/${id}`, {
    method: "DELETE",
  })
  return data.message
}

export async function getStudentWarningsApi(studentId: string): Promise<StudentWarning[]> {
  const { data } = await apiClient<StudentWarning[]>(`/api/users/${studentId}/warnings`)
  return data
}

export interface IssueWarningPayload {
  reason: string
  classId?: string
  assignmentId?: string
}

export async function issueStudentWarningApi(
  studentId: string,
  payload: IssueWarningPayload
): Promise<StudentWarning> {
  const { data } = await apiClient<StudentWarning>(`/api/users/${studentId}/warnings`, {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function deleteStudentWarningApi(
  studentId: string,
  warningId: string
): Promise<string> {
  const { data } = await apiClient<{ message: string }>(
    `/api/users/${studentId}/warnings/${warningId}`,
    { method: "DELETE" }
  )
  return data.message
}

export async function getMyWarningsApi(): Promise<StudentWarning[]> {
  const { data } = await apiClient<StudentWarning[]>("/api/users/me/warnings")
  return data
}

export async function acknowledgeWarningApi(warningId: string): Promise<StudentWarning> {
  const { data } = await apiClient<StudentWarning>(
    `/api/users/me/warnings/${warningId}/acknowledge`,
    { method: "PATCH" }
  )
  return data
}

export async function resetUserPasswordApi(id: string, newPassword: string): Promise<string> {
  const { data } = await apiClient<{ message: string }>(`/api/users/${id}/reset-password`, {
    method: "POST",
    body: JSON.stringify({ newPassword }),
  })
  return data.message
}

export async function revokeUserSessionsApi(id: string): Promise<string> {
  const { data } = await apiClient<{ message: string }>(`/api/users/${id}/revoke-sessions`, {
    method: "POST",
  })
  return data.message
}

export async function getTeacherProfileApi(userId: string): Promise<TeacherProfileDetail> {
  const { data } = await apiClient<TeacherProfileDetail>(`/api/users/${userId}/teacher-profile`)
  return data
}

export async function updateTeacherProfileApi(
  userId: string,
  payload: UpdateTeacherProfilePayload
): Promise<User> {
  const { data } = await apiClient<User>(`/api/users/${userId}/teacher-profile`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
  return data
}
