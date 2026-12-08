import { apiClient } from "./client"
import type { InAppNotification, NotificationsListResponse } from "./types/notifications"

export interface ListNotificationsParams {
  page?: number
  limit?: number
  unreadOnly?: boolean
}

interface NotificationsMeta {
  page?: number
  limit?: number
  total?: number
  totalPages?: number
  unreadCount?: number
}

export async function listNotificationsApi(
  params: ListNotificationsParams = {}
): Promise<NotificationsListResponse> {
  const search = new URLSearchParams()
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  if (params.unreadOnly) search.set("unreadOnly", "true")
  const qs = search.toString()
  const { data, meta } = await apiClient<InAppNotification[]>(
    `/api/notifications${qs ? `?${qs}` : ""}`
  )
  const m = (meta ?? {}) as NotificationsMeta
  return {
    items: data ?? [],
    unreadCount: typeof m.unreadCount === "number" ? m.unreadCount : 0,
    pagination: {
      page: m.page ?? 1,
      limit: m.limit ?? 20,
      total: m.total ?? (data?.length ?? 0),
      totalPages: m.totalPages ?? 1,
    },
  }
}

export async function markNotificationReadApi(id: string): Promise<InAppNotification> {
  const { data } = await apiClient<InAppNotification>(
    `/api/notifications/${encodeURIComponent(id)}/read`,
    { method: "PATCH" }
  )
  return data
}

export async function markAllNotificationsReadApi(): Promise<{ updatedCount: number }> {
  const { data } = await apiClient<{ updatedCount: number }>(
    "/api/notifications/read-all",
    { method: "PATCH" }
  )
  return data
}
