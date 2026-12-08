import type { RichDoc, UserRole } from "./common"

export type DiscussionCommentStatus = "visible" | "hidden" | "deleted"
export type DiscussionSortMode = "top" | "new"

export interface CommentAuthorDto {
  id: string
  fullName: string
  role: UserRole
  avatarUrl: string | null
}

export interface CommentDto {
  id: string
  examId?: string
  courseLessonId?: string
  rootId: string | null
  replyToUserId?: string | null
  replyToName?: string | null
  author: CommentAuthorDto
  body: string
  bodyDoc?: RichDoc
  questionNumber?: number
  isSpoiler: boolean
  upvoteCount: number
  upvotedByMe: boolean
  replyCount: number
  reportCount: number
  isPinned: boolean
  status: DiscussionCommentStatus
  moderationReason?: string
  createdAt: string
  editedAt?: string
  replies?: CommentDto[]
  canEdit: boolean
  canDelete: boolean
  canModerate: boolean
}

export interface DiscussionListResponse {
  locked: boolean
  totalCount: number
  pinned: CommentDto[]
  items: CommentDto[]
  nextCursor: string | null
}

export interface DiscussionRepliesResponse {
  items: CommentDto[]
  nextCursor: string | null
}

export interface ListDiscussionsParams {
  examId: string
  sort?: DiscussionSortMode
  cursor?: string
  limit?: number
}

export interface CreateDiscussionPayload {
  examId?: string
  courseLessonId?: string
  body: string
  bodyDoc?: RichDoc | null
  rootId?: string | null
  replyToUserId?: string | null
  questionNumber?: number | null
  isSpoiler?: boolean
}

export interface UpdateDiscussionPayload {
  body: string
  bodyDoc?: RichDoc | null
  questionNumber?: number | null
  isSpoiler?: boolean
}

export interface UnansweredDiscussionItem {
  examTitle: string
  comment: CommentDto
}

export interface UnansweredDiscussionsResponse {
  items: UnansweredDiscussionItem[]
  pagination: {
    page: number
    limit: number
  }
}
