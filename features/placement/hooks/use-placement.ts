"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  createTeacherPlacementInvitationsApi,
  getCurrentPlacementApi,
  getPlacementResultApi,
  listPlacementExamsApi,
  listTeacherPlacementInvitationsApi,
  startPlacementApi,
  updateTeacherPlacementInvitationApi,
} from "@/lib/api/placement"
import { queryKeys } from "@/lib/api/query-keys"
import type {
  CreatePlacementInvitationsPayload,
  ListPlacementInvitationsParams,
  StartPlacementPayload,
  UpdatePlacementInvitationPayload,
} from "@/lib/api/types"

export function useCurrentPlacementQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.placement.current(),
    queryFn: getCurrentPlacementApi,
    enabled,
    staleTime: 30_000,
  })
}

export function usePlacementResultQuery(attemptId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.placement.result(attemptId),
    queryFn: () => getPlacementResultApi(attemptId),
    enabled: enabled && Boolean(attemptId),
    retry: false,
  })
}

export function useStartPlacementMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: StartPlacementPayload) => startPlacementApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.placement.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me })
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.student() })
    },
  })
}

export function usePlacementExamsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.teacherPlacement.exams(),
    queryFn: listPlacementExamsApi,
    enabled,
    staleTime: 60_000,
  })
}

export function useTeacherPlacementInvitationsQuery(
  params: ListPlacementInvitationsParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.teacherPlacement.invitations(params),
    queryFn: () => listTeacherPlacementInvitationsApi(params),
    enabled,
    staleTime: 20_000,
    placeholderData: (prev) => prev,
  })
}

export function useCreatePlacementInvitationsMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreatePlacementInvitationsPayload) =>
      createTeacherPlacementInvitationsApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.teacherPlacement.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.classes.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
    },
  })
}

export function useUpdatePlacementInvitationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: UpdatePlacementInvitationPayload
    }) => updateTeacherPlacementInvitationApi(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.teacherPlacement.all })
    },
  })
}
