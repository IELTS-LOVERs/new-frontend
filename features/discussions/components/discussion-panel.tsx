"use client"

import * as React from "react"
import { QueryClientContext } from "@tanstack/react-query"
import { IconMessageCircle, IconRefresh } from "@tabler/icons-react"
import { MessageCircle, MessageCircleLock } from "kubai-icons-react"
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
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import type { DiscussionSortMode } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"
import {
  useCreateDiscussionMutation,
  useDeleteDiscussionMutation,
  useDiscussionsInfiniteQuery,
  useHideDiscussionMutation,
  usePinDiscussionMutation,
  useReportDiscussionMutation,
  useRestoreDiscussionMutation,
  useToggleDiscussionVoteMutation,
  useUnpinDiscussionMutation,
  useUpdateDiscussionMutation,
} from "../hooks/use-discussions"
import { DiscussionComposer } from "./discussion-composer"
import { DiscussionItem } from "./discussion-item"
import { PinnedExplanations } from "./pinned-explanations"

export interface DiscussionPanelProps {
  examId: string
  questionCount?: number
  className?: string
  compact?: boolean
  lockedPreview?: boolean
}

export function DiscussionPanel(props: DiscussionPanelProps) {
  const queryClient = React.useContext(QueryClientContext)
  if (!queryClient || !props.examId) {
    return null
  }
  return <DiscussionPanelInner {...props} />
}

function getLockedTotalCount(error: unknown, fallback = 0): number {
  if (
    error instanceof ApiError &&
    error.details &&
    typeof error.details === "object" &&
    "totalCount" in error.details &&
    typeof (error.details as { totalCount?: unknown }).totalCount === "number"
  ) {
    return (error.details as { totalCount: number }).totalCount
  }
  return fallback
}

function DiscussionPanelInner({
  examId,
  questionCount = 0,
  className,
  compact = false,
  lockedPreview = false,
}: DiscussionPanelProps) {
  const [sort, setSort] = React.useState<DiscussionSortMode>("top")
  const user = useAuthStore((s) => s.user)

  const isGrader =
    user?.role === "teacher" && user.teacherProfile?.mode === "grader"
  const isStaffFull =
    user?.role === "admin" || (user?.role === "teacher" && !isGrader)
  const allowRootComposer = !isGrader
  const allowRichText = isStaffFull

  const listQuery = useDiscussionsInfiniteQuery(
    examId,
    sort,
    Boolean(examId),
    lockedPreview
  )
  const createMutation = useCreateDiscussionMutation(examId)
  const updateMutation = useUpdateDiscussionMutation(examId)
  const deleteMutation = useDeleteDiscussionMutation(examId)
  const voteMutation = useToggleDiscussionVoteMutation(examId)
  const pinMutation = usePinDiscussionMutation(examId)
  const unpinMutation = useUnpinDiscussionMutation(examId)
  const hideMutation = useHideDiscussionMutation(examId)
  const restoreMutation = useRestoreDiscussionMutation(examId)
  const reportMutation = useReportDiscussionMutation()

  const isNotSupported =
    listQuery.error instanceof ApiError && listQuery.error.status === 404
  if (isNotSupported) {
    return null
  }

  const firstPage = listQuery.data?.pages[0]
  const isLocked =
    (listQuery.error instanceof ApiError &&
      (listQuery.error.code === "DISCUSSION_LOCKED" ||
        (listQuery.error.status === 403 &&
          typeof listQuery.error.details === "object" &&
          listQuery.error.details !== null &&
          "locked" in listQuery.error.details))) ||
    Boolean(firstPage?.locked)

  const lockedTotalCount = isLocked
    ? getLockedTotalCount(listQuery.error, firstPage?.totalCount ?? 0)
    : 0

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
    <Card className={className} data-slot="discussion-panel">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <IconMessageCircle className="size-4 text-primary" aria-hidden />
          <CardTitle className="font-heading text-sm font-bold text-foreground sm:text-base">
            Thảo luận &amp; Lời giải
            {!listQuery.isLoading && !isLocked && (
              <span className="ml-1.5 font-mono text-xs font-normal text-muted-foreground tabular-nums">
                ({totalCount})
              </span>
            )}
          </CardTitle>
        </div>

        {!listQuery.isLoading && !isLocked && !listQuery.isError && (
          <Select
            value={sort}
            onValueChange={(value) => {
              if (value === "top" || value === "new") setSort(value)
            }}
          >
            <SelectTrigger aria-label="Sắp xếp thảo luận" size="sm" className="w-36 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="top">Hữu ích nhất</SelectItem>
              <SelectItem value="new">Mới nhất</SelectItem>
            </SelectContent>
          </Select>
        )}
      </CardHeader>

      <CardContent className={compact ? "flex flex-col gap-4 pt-4" : "flex flex-col gap-5 pt-5"}>
        {listQuery.isLoading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
        ) : isLocked ? (
          <Empty className="border border-dashed border-border bg-bg-subtle/60 px-6 py-8">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
                <MessageCircleLock aria-hidden />
              </EmptyMedia>
              <EmptyTitle className="font-heading text-sm font-semibold text-foreground">
                Thảo luận đang được khóa
              </EmptyTitle>
              <EmptyDescription className="max-w-md text-xs leading-relaxed">
                {`Nộp bài (và được công bố kết quả) để xem ${lockedTotalCount} thảo luận và lời giải được ghim`}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : listQuery.isError ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-bg-subtle/50 p-5 text-center">
            <p className="text-xs text-muted-foreground">
              {formatApiError(listQuery.error, "Không tải được danh sách thảo luận.")}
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
                allowRichText={allowRichText}
                questionCount={questionCount}
                isPending={createMutation.isPending}
                onSubmit={async (data) => {
                  await createMutation.mutateAsync({
                    examId,
                    body: data.body,
                    ...(data.bodyDoc ? { bodyDoc: data.bodyDoc } : {}),
                    ...(data.questionNumber !== undefined && data.questionNumber !== null
                      ? { questionNumber: data.questionNumber }
                      : {}),
                    ...(data.isSpoiler !== undefined ? { isSpoiler: data.isSpoiler } : {}),
                  })
                }}
              />
            )}

            <PinnedExplanations
              pinned={pinned}
              currentUserId={user?.id ?? null}
              allowReply
              allowRichText={allowRichText}
              isPendingAction={isPendingAction}
              onToggleVote={(commentId) => void voteMutation.mutateAsync(commentId)}
              onReplySubmit={async (payload) => {
                await createMutation.mutateAsync({ examId, ...payload })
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
                    Chưa có thảo luận — hãy là người đầu tiên đặt câu hỏi
                  </EmptyTitle>
                  <EmptyDescription className="text-xs">
                    Đặt câu hỏi về đáp án, từ vựng hoặc chia sẻ mẹo làm bài với mọi người.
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
                    allowRichText={allowRichText}
                    isPendingAction={isPendingAction}
                    onToggleVote={(commentId) => void voteMutation.mutateAsync(commentId)}
                    onReplySubmit={async (payload) => {
                      await createMutation.mutateAsync({ examId, ...payload })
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
                  Xem thêm thảo luận
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
