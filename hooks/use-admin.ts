"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { queryKeys } from "@/lib/api/query-keys"
import {
  getSuspiciousAttemptsApi,
  getAntiCheatTriageApi,
  triageAttemptApi,
  type AntiCheatTriageParams,
  type TriageAttemptPayload,
} from "@/lib/api/anti-cheat"
import {
  getUsersApi,
  createUserApi,
  approveUserApi,
  rejectUserApi,
  updateUserStatusApi,
  deleteUserApi,
  resetUserPasswordApi,
  revokeUserSessionsApi,
  getTeacherProfileApi,
  updateTeacherProfileApi,
  type ListUsersParams,
  type CreateUserPayload,
} from "@/lib/api/users"
import type {
  AccountTier,
  UpdateTeacherProfilePayload,
  UserStatus,
} from "@/lib/api/types"

export function useSuspiciousAttemptsQuery(limit = 50, enabled = true) {
  return useQuery({
    queryKey: queryKeys.antiCheat.suspicious(limit),
    queryFn: () => getSuspiciousAttemptsApi(limit),
    enabled,
    staleTime: 30_000,
  })
}

export function useAntiCheatTriageQuery(params: AntiCheatTriageParams = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.antiCheat.triage(params),
    queryFn: () => getAntiCheatTriageApi(params),
    enabled,
    staleTime: 30_000,
  })
}

export function useTriageAttemptMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ attemptId, ...review }: TriageAttemptPayload & { attemptId: string }) =>
      triageAttemptApi(attemptId, review),
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.antiCheat.all }),
      client.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
      client.invalidateQueries({ queryKey: queryKeys.analytics.all }),
      client.invalidateQueries({ queryKey: queryKeys.practice.all }),
      client.invalidateQueries({ queryKey: queryKeys.assignments.progressAll }),
    ]),
  })
}

export function useUsersQuery(params: ListUsersParams = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: () => getUsersApi(params),
    enabled,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  })
}

export function useCreateUserMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateUserPayload) => createUserApi(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.admin() })
    },
  })
}

export function useApproveUserMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, accountTier }: { id: string; accountTier?: AccountTier }) =>
      approveUserApi(id, accountTier),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.classes.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.admin() })
    },
  })
}

export function useRejectUserMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      rejectUserApi(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.admin() })
    },
  })
}

export function useUpdateUserStatusMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: UserStatus }) =>
      updateUserStatusApi(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.admin() })
    },
  })
}

export function useDeleteUserMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteUserApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.classes.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.admin() })
    },
  })
}

export function useResetUserPasswordMutation() {
  return useMutation({
    mutationFn: ({ id, newPassword }: { id: string; newPassword: string }) =>
      resetUserPasswordApi(id, newPassword),
  })
}

export function useRevokeUserSessionsMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => revokeUserSessionsApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
    },
  })
}

export function useTeacherProfileQuery(userId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.users.teacherProfile(userId),
    queryFn: () => getTeacherProfileApi(userId),
    enabled: enabled && Boolean(userId),
    staleTime: 30_000,
  })
}

export function useUpdateTeacherProfileMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdateTeacherProfilePayload
    }) => updateTeacherProfileApi(id, payload),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.users.teacherProfile(vars.id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.classes.all })
    },
  })
}

export {
  useUpdateUserTierMutation,
  useStudentWarningsQuery,
  useIssueStudentWarningMutation,
  useDeleteStudentWarningMutation,
} from "./use-students"
export { useAdminDashboardQuery, useApiHealthQuery } from "./use-dashboard"
export { useAttemptEventsQuery } from "./use-attempts"
