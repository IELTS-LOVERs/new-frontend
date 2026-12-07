"use client"

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query"
import { toast } from "sonner"
import { ApiError } from "@/lib/api/client"
import {
  createDiscussionApi,
  deleteDiscussionApi,
  getDiscussionRepliesApi,
  hideDiscussionApi,
  listDiscussionsApi,
  pinDiscussionApi,
  reportDiscussionApi,
  restoreDiscussionApi,
  toggleDiscussionVoteApi,
  unpinDiscussionApi,
  updateDiscussionApi,
} from "@/lib/api/discussions"
import { formatApiError } from "@/lib/api/error-messages"
import { queryKeys } from "@/lib/api/query-keys"
import type {
  CommentDto,
  CreateDiscussionPayload,
  DiscussionListResponse,
  DiscussionSortMode,
  UpdateDiscussionPayload,
} from "@/lib/api/types"

export function useDiscussionsInfiniteQuery(
  examId: string,
  sort: DiscussionSortMode,
  enabled = true,
  lockedPreview = false
) {
  return useInfiniteQuery({
    queryKey: [
      ...queryKeys.discussions.list(examId, sort),
      ...(lockedPreview ? ["lockedPreview"] : []),
    ],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      listDiscussionsApi({
        examId,
        sort,
        cursor: pageParam,
        limit: 20,
        ...(lockedPreview ? { lockedPreview: true } : {}),
      }),
    getNextPageParam: (lastPage) => lastPage?.nextCursor ?? undefined,
    enabled: enabled && Boolean(examId),
    staleTime: 30_000,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status > 0 && error.status < 500) {
        return false
      }
      return failureCount < 1
    },
  })
}

export async function loadMoreDiscussionReplies(
  commentId: string,
  cursor?: string
) {
  return getDiscussionRepliesApi(commentId, cursor, 20)
}

function updateCommentInList(
  comments: CommentDto[],
  targetId: string,
  updater: (c: CommentDto) => CommentDto
): CommentDto[] {
  return comments.map((comment) => {
    const nextComment = comment.id === targetId ? updater(comment) : comment
    if (!nextComment.replies || nextComment.replies.length === 0) {
      return nextComment
    }
    return {
      ...nextComment,
      replies: updateCommentInList(nextComment.replies, targetId, updater),
    }
  })
}

export function useCreateDiscussionMutation(examId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateDiscussionPayload) => createDiscussionApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["discussions", "list", examId],
      })
    },
    onError: (err) => {
      if (
        err instanceof ApiError &&
        (err.status === 429 || err.code === "TOO_MANY_REQUESTS")
      ) {
        toast.error("Bạn đăng quá nhanh, thử lại sau ít phút")
        return
      }
      toast.error(formatApiError(err, "Không thể đăng bình luận."))
    },
  })
}

export function useUpdateDiscussionMutation(examId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      commentId,
      payload,
    }: {
      commentId: string
      payload: UpdateDiscussionPayload
    }) => updateDiscussionApi(commentId, payload),
    onSuccess: () => {
      toast.success("Đã cập nhật bình luận")
      void queryClient.invalidateQueries({
        queryKey: ["discussions", "list", examId],
      })
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể chỉnh sửa bình luận."))
    },
  })
}

export function useDeleteDiscussionMutation(examId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (commentId: string) => deleteDiscussionApi(commentId),
    onSuccess: () => {
      toast.success("Đã xóa bình luận")
      void queryClient.invalidateQueries({
        queryKey: ["discussions", "list", examId],
      })
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể xóa bình luận."))
    },
  })
}

export function useToggleDiscussionVoteMutation(examId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (commentId: string) => toggleDiscussionVoteApi(commentId),
    onMutate: async (commentId) => {
      await queryClient.cancelQueries({
        queryKey: ["discussions", "list", examId],
      })
      const snapshots = queryClient.getQueriesData<
        InfiniteData<DiscussionListResponse>
      >({
        queryKey: ["discussions", "list", examId],
      })

      for (const [key, data] of snapshots) {
        if (!data) continue
        const applyToggle = (c: CommentDto): CommentDto => {
          const nextUpvoted = !c.upvotedByMe
          return {
            ...c,
            upvotedByMe: nextUpvoted,
            upvoteCount: Math.max(0, c.upvoteCount + (nextUpvoted ? 1 : -1)),
          }
        }
        queryClient.setQueryData<InfiniteData<DiscussionListResponse>>(key, {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            pinned: updateCommentInList(page.pinned, commentId, applyToggle),
            items: updateCommentInList(page.items, commentId, applyToggle),
          })),
        })
      }

      return { snapshots }
    },
    onError: (err, _commentId, context) => {
      if (context?.snapshots) {
        for (const [key, data] of context.snapshots) {
          queryClient.setQueryData(key, data)
        }
      }
      toast.error(formatApiError(err, "Không thể đánh dấu hữu ích."))
    },
    onSuccess: (result, commentId) => {
      const snapshots = queryClient.getQueriesData<
        InfiniteData<DiscussionListResponse>
      >({
        queryKey: ["discussions", "list", examId],
      })
      for (const [key, data] of snapshots) {
        if (!data) continue
        const applyServer = (c: CommentDto): CommentDto => ({
          ...c,
          upvotedByMe: result.upvoted,
          upvoteCount: result.upvoteCount,
        })
        queryClient.setQueryData<InfiniteData<DiscussionListResponse>>(key, {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            pinned: updateCommentInList(page.pinned, commentId, applyServer),
            items: updateCommentInList(page.items, commentId, applyServer),
          })),
        })
      }
    },
  })
}

export function usePinDiscussionMutation(examId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (commentId: string) => pinDiscussionApi(commentId),
    onSuccess: () => {
      toast.success("Đã ghim lời giải")
      void queryClient.invalidateQueries({
        queryKey: ["discussions", "list", examId],
      })
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể ghim bình luận."))
    },
  })
}

export function useUnpinDiscussionMutation(examId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (commentId: string) => unpinDiscussionApi(commentId),
    onSuccess: () => {
      toast.success("Đã bỏ ghim lời giải")
      void queryClient.invalidateQueries({
        queryKey: ["discussions", "list", examId],
      })
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể bỏ ghim bình luận."))
    },
  })
}

export function useHideDiscussionMutation(examId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ commentId, reason }: { commentId: string; reason: string }) =>
      hideDiscussionApi(commentId, reason),
    onSuccess: () => {
      toast.success("Đã ẩn bình luận")
      void queryClient.invalidateQueries({
        queryKey: ["discussions", "list", examId],
      })
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể ẩn bình luận."))
    },
  })
}

export function useRestoreDiscussionMutation(examId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (commentId: string) => restoreDiscussionApi(commentId),
    onSuccess: () => {
      toast.success("Đã khôi phục bình luận")
      void queryClient.invalidateQueries({
        queryKey: ["discussions", "list", examId],
      })
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể khôi phục bình luận."))
    },
  })
}

export function useReportDiscussionMutation() {
  return useMutation({
    mutationFn: (commentId: string) => reportDiscussionApi(commentId),
    onSuccess: () => {
      toast.success("Đã gửi báo cáo bình luận")
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể báo cáo bình luận."))
    },
  })
}
