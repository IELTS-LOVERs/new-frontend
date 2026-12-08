"use client"

import * as React from "react"
import { QueryClientContext, useMutation, useQueryClient } from "@tanstack/react-query"
import { IconMessageCircle, IconRefresh } from "@tabler/icons-react"
import { MessageCircle } from "kubai-icons-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { DiscussionComposer } from "@/features/discussions/components/discussion-composer"
import { DiscussionItem } from "@/features/discussions/components/discussion-item"
import { PinnedExplanations } from "@/features/discussions/components/pinned-explanations"
import { useReportDiscussionMutation } from "@/features/discussions/hooks/use-discussions"
import {
  useCourseLessonDiscussionsInfiniteQuery,
  useCreateCourseLessonDiscussionMutation,
} from "@/hooks/use-courses"
import {
  deleteDiscussionApi,
  hideDiscussionApi,
  pinDiscussionApi,
  restoreDiscussionApi,
  toggleDiscussionVoteApi,
  unpinDiscussionApi,
  updateDiscussionApi,
} from "@/lib/api/discussions"
import { formatApiError } from "@/lib/api/error-messages"
import type { DiscussionSortMode, UpdateDiscussionPayload } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"

export interface CourseLessonQaProps {
  slug: string
  lessonId: string
  className?: string
}

export function CourseLessonQa(props: CourseLessonQaProps) {
  const queryClient = React.useContext(QueryClientContext)
  if (!queryClient || !props.slug || !props.lessonId) {
    return null
  }
  return <CourseLessonQaInner {...props} />
}

function CourseLessonQaInner({ slug, lessonId, className }: CourseLessonQaProps) {
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const [sort, setSort] = React.useState<DiscussionSortMode>("top")

  const isGrader =
    user?.role === "teacher" && user.teacherProfile?.mode === "grader"
  const isStaffFull =
    user?.role === "admin" || (user?.role === "teacher" && !isGrader)
  const allowRootComposer = isAuthenticated && !isGrader

  const listQuery = useCourseLessonDiscussionsInfiniteQuery(
    slug,
    lessonId,
    sort,
    isAuthenticated
  )

  const invalidateDiscussions = React.useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: ["courses", "lessonDiscussions", slug, lessonId],
    })
  }, [queryClient, slug, lessonId])

  const createMutation = useCreateCourseLessonDiscussionMutation(slug, lessonId)

  const updateMutation = useMutation({
    mutationFn: ({
      commentId,
      payload,
    }: {
      commentId: string
      payload: UpdateDiscussionPayload
    }) => updateDiscussionApi(commentId, payload),
    onSuccess: () => {
      toast.success("Đã cập nhật bình luận")
      invalidateDiscussions()
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể chỉnh sửa bình luận."))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (commentId: string) => deleteDiscussionApi(commentId),
    onSuccess: () => {
      toast.success("Đã xóa bình luận")
      invalidateDiscussions()
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể xóa bình luận."))
    },
  })

  const voteMutation = useMutation({
    mutationFn: (commentId: string) => toggleDiscussionVoteApi(commentId),
    onSuccess: () => {
      invalidateDiscussions()
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể đánh dấu hữu ích."))
    },
  })

  const pinMutation = useMutation({
    mutationFn: (commentId: string) => pinDiscussionApi(commentId),
    onSuccess: () => {
      toast.success("Đã ghim câu trả lời")
      invalidateDiscussions()
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể ghim bình luận."))
    },
  })

  const unpinMutation = useMutation({
    mutationFn: (commentId: string) => unpinDiscussionApi(commentId),
    onSuccess: () => {
      toast.success("Đã bỏ ghim câu trả lời")
      invalidateDiscussions()
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể bỏ ghim bình luận."))
    },
  })

  const hideMutation = useMutation({
    mutationFn: ({ commentId, reason }: { commentId: string; reason: string }) =>
      hideDiscussionApi(commentId, reason),
    onSuccess: () => {
      toast.success("Đã ẩn bình luận")
      invalidateDiscussions()
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể ẩn bình luận."))
    },
  })

  const restoreMutation = useMutation({
    mutationFn: (commentId: string) => restoreDiscussionApi(commentId),
    onSuccess: () => {
      toast.success("Đã khôi phục bình luận")
      invalidateDiscussions()
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể khôi phục bình luận."))
    },
  })

  const reportMutation = useReportDiscussionMutation()

  const firstPage = listQuery.data?.pages[0]
  const totalCount = firstPage?.totalCount ?? 0
  const pinned = firstPage?.pinned ?? []
  const items = listQuery.data?.pages.flatMap((page) => page.items) ?? []

  const isPendingAction =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending ||
    pinMutation.isPending ||
    unpinMutation.isPending ||
    hideMutation.isPending ||
    restoreMutation.isPending

  return (
    <Card className={className} data-slot="course-lesson-qa">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <IconMessageCircle className="size-4 text-primary" aria-hidden />
          <CardTitle className="font-heading text-sm font-semibold sm:text-base">
            Hỏi đáp dưới bài học
            {!listQuery.isLoading && isAuthenticated && (
              <span className="ml-1.5 font-mono text-xs font-normal text-muted-foreground tabular-nums">
                ({totalCount})
              </span>
            )}
          </CardTitle>
        </div>

        {!listQuery.isLoading && !listQuery.isError && isAuthenticated && (
          <Select
            value={sort}
            onValueChange={(value) => {
              if (value === "top" || value === "new") setSort(value)
            }}
          >
            <SelectTrigger aria-label="Sắp xếp hỏi đáp" size="sm" className="w-36 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="top">Hữu ích nhất</SelectItem>
              <SelectItem value="new">Mới nhất</SelectItem>
            </SelectContent>
          </Select>
        )}
      </CardHeader>

      <CardContent className="flex flex-col gap-5 pt-5">
        {!isAuthenticated ? (
          <p className="text-xs text-muted-foreground">
            Vui lòng đăng nhập để xem và đặt câu hỏi dưới bài học.
          </p>
        ) : listQuery.isLoading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
        ) : listQuery.isError ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-bg-subtle/50 p-5 text-center">
            <p className="text-xs text-muted-foreground">
              {formatApiError(listQuery.error, "Không tải được danh sách hỏi đáp.")}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void listQuery.refetch()}
            >
              <IconRefresh data-icon="inline-start" aria-hidden />
              <span>Thử lại</span>
            </Button>
          </div>
        ) : (
          <>
            {allowRootComposer && (
              <DiscussionComposer
                mode="root"
                allowRichText={isStaffFull}
                questionCount={0}
                isPending={createMutation.isPending}
                onSubmit={async (data) => {
                  await createMutation.mutateAsync({
                    body: data.body,
                    ...(data.bodyDoc ? { bodyDoc: data.bodyDoc } : {}),
                    ...(data.isSpoiler !== undefined ? { isSpoiler: data.isSpoiler } : {}),
                  })
                }}
              />
            )}

            <PinnedExplanations
              pinned={pinned}
              currentUserId={user?.id ?? null}
              allowReply
              allowRichText={isStaffFull}
              isPendingAction={isPendingAction}
              onToggleVote={(commentId) => void voteMutation.mutateAsync(commentId)}
              onReplySubmit={async (payload) => {
                await createMutation.mutateAsync(payload)
              }}
              onEditSubmit={async (commentId, payload) => {
                await updateMutation.mutateAsync({ commentId, payload })
              }}
              onDelete={(commentId) => void deleteMutation.mutateAsync(commentId)}
              onPin={(commentId) => void pinMutation.mutateAsync(commentId)}
              onUnpin={(commentId) => void unpinMutation.mutateAsync(commentId)}
              onHide={(commentId, reason) =>
                void hideMutation.mutateAsync({ commentId, reason })
              }
              onRestore={(commentId) => void restoreMutation.mutateAsync(commentId)}
              onReport={(commentId) => void reportMutation.mutateAsync(commentId)}
            />

            {pinned.length === 0 && items.length === 0 ? (
              <Empty className="border border-dashed border-border bg-surface/60 px-6 py-10">
                <EmptyHeader>
                  <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
                    <MessageCircle aria-hidden />
                  </EmptyMedia>
                  <EmptyTitle className="font-heading text-sm font-semibold text-foreground">
                    Chưa có câu hỏi nào dưới bài học này
                  </EmptyTitle>
                  <EmptyDescription className="text-xs">
                    Hãy đặt câu hỏi về bài giảng, từ vựng hoặc bài tập thực hành để giảng viên giải đáp.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex flex-col gap-3">
                {items.map((comment) => (
                  <DiscussionItem
                    key={comment.id}
                    comment={comment}
                    currentUserId={user?.id ?? null}
                    allowReply
                    allowRichText={isStaffFull}
                    isPendingAction={isPendingAction}
                    onToggleVote={(commentId) => void voteMutation.mutateAsync(commentId)}
                    onReplySubmit={async (payload) => {
                      await createMutation.mutateAsync(payload)
                    }}
                    onEditSubmit={async (commentId, payload) => {
                      await updateMutation.mutateAsync({ commentId, payload })
                    }}
                    onDelete={(commentId) => void deleteMutation.mutateAsync(commentId)}
                    onPin={(commentId) => void pinMutation.mutateAsync(commentId)}
                    onUnpin={(commentId) => void unpinMutation.mutateAsync(commentId)}
                    onHide={(commentId, reason) =>
                      void hideMutation.mutateAsync({ commentId, reason })
                    }
                    onRestore={(commentId) => void restoreMutation.mutateAsync(commentId)}
                    onReport={(commentId) => void reportMutation.mutateAsync(commentId)}
                  />
                ))}
              </div>
            )}

            {listQuery.hasNextPage && (
              <div className="flex justify-center pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void listQuery.fetchNextPage()}
                  isLoading={listQuery.isFetchingNextPage}
                >
                  Xem thêm câu hỏi
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
