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
import * as authApi from "@/lib/api/auth"
import * as examsApi from "@/lib/api/exams"
import * as attemptsApi from "@/lib/api/attempts"
import * as gradingApi from "@/lib/api/grading"
import * as practiceApi from "@/lib/api/practice"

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

    invalidateSpy.mockClear()
    const publishHook = renderHook(() => usePublishExamMutation("e1"), { wrapper })
    await act(async () => {
      await publishHook.result.current.mutateAsync()
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.practice.all })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.collections.all })

    invalidateSpy.mockClear()
    const deleteHook = renderHook(() => useDeleteExamMutation(), { wrapper })
    await act(async () => {
      await deleteHook.result.current.mutateAsync({ id: "e1" })
    })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: queryKeys.collections.all })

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
})
