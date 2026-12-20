"use client"

import * as React from "react"
import {
  IconChevronDown,
  IconEye,
  IconEyeOff,
  IconMessageReply,
  IconPin,
  IconThumbUp,
  IconThumbUpFilled,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { RichDocView } from "@/features/rich-text/render"
import { formatApiError } from "@/lib/api/error-messages"
import { formatRelative } from "@/lib/format"
import type { CommentDto, CreateDiscussionPayload, UpdateDiscussionPayload } from "@/lib/api/types"
import { cn } from "@/lib/utils"
import { loadMoreDiscussionReplies } from "../hooks/use-discussions"
import { DiscussionComposer } from "./discussion-composer"
import { ModerationMenu } from "./moderation-menu"

export interface DiscussionItemProps {
  comment: CommentDto
  currentUserId?: string | null
  allowReply?: boolean
  allowRichText?: boolean
  isReply?: boolean
  isPendingAction?: boolean
  onToggleVote: (commentId: string) => Promise<void> | void
  onReplySubmit: (payload: Omit<CreateDiscussionPayload, "examId">) => Promise<void>
  onEditSubmit: (commentId: string, payload: UpdateDiscussionPayload) => Promise<void>
  onDelete: (commentId: string) => Promise<void> | void
  onPin: (commentId: string) => Promise<void> | void
  onUnpin: (commentId: string) => Promise<void> | void
  onHide: (commentId: string, reason: string) => Promise<void> | void
  onRestore: (commentId: string) => Promise<void> | void
  onReport: (commentId: string) => Promise<void> | void
  onOpenReply?: (target: CommentDto) => void
  isPinnedCard?: boolean
}

function RoleBadge({ role }: { role: CommentDto["author"]["role"] }) {
  if (role === "teacher") {
    return (
      <Badge className="border-transparent bg-[var(--cat-blue)] text-[var(--cat-blue-foreground)]">
        Giáo viên
      </Badge>
    )
  }
  if (role === "admin") {
    return (
      <Badge className="border-transparent bg-[var(--cat-gray)] text-[var(--cat-gray-foreground)]">
        Quản trị
      </Badge>
    )
  }
  return null
}

export function DiscussionItem({
  comment,
  currentUserId,
  allowReply = true,
  allowRichText = false,
  isReply = false,
  isPendingAction = false,
  onToggleVote,
  onReplySubmit,
  onEditSubmit,
  onDelete,
  onPin,
  onUnpin,
  onHide,
  onRestore,
  onReport,
  onOpenReply,
  isPinnedCard = false,
}: DiscussionItemProps) {
  const [isEditing, setIsEditing] = React.useState(false)
  const [spoilerRevealed, setSpoilerRevealed] = React.useState(false)
  const [replyTarget, setReplyTarget] = React.useState<CommentDto | null>(null)
  const [extraReplies, setExtraReplies] = React.useState<CommentDto[]>([])
  const [repliesCursor, setRepliesCursor] = React.useState<string | null>(null)
  const [hasLoadedReplies, setHasLoadedReplies] = React.useState(false)
  const [isLoadingReplies, setIsLoadingReplies] = React.useState(false)

  const isOwnComment = Boolean(currentUserId && comment.author.id === currentUserId)
  const isDeleted = comment.status === "deleted"
  const isHidden = comment.status === "hidden"
  const isStaffAuthor =
    comment.author.role === "teacher" || comment.author.role === "admin"
  const shouldRenderRichDoc = Boolean(
    comment.bodyDoc &&
      isStaffAuthor &&
      !isDeleted &&
      (!isHidden || comment.canModerate)
  )

  const displayedReplies = React.useMemo(() => {
    const base = hasLoadedReplies ? extraReplies : (comment.replies ?? [])
    return base
  }, [hasLoadedReplies, extraReplies, comment.replies])

  const remainingRepliesCount = Math.max(
    0,
    (comment.replyCount ?? 0) - displayedReplies.length
  )
  const showLoadMoreReplies =
    !isReply &&
    (hasLoadedReplies ? Boolean(repliesCursor) : remainingRepliesCount > 0)

  const handleLoadMoreReplies = async () => {
    if (isLoadingReplies) return
    setIsLoadingReplies(true)
    try {
      const res = await loadMoreDiscussionReplies(
        comment.id,
        hasLoadedReplies ? (repliesCursor ?? undefined) : undefined
      )
      setExtraReplies((prev) => {
        const base = hasLoadedReplies ? prev : (comment.replies ?? [])
        const seen = new Set(base.map((item) => item.id))
        const merged = [...base]
        for (const item of res.items) {
          if (!seen.has(item.id)) {
            seen.add(item.id)
            merged.push(item)
          }
        }
        return merged
      })
      setRepliesCursor(res.nextCursor)
      setHasLoadedReplies(true)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tải thêm phản hồi."))
    } finally {
      setIsLoadingReplies(false)
    }
  }

  const handleStartReply = (target: CommentDto) => {
    if (isReply && onOpenReply) {
      onOpenReply(target)
      return
    }
    setReplyTarget(target)
  }

  const handleReplySubmit = async (data: {
    body: string
    bodyDoc?: CommentDto["bodyDoc"] | null
  }) => {
    if (!replyTarget) return
    const isReplyingToNested = replyTarget.rootId !== null
    const created = await onReplySubmit({
      body: data.body,
      ...(data.bodyDoc ? { bodyDoc: data.bodyDoc } : {}),
      rootId: comment.id,
      replyToUserId: isReplyingToNested ? replyTarget.author.id : replyTarget.author.id,
    })
    void created
    setReplyTarget(null)
    if (hasLoadedReplies) {
      // Refresh loaded replies so new reply appears immediately
      try {
        const res = await loadMoreDiscussionReplies(comment.id)
        setExtraReplies(res.items)
        setRepliesCursor(res.nextCursor)
      } catch {
        // Fallback: query invalidation still updates root replies
      }
    }
  }

  const authorName = comment.author.fullName?.trim() || "Tài khoản đã xóa"
  const showSpoilerGate =
    comment.isSpoiler && !spoilerRevealed && comment.status === "visible"

  return (
    <article
      data-slot={isReply ? "discussion-reply-item" : "discussion-item"}
      className={cn(
        "flex flex-col gap-2.5",
        !isReply && !isPinnedCard && "rounded-lg border border-border bg-surface p-4",
        isReply && "border-l-2 border-border pl-3.5 pt-2"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <UserAvatar
            fullName={authorName}
            avatarUrl={comment.author.avatarUrl}
            size={isReply ? "xs" : "sm"}
          />
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-foreground">
              {authorName}
            </span>
            <RoleBadge role={comment.author.role} />
            {comment.isPinned && !isPinnedCard && (
              <Badge variant="outline" className="gap-1 border-[var(--brand-accent)]/40 text-[var(--brand-accent)]">
                <IconPin className="size-3" aria-hidden />
                <span>Đã ghim</span>
              </Badge>
            )}
            {comment.questionNumber !== undefined && (
              <Badge variant="secondary" className="font-mono text-[11px] tabular-nums">
                Câu {comment.questionNumber}
              </Badge>
            )}
            {isHidden && (
              <Badge variant="warning" className="gap-1">
                <IconEyeOff className="size-3" aria-hidden />
                <span>Đã ẩn</span>
              </Badge>
            )}
            <span className="text-xs text-muted-foreground">
              · {formatRelative(comment.createdAt)}
            </span>
            {comment.editedAt && (
              <span className="text-[11px] text-muted-foreground">(đã chỉnh sửa)</span>
            )}
          </div>
        </div>

        <ModerationMenu
          comment={comment}
          isOwnComment={isOwnComment}
          isPending={isPendingAction}
          onStartEdit={() => setIsEditing(true)}
          onDelete={() => onDelete(comment.id)}
          onPin={() => onPin(comment.id)}
          onUnpin={() => onUnpin(comment.id)}
          onHide={(reason) => onHide(comment.id, reason)}
          onRestore={() => onRestore(comment.id)}
          onReport={() => onReport(comment.id)}
        />
      </div>

      {isHidden && comment.canModerate && comment.moderationReason && (
        <p className="rounded-md bg-[var(--warning-bg)] px-2.5 py-1.5 text-xs text-[var(--warning)]">
          Lý do ẩn: {comment.moderationReason}
        </p>
      )}

      {isEditing ? (
        <DiscussionComposer
          mode="edit"
          allowRichText={allowRichText}
          initialBody={comment.body}
          initialBodyDoc={comment.bodyDoc ?? null}
          isPending={isPendingAction}
          onCancel={() => setIsEditing(false)}
          onSubmit={async (data) => {
            await onEditSubmit(comment.id, {
              body: data.body,
              ...(allowRichText ? { bodyDoc: data.bodyDoc ?? null } : {}),
            })
            setIsEditing(false)
          }}
        />
      ) : showSpoilerGate ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed border-border bg-bg-subtle px-3 py-2">
          <span className="text-xs text-muted-foreground">
            Nội dung có thể lộ đáp án.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSpoilerRevealed(true)}
          >
            <IconEye data-icon="inline-start" aria-hidden />
            <span>Hiện nội dung</span>
          </Button>
        </div>
      ) : (
        <div className="min-w-0">
          {shouldRenderRichDoc ? (
            <RichDocView doc={comment.bodyDoc} className="text-sm text-foreground" />
          ) : (
            <p
              className={cn(
                "whitespace-pre-wrap break-words text-sm leading-relaxed",
                isDeleted || (isHidden && !comment.canModerate)
                  ? "italic text-muted-foreground"
                  : "text-foreground"
              )}
            >
              {comment.body}
            </p>
          )}
        </div>
      )}

      {!isDeleted && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <Button
            type="button"
            variant={comment.upvotedByMe ? "secondary" : "ghost"}
            size="sm"
            disabled={isOwnComment || comment.status !== "visible" || isPendingAction}
            title={
              isOwnComment
                ? "Bạn không thể tự đánh dấu hữu ích cho bình luận của mình"
                : undefined
            }
            onClick={() => {
              if (isOwnComment) return
              void onToggleVote(comment.id)
            }}
            className={cn(
              "h-7 gap-1.5 px-2 text-xs",
              comment.upvotedByMe && "text-primary font-semibold"
            )}
          >
            {comment.upvotedByMe ? (
              <IconThumbUpFilled className="size-3.5" aria-hidden />
            ) : (
              <IconThumbUp className="size-3.5" aria-hidden />
            )}
            <span>Hữu ích</span>
            <span className="font-mono tabular-nums">({comment.upvoteCount})</span>
          </Button>

          {allowReply && comment.status === "visible" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleStartReply(comment)}
              className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <IconMessageReply className="size-3.5" aria-hidden />
              <span>Trả lời</span>
            </Button>
          )}
        </div>
      )}

      {!isReply && displayedReplies.length > 0 && (
        <div className="mt-1 flex flex-col gap-2.5">
          {displayedReplies.map((reply) => (
            <DiscussionItem
              key={reply.id}
              comment={reply}
              currentUserId={currentUserId}
              allowReply={allowReply}
              allowRichText={allowRichText}
              isReply
              isPendingAction={isPendingAction}
              onToggleVote={onToggleVote}
              onReplySubmit={onReplySubmit}
              onEditSubmit={onEditSubmit}
              onDelete={onDelete}
              onPin={onPin}
              onUnpin={onUnpin}
              onHide={onHide}
              onRestore={onRestore}
              onReport={onReport}
              onOpenReply={(nestedTarget) => setReplyTarget(nestedTarget)}
            />
          ))}
        </div>
      )}

      {showLoadMoreReplies && (
        <div className="pl-3.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void handleLoadMoreReplies()}
            isLoading={isLoadingReplies}
            className="h-7 px-2 text-xs text-primary"
          >
            <IconChevronDown data-icon="inline-start" aria-hidden />
            <span>
              {hasLoadedReplies
                ? "Xem thêm phản hồi"
                : `Xem thêm phản hồi (${remainingRepliesCount})`}
            </span>
          </Button>
        </div>
      )}

      {!isReply && replyTarget && (
        <div className="mt-1 pl-3.5">
          <DiscussionComposer
            key={replyTarget.id}
            mode="reply"
            allowRichText={allowRichText}
            replyToName={replyTarget.author.fullName || "Tài khoản đã xóa"}
            initialBody={
              replyTarget.rootId !== null
                ? `@${replyTarget.author.fullName || "Tài khoản đã xóa"} `
                : ""
            }
            isPending={isPendingAction}
            onCancel={() => setReplyTarget(null)}
            onSubmit={handleReplySubmit}
          />
        </div>
      )}
    </article>
  )
}
