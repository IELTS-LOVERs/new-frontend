import * as React from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import { queryKeys } from "@/lib/api/query-keys"
import { useAuthStore } from "@/stores/auth.store"
import { useLoginMutation, useLogoutMutation, useRegisterMutation } from "./use-auth"
import { useGradeWritingMutation } from "./use-grading"
import { useSubmitAttemptMutation } from "./use-attempts"
import {
  useDeleteExamMutation,
  useExamDetailQuery,
  usePublishExamMutation,
  useTeacherExamDetailQuery,
  useUpdateExamMutation,
} from "./use-exams"
import {
  useUpdateExamCurriculumMutation,
  useUpdateExamResourcesMutation,
} from "./use-practice"
import {
  useCreateQuestionMutation,
  useDeleteQuestionMutation,
  useUpdateQuestionMutation,
} from "./use-questions"
import {
  useCreateCollectionMutation,
  useDeleteCollectionMutation,
} from "./use-collections"
import {
  useConfirmMediaMutation,
  useDeleteMediaMutation,
} from "./use-media"
import {
  useApproveUserMutation,
  useCreateUserMutation,
  useDeleteUserMutation,
  useRejectUserMutation,
  useUpdateUserStatusMutation,
} from "./use-admin"
import {
  useDeleteUserMutation as useDeleteStudentUserMutation,
  useRejectUserMutation as useRejectStudentUserMutation,
} from "./use-students"
import { useAdminDashboardQuery } from "./use-dashboard"
import * as authApi from "@/lib/api/auth"
import * as examsApi from "@/lib/api/exams"
import * as attemptsApi from "@/lib/api/attempts"
import * as gradingApi from "@/lib/api/grading"
import * as practiceApi from "@/lib/api/practice"
import * as questionsApi from "@/lib/api/questions"
import * as collectionsApi from "@/lib/api/collections"
import * as mediaApi from "@/lib/api/media"
import * as usersApi from "@/lib/api/users"
import * as dashboardApi from "@/lib/api/dashboard"

const mockReplace = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}))

vi.mock("@/lib/api/auth", () => ({
  loginApi: vi.fn(),
  registerApi: vi.fn(),
  logoutApi: vi.fn(),
  changePasswordApi: vi.fn(),
  getMeApi: vi.fn(),
  updateMeApi: vi.fn(),
}))

vi.mock("@/lib/api/exams", () => ({
  getExamsApi: vi.fn(),
  createExamApi: vi.fn(),
  updateExamApi: vi.fn(),
  updateExamMetadataApi: vi.fn(),
  deleteExamApi: vi.fn(),
  cloneExamApi: vi.fn(),
  publishExamApi: vi.fn(),
  unpublishExamApi: vi.fn(),
  closeExamApi: vi.fn(),
  reopenExamApi: vi.fn(),
  convertExamToDraftApi: vi.fn(),
  getTeacherExamDetailApi: vi.fn(),
}))

vi.mock("@/lib/api/attempts", () => ({
  startAttemptApi: vi.fn(),
  getMyAttemptsApi: vi.fn(),
  getAttemptRecoveryApi: vi.fn(),
  saveAttemptAnswersApi: vi.fn(),
  submitAttemptApi: vi.fn(),
  getAttemptResultApi: vi.fn(),
  getAttemptReviewApi: vi.fn(),
  getAttemptEventsApi: vi.fn(),
  listSubmissionsApi: vi.fn(),
  getExamDetailApi: vi.fn(),
}))

vi.mock("@/lib/api/grading", () => ({
  getPendingGradingApi: vi.fn(),
  getAttemptGradingViewApi: vi.fn(),
  gradeWritingApi: vi.fn(),
}))

vi.mock("@/lib/api/practice", () => ({
  getPracticeCatalogApi: vi.fn(),
  getPracticeHeatmapApi: vi.fn(),
  getClassWeeklyReportApi: vi.fn(),
  updateExamResourcesApi: vi.fn(),
  updateExamCurriculumApi: vi.fn(),
}))

vi.mock("@/lib/api/questions", () => ({
  getQuestionsApi: vi.fn(),
  getQuestionDetailApi: vi.fn(),
  createQuestionApi: vi.fn(),
  updateQuestionApi: vi.fn(),
  deleteQuestionApi: vi.fn(),
}))

vi.mock("@/lib/api/collections", () => ({
  getCollectionsApi: vi.fn(),
  getCollectionTreeApi: vi.fn(),
  getCollectionDetailApi: vi.fn(),
  createCollectionApi: vi.fn(),
  updateCollectionApi: vi.fn(),
  deleteCollectionApi: vi.fn(),
  addExamsToCollectionApi: vi.fn(),
  reorderExamsInCollectionApi: vi.fn(),
  removeExamFromCollectionApi: vi.fn(),
  updateExamInCollectionApi: vi.fn(),
  moveExamsBetweenCollectionsApi: vi.fn(),
}))

vi.mock("@/lib/api/media", () => ({
  getMediaApi: vi.fn(),
  presignMediaApi: vi.fn(),
  confirmMediaApi: vi.fn(),
  deleteMediaApi: vi.fn(),
}))

vi.mock("@/lib/api/users", () => ({
  getUsersApi: vi.fn(),
  createUserApi: vi.fn(),
  approveUserApi: vi.fn(),
  rejectUserApi: vi.fn(),
  updateUserStatusApi: vi.fn(),
  deleteUserApi: vi.fn(),
  resetUserPasswordApi: vi.fn(),
  revokeUserSessionsApi: vi.fn(),
}))

vi.mock("@/lib/api/dashboard", () => ({
  getStudentDashboardApi: vi.fn(),
  getTeacherDashboardApi: vi.fn(),
  getAdminDashboardApi: vi.fn(),
  getMaterialsSummaryApi: vi.fn(),
  getApiHealthApi: vi.fn(),
}))

function createClientAndWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children)
  return { queryClient, wrapper }
}

describe("Query Keys & Hook Invalidations (F1-09 & F2-02)", () => {
  beforeEach(() => {
    useAuthStore.getState().logout()
    vi.clearAllMocks()
  })

  it("tách biệt queryKey giữa useTeacherExamDetailQuery và useExamDetailQuery", async () => {
    const { queryClient, wrapper } = createClientAndWrapper()
    vi.mocked(attemptsApi.getExamDetailApi).mockResolvedValueOnce({
      id: "e1",
      title: "Candidate",
      durationMinutes: 60,
      sections: [],
    })
    vi.mocked(examsApi.getTeacherExamDetailApi).mockResolvedValueOnce({
      id: "e1",
      title: "Teacher",
      durationMinutes: 60,
      status: "draft",
      sections: [],
    })

    const { result: candidateResult } = renderHook(() => useExamDetailQuery("e1"), { wrapper })
    const { result: teacherResult } = renderHook(() => useTeacherExamDetailQuery("e1"), { wrapper })

    await waitFor(() => {
      expect(candidateResult.current.isSuccess).toBe(true)
      expect(teacherResult.current.isSuccess).toBe(true)
    })

    expect(queryClient.getQueryData(queryKeys.exams.detail("e1"))).toMatchObject({ title: "Candidate" })
    expect(queryClient.getQueryData(queryKeys.exams.teacherDetail("e1"))).toMatchObject({ title: "Teacher" })
  })

  it("các mutation đề thi invalidate exams.all, teacherDetail, practice.all, collections.all", async () => {
    const { queryClient, wrapper } = createClientAndWrapper()
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries")

    vi.mocked(examsApi.updateExamApi).mockResolvedValueOnce({ id: "e1", message: "ok" })
    vi.mocked(examsApi.publishExamApi).mockResolvedValueOnce({ id: "e1", status: "published" })
    vi.mocked(examsApi.deleteExamApi).mockResolvedValueOnce({
      message: "ok",
      deletedAssignments: 0,
      deletedAttempts: 0,
    })
    vi.mocked(practiceApi.updateExamResourcesApi).mockResolvedValueOnce({ id: "e1", message: "ok" })
    vi.mocked(practiceApi.updateExamCurriculumApi).mockResolvedValueOnce({ id: "e1", message: "ok" })

    const updateHook = renderHook(() => useUpdateExamMutation("e1"), { wrapper })
    await act(async () => {
      await updateHook.result.current.mutateAsync({ title: "Updated" })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.exams.teacherDetail("e1") })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.practice.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.collections.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.materialsSummary() })

    invalidateSpy.mockClear()
    const publishHook = renderHook(() => usePublishExamMutation("e1"), { wrapper })
    await act(async () => {
      await publishHook.result.current.mutateAsync()
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.practice.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.collections.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.materialsSummary() })

    invalidateSpy.mockClear()
    const deleteHook = renderHook(() => useDeleteExamMutation(), { wrapper })
    await act(async () => {
      await deleteHook.result.current.mutateAsync({ id: "e1" })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.collections.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.materialsSummary() })

    invalidateSpy.mockClear()
    const resourcesHook = renderHook(() => useUpdateExamResourcesMutation(), { wrapper })
    await act(async () => {
      await resourcesHook.result.current.mutateAsync({
        examId: "e1",
        payload: { solutionNotes: "note" },
      })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.exams.teacherDetail("e1") })

    invalidateSpy.mockClear()
    const curriculumHook = renderHook(() => useUpdateExamCurriculumMutation(), { wrapper })
    await act(async () => {
      await curriculumHook.result.current.mutateAsync({
        examId: "e1",
        payload: { collectionName: "Cam 19" },
      })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.collections.all })
  })

  it("useLoginMutation và useRegisterMutation xóa cache queryClient khi đăng nhập thành công", async () => {
    const { queryClient, wrapper } = createClientAndWrapper()
    queryClient.setQueryData(["stale-user-data"], { ok: true })
    const clearSpy = vi.spyOn(queryClient, "clear")

    vi.mocked(authApi.loginApi).mockResolvedValueOnce({
      accessToken: "tok-1",
      user: {
        id: "u1",
        email: "u1@test.com",
        fullName: "U1",
        role: "student",
        status: "active",
      },
    })

    const loginHook = renderHook(() => useLoginMutation(), { wrapper })
    await act(async () => {
      await loginHook.result.current.mutateAsync({ email: "u1@test.com", password: "secret" })
    })
    expect(clearSpy).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData(["stale-user-data"])).toBeUndefined()

    clearSpy.mockClear()
    vi.mocked(authApi.registerApi).mockResolvedValueOnce({
      accessToken: "tok-2",
      pendingApproval: false,
      user: {
        id: "u2",
        email: "u2@test.com",
        fullName: "U2",
        role: "student",
        status: "active",
      },
    })

    const registerHook = renderHook(() => useRegisterMutation(), { wrapper })
    await act(async () => {
      await registerHook.result.current.mutateAsync({
        fullName: "U2",
        email: "u2@test.com",
        password: "password123",
      })
    })
    expect(clearSpy).toHaveBeenCalledTimes(1)
  })

  it("useGradeWritingMutation và useSubmitAttemptMutation invalidate đủ cache liên quan", async () => {
    const { queryClient, wrapper } = createClientAndWrapper()
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries")

    vi.mocked(gradingApi.gradeWritingApi).mockResolvedValueOnce({
      id: "rev-1",
      attemptId: "att-1",
      overallWritingScore: 7.0,
      attemptOverallBand: 7.0,
    })

    const gradeHook = renderHook(() => useGradeWritingMutation(), { wrapper })
    await act(async () => {
      await gradeHook.result.current.mutateAsync({
        attemptId: "att-1",
        task1: { score: 7.0 },
      })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.grading.pendingAll })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.grading.detail("att-1") })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.attempts.submissionsAll })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.attempts.review("att-1") })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.analytics.all })

    invalidateSpy.mockClear()
    vi.mocked(attemptsApi.submitAttemptApi).mockResolvedValueOnce({
      attemptId: "att-2",
      status: "submitted",
      submittedAt: "2026-11-25T00:00:00.000Z",
      scores: { overallBand: 7.0 },
    })

    const submitHook = renderHook(() => useSubmitAttemptMutation(), { wrapper })
    await act(async () => {
      await submitHook.result.current.mutateAsync("att-2")
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.analytics.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.attempts.all })
  })

  it("useLogoutMutation gọi logoutApi, xóa store + queryClient và điều hướng về /login", async () => {
    const { queryClient, wrapper } = createClientAndWrapper()
    useAuthStore.getState().setAuth(
      {
        id: "u1",
        email: "u1@test.com",
        fullName: "U1",
        role: "student",
        status: "active",
      },
      "tok-logout"
    )
    queryClient.setQueryData(["stale-session-data"], { ok: true })
    const clearSpy = vi.spyOn(queryClient, "clear")
    vi.mocked(authApi.logoutApi).mockResolvedValueOnce(undefined)

    const logoutHook = renderHook(() => useLogoutMutation(), { wrapper })
    await act(async () => {
      await logoutHook.result.current.mutateAsync()
    })

    expect(authApi.logoutApi).toHaveBeenCalledTimes(1)
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
    expect(useAuthStore.getState().user).toBeNull()
    expect(useAuthStore.getState().accessToken).toBeNull()
    expect(clearSpy).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData(["stale-session-data"])).toBeUndefined()
    expect(mockReplace).toHaveBeenCalledWith("/login")
  })

  it("các mutation câu hỏi, bộ đề và media invalidate queryKeys.dashboard.materialsSummary()", async () => {
    const { queryClient, wrapper } = createClientAndWrapper()
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries")

    vi.mocked(questionsApi.createQuestionApi).mockResolvedValueOnce({
      id: "q1",
    } as Awaited<ReturnType<typeof questionsApi.createQuestionApi>>)
    vi.mocked(questionsApi.updateQuestionApi).mockResolvedValueOnce({ id: "q1", message: "ok" })
    vi.mocked(questionsApi.deleteQuestionApi).mockResolvedValueOnce("ok")

    const createQuestionHook = renderHook(() => useCreateQuestionMutation(), { wrapper })
    await act(async () => {
      await createQuestionHook.result.current.mutateAsync({
        skill: "reading",
        part: 1,
        groupType: "multiple_choice_single",
        instructions: "Read",
        config: {},
        questions: [],
      })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.questions.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.materialsSummary() })

    invalidateSpy.mockClear()
    const updateQuestionHook = renderHook(() => useUpdateQuestionMutation("q1"), { wrapper })
    await act(async () => {
      await updateQuestionHook.result.current.mutateAsync({ instructions: "Updated" })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.questions.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.materialsSummary() })

    invalidateSpy.mockClear()
    const deleteQuestionHook = renderHook(() => useDeleteQuestionMutation(), { wrapper })
    await act(async () => {
      await deleteQuestionHook.result.current.mutateAsync("q1")
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.questions.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.materialsSummary() })

    vi.mocked(collectionsApi.createCollectionApi).mockResolvedValueOnce({
      _id: "c1",
      name: "Cam 20",
      orderIndex: 1,
      examCount: 0,
      readingCount: 0,
      listeningCount: 0,
      writingCount: 0,
      createdAt: "2026-11-27T00:00:00.000Z",
      updatedAt: "2026-11-27T00:00:00.000Z",
    })
    vi.mocked(collectionsApi.deleteCollectionApi).mockResolvedValueOnce({ id: "c1", message: "ok" })

    invalidateSpy.mockClear()
    const createCollectionHook = renderHook(() => useCreateCollectionMutation(), { wrapper })
    await act(async () => {
      await createCollectionHook.result.current.mutateAsync({ name: "Cam 20" })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.collections.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.materialsSummary() })

    invalidateSpy.mockClear()
    const deleteCollectionHook = renderHook(() => useDeleteCollectionMutation(), { wrapper })
    await act(async () => {
      await deleteCollectionHook.result.current.mutateAsync("c1")
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.collections.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.materialsSummary() })

    vi.mocked(mediaApi.confirmMediaApi).mockResolvedValueOnce({ id: "m1", status: "confirmed" })
    vi.mocked(mediaApi.deleteMediaApi).mockResolvedValueOnce("ok")

    invalidateSpy.mockClear()
    const confirmMediaHook = renderHook(() => useConfirmMediaMutation(), { wrapper })
    await act(async () => {
      await confirmMediaHook.result.current.mutateAsync("m1")
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.media.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.materialsSummary() })

    invalidateSpy.mockClear()
    const deleteMediaHook = renderHook(() => useDeleteMediaMutation(), { wrapper })
    await act(async () => {
      await deleteMediaHook.result.current.mutateAsync("m1")
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.media.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.materialsSummary() })
  })

  it("các mutation người dùng trong use-admin.ts invalidate queryKeys.users.all và queryKeys.dashboard.admin()", async () => {
    const { queryClient, wrapper } = createClientAndWrapper()
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries")

    const mockUser = {
      id: "u-new",
      email: "gv@test.com",
      fullName: "Giáo viên",
      role: "teacher" as const,
      status: "active" as const,
    }
    vi.mocked(usersApi.createUserApi).mockResolvedValueOnce(mockUser)
    vi.mocked(usersApi.approveUserApi).mockResolvedValueOnce(mockUser)
    vi.mocked(usersApi.rejectUserApi).mockResolvedValueOnce({ ...mockUser, status: "rejected" })
    vi.mocked(usersApi.updateUserStatusApi).mockResolvedValueOnce({ ...mockUser, status: "suspended" })
    vi.mocked(usersApi.deleteUserApi).mockResolvedValueOnce("Đã xoá")

    const createHook = renderHook(() => useCreateUserMutation(), { wrapper })
    await act(async () => {
      await createHook.result.current.mutateAsync({
        email: "gv@test.com",
        password: "password123",
        fullName: "Giáo viên",
      })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.users.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.admin() })

    invalidateSpy.mockClear()
    const approveHook = renderHook(() => useApproveUserMutation(), { wrapper })
    await act(async () => {
      await approveHook.result.current.mutateAsync({ id: "u-new", accountTier: "free" })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.users.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.admin() })

    invalidateSpy.mockClear()
    const rejectHook = renderHook(() => useRejectUserMutation(), { wrapper })
    await act(async () => {
      await rejectHook.result.current.mutateAsync({ id: "u-new", reason: "Không hợp lệ" })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.users.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.admin() })

    invalidateSpy.mockClear()
    const statusHook = renderHook(() => useUpdateUserStatusMutation(), { wrapper })
    await act(async () => {
      await statusHook.result.current.mutateAsync({ id: "u-new", status: "suspended" })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.users.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.admin() })

    invalidateSpy.mockClear()
    const deleteHook = renderHook(() => useDeleteUserMutation(), { wrapper })
    await act(async () => {
      await deleteHook.result.current.mutateAsync("u-new")
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.users.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.admin() })
  })

  it("useAdminDashboardQuery tải dữ liệu và lưu dưới queryKeys.dashboard.admin()", async () => {
    const { queryClient, wrapper } = createClientAndWrapper()
    const stats = {
      totalClasses: 4,
      totalStudents: 80,
      pendingGradingCount: 2,
      averageScore: 6.5,
      recentSubmissions: [],
      totalUsers: 92,
      pendingUsersCount: 3,
      activeUsersCount: 88,
      teachersCount: 10,
      studentsCount: 80,
      suspiciousAttemptsCount: 1,
    }
    vi.mocked(dashboardApi.getAdminDashboardApi).mockResolvedValueOnce(stats)

    const { result } = renderHook(() => useAdminDashboardQuery(), { wrapper })

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true)
    })

    expect(queryClient.getQueryData(queryKeys.dashboard.admin())).toEqual(stats)
  })

  it("useRejectUserMutation và useDeleteUserMutation trong use-students.ts invalidate queryKeys.dashboard.admin()", async () => {
    const { queryClient, wrapper } = createClientAndWrapper()
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries")

    const mockUser = {
      id: "u-stu",
      email: "stu@test.com",
      fullName: "Học sinh",
      role: "student" as const,
      status: "active" as const,
    }
    vi.mocked(usersApi.rejectUserApi).mockResolvedValueOnce({ ...mockUser, status: "rejected" })
    vi.mocked(usersApi.deleteUserApi).mockResolvedValueOnce("Đã xoá")

    const rejectHook = renderHook(() => useRejectStudentUserMutation(), { wrapper })
    await act(async () => {
      await rejectHook.result.current.mutateAsync({ id: "u-stu", reason: "Không hợp lệ" })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["users"] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.admin() })

    invalidateSpy.mockClear()
    const deleteHook = renderHook(() => useDeleteStudentUserMutation(), { wrapper })
    await act(async () => {
      await deleteHook.result.current.mutateAsync("u-stu")
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["users"] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.classes.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.teacher() })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.admin() })
  })
})
