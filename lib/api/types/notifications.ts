export type InAppNotificationType =
  | "grading_done"
  | "ai_done"
  | "billing_paid"
  | "assignment_new"
  | "course_enrolled"
  | "system"

export interface InAppNotification {
  id: string
  type: InAppNotificationType
  title: string
  body: string
  linkUrl?: string
  isRead: boolean
  readAt?: string | null
  metadata?: Record<string, unknown>
  createdAt: string
}

export interface NotificationsListResponse {
  items: InAppNotification[]
  unreadCount: number
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}
