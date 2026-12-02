"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { queryKeys } from "@/lib/api/query-keys"
import { addStudentToClassApi } from "@/lib/api/classes"
import {
  acknowledgeWarningApi,
  approveUserApi,
  deleteStudentWarningApi,
  deleteUserApi,
  getMyWarningsApi,
  getRegisteredStudentsApi,
  getStudentWarningsApi,
  issueStudentWarningApi,
  rejectUserApi,
  updateStudentTrackingApi,
  updateUserStatusApi,
  updateUserTierApi,
  type IssueWarningPayload,
  type ListStudentsParams,
  type UpdateStudentTrackingPayload,
} from "@/lib/api/users"
import type { AccountTier, UserStatus } from "@/lib/api/types"

/** Key riêng cho danh sách học sinh đã đăng ký (tách khỏi key admin `users`). */
export const registeredStudentsKey = (params: ListStudentsParams = {}) =>
  ["users", "students", params] as const

export const studentWarningsKey = (studentId: string) =>
  ["users", "warnings", studentId] as const

export const myWarningsKey = ["users", "me", "warnings"] as const

export function useRegisteredStudentsQuery(
  params: ListStudentsParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: registeredStudentsKey(params),
    queryFn: () => getRegisteredStudentsApi(params),
    enabled,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  })
}

export function useApproveUserMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, accountTier }: { id: string; accountTier?: AccountTier }) =>
      approveUserApi(id, accountTier),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] })
      queryClient.invalidateQueries({ queryKey: queryKeys.classes.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
    },
  })
}

export function useRejectUserMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      rejectUserApi(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.admin() })
    },
  })
}

export function useUpdateUserTierMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, accountTier }: { id: string; accountTier: AccountTier }) =>
      updateUserTierApi(id, accountTier),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] })
    },
  })
}

export function useUpdateStudentStatusMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: UserStatus }) =>
      updateUserStatusApi(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] })
    },
  })
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteUserApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] })
      queryClient.invalidateQueries({ queryKey: queryKeys.classes.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.admin() })
    },
  })
}

export function useStudentWarningsQuery(studentId: string, enabled = true) {
  return useQuery({
    queryKey: studentWarningsKey(studentId),
    queryFn: () => getStudentWarningsApi(studentId),
    enabled: enabled && !!studentId,
    staleTime: 15_000,
  })
}

export function useIssueStudentWarningMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      studentId,
      payload,
    }: {
      studentId: string
      payload: IssueWarningPayload
    }) => issueStudentWarningApi(studentId, payload),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: studentWarningsKey(vars.studentId) })
      queryClient.invalidateQueries({ queryKey: ["users"] })
    },
  })
}

export function useDeleteStudentWarningMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      studentId,
      warningId,
    }: {
      studentId: string
      warningId: string
    }) => deleteStudentWarningApi(studentId, warningId),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: studentWarningsKey(vars.studentId) })
      queryClient.invalidateQueries({ queryKey: ["users"] })
    },
  })
}

export function useMyWarningsQuery(enabled = true) {
  return useQuery({
    queryKey: myWarningsKey,
    queryFn: getMyWarningsApi,
    enabled,
    staleTime: 30_000,
  })
}

export function useAcknowledgeWarningMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (warningId: string) => acknowledgeWarningApi(warningId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: myWarningsKey })
    },
  })
}

/**
 * Thêm một học sinh vào lớp bất kỳ (classId nằm trong biến mutation) — dùng cho
 * thao tác thêm hàng loạt từ danh sách học sinh đã đăng ký.
 *
 * Chỉ đánh dấu dữ liệu lớp là "cũ" (không refetch ngay) để thêm 20 bạn liên tiếp
 * không kéo theo 20 lần tải lại; trang gọi refetch một lần sau khi thêm xong.
 */
export function useAddStudentsToClassMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ classId, email }: { classId: string; email: string }) =>
      addStudentToClassApi(classId, email),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.classes.all,
        refetchType: "none",
      })
      queryClient.invalidateQueries({
        queryKey: queryKeys.dashboard.teacher(),
        refetchType: "none",
      })
    },
  })
}

export function useUpdateStudentTrackingMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      studentId,
      payload,
    }: {
      studentId: string
      payload: UpdateStudentTrackingPayload
    }) => updateStudentTrackingApi(studentId, payload),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["users"] })
      queryClient.invalidateQueries({ queryKey: queryKeys.classes.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.studentProgress(vars.studentId) })
      queryClient.invalidateQueries({ queryKey: ["analytics"] })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
    },
  })
}
