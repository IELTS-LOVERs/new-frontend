"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  listNotificationsApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
  type ListNotificationsParams,
} from "@/lib/api/notifications"
import { queryKeys } from "@/lib/api/query-keys"
import { useAuthStore } from "@/stores/auth.store"

export const NOTIFICATION_POLL_INTERVAL_MS = 45_000

export function useNotificationsQuery(
  params: ListNotificationsParams = { limit: 20 },
  enabled = true
) {
  const accessToken = useAuthStore((s) => s.accessToken)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const canFetch = enabled && Boolean(accessToken) && isAuthenticated

  return useQuery({
    queryKey: queryKeys.notifications.list(params),
    queryFn: () => listNotificationsApi(params),
    enabled: canFetch,
    staleTime: 20_000,
    refetchInterval: () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return false
      }
      return NOTIFICATION_POLL_INTERVAL_MS
    },
    refetchOnWindowFocus: true,
  })
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => markNotificationReadApi(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
  })
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => markAllNotificationsReadApi(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
  })
}
