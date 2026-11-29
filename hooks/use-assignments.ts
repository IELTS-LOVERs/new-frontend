"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { queryKeys } from "@/lib/api/query-keys"
import {
  getMyAssignmentsApi,
  getTeacherAssignmentsApi,
  createAssignmentApi,
  bulkCreateAssignmentsApi,
  getAssignmentDetailApi,
  updateAssignmentApi,
  deleteAssignmentApi,
  getAssignmentProgressApi,
  type BulkCreateAssignmentPayload,
  type CreateAssignmentPayload,
  type ListAssignmentsParams,
  type MyAssignmentsParams,
} from "@/lib/api/assignments"

export function useMyAssignmentsQuery(params: MyAssignmentsParams = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.assignments.my(params),
    queryFn: () => getMyAssignmentsApi(params),
    enabled,
    staleTime: 30_000,
  })
}

export function useTeacherAssignmentsQuery(params: ListAssignmentsParams = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.assignments.teacher(params),
    queryFn: () => getTeacherAssignmentsApi(params),
    enabled,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  })
}

export function useAssignmentDetailQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.assignments.detail(id),
    queryFn: () => getAssignmentDetailApi(id),
    enabled: enabled && !!id,
    staleTime: 30_000,
  })
}

export function useAssignmentProgressQuery(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.assignments.progress(id),
    queryFn: () => getAssignmentProgressApi(id),
    enabled: enabled && !!id,
    staleTime: 30_000,
  })
}

export function useCreateAssignmentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateAssignmentPayload) => createAssignmentApi(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assignments"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

export function useBulkCreateAssignmentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: BulkCreateAssignmentPayload) => bulkCreateAssignmentsApi(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assignments"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}

type UpdateAssignmentPayload = Parameters<typeof updateAssignmentApi>[1]

type UpdateAssignmentInput =
  | (UpdateAssignmentPayload & { id?: string })
  | { id: string; payload: UpdateAssignmentPayload }

export function useUpdateAssignmentMutation(id?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdateAssignmentInput) => {
      let targetId: string | undefined
      let body: UpdateAssignmentPayload

      if ("payload" in input && input.payload !== undefined) {
        targetId = input.id || id
        body = input.payload
      } else {
        const { id: payloadId, ...rest } = input as UpdateAssignmentPayload & { id?: string }
        targetId = payloadId || id
        body = rest
      }

      if (!targetId) {
        throw new Error("Thiếu mã bài tập để cập nhật.")
      }

      return updateAssignmentApi(targetId, body)
    },
    onSuccess: (data, input) => {
      const targetId = data?.id || input.id || id
      if (targetId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.assignments.detail(targetId) })
        queryClient.invalidateQueries({ queryKey: queryKeys.assignments.progress(targetId) })
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.assignments.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all })
    },
  })
}

export function useDeleteAssignmentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteAssignmentApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assignments"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })
}
