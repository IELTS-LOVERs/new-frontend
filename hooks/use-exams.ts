"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { queryKeys } from "@/lib/api/query-keys"
import {
  getExamsApi,
  createExamApi,
  updateExamApi,
  updateExamMetadataApi,
  deleteExamApi,
  cloneExamApi,
  publishExamApi,
  unpublishExamApi,
  closeExamApi,
  reopenExamApi,
  convertExamToDraftApi,
  getTeacherExamDetailApi,
  type ListExamsParams,
  type CreateExamPayload,
  type UpdateExamMetadataPayload,
} from "@/lib/api/exams"
import { getExamDetailApi } from "@/lib/api/attempts"

export function useExamsQuery(params: ListExamsParams = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.exams.list(params as Record<string, string | number | undefined>),
    queryFn: () => getExamsApi(params),
    enabled,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  })
}

export function useExamDetailQuery(examId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.exams.detail(examId),
    queryFn: () => getExamDetailApi(examId),
    enabled: enabled && !!examId,
    staleTime: 60_000,
  })
}

export function useTeacherExamDetailQuery(examId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.exams.teacherDetail(examId),
    queryFn: () => getTeacherExamDetailApi(examId),
    enabled: enabled && !!examId,
    staleTime: Number.POSITIVE_INFINITY, // Builder là source of truth cho tới khi lưu
  })
}

export function useCreateExamMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateExamPayload) => createExamApi(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
    },
  })
}

export function useUpdateExamMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<CreateExamPayload>) => updateExamApi(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.teacherDetail(id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
    },
  })
}

export function useUpdateExamMetadataMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateExamMetadataPayload) => updateExamMetadataApi(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.teacherDetail(id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
    },
  })
}

export function useDeleteExamMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, force }: { id: string; force?: boolean }) =>
      deleteExamApi(id, { force }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.assignments.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
    },
  })
}

export function useCloneExamMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => cloneExamApi(id),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.teacherDetail(id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
    },
  })
}

export function usePublishExamMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => publishExamApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.teacherDetail(id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
    },
  })
}

export function useUnpublishExamMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => unpublishExamApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.teacherDetail(id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
    },
  })
}

export function useCloseExamMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => closeExamApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.teacherDetail(id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
    },
  })
}

export function useReopenExamMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => reopenExamApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.teacherDetail(id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
    },
  })
}

export function useConvertExamToDraftMutation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => convertExamToDraftApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.teacherDetail(id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
    },
  })
}
