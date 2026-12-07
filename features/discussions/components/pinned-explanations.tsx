"use client"

import { IconPin } from "@tabler/icons-react"
import type { CommentDto, CreateDiscussionPayload, UpdateDiscussionPayload } from "@/lib/api/types"
import { DiscussionItem } from "./discussion-item"

export interface PinnedExplanationsProps {
  pinned: CommentDto[]
  currentUserId?: string | null
  allowReply?: boolean
  allowRichText?: boolean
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
}

export function PinnedExplanations({
  pinned,
  currentUserId,
  allowReply = true,
  allowRichText = false,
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
}: PinnedExplanationsProps) {
  if (pinned.length === 0) return null

  return (
    <section
      data-testid="pinned-explanations"
      aria-label="Lời giải được ghim"
      className="flex flex-col gap-3 rounded-lg border border-border border-l-4 border-l-[var(--brand-accent)] bg-[var(--brand-accent-soft)]/35 p-4"
    >
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
        <IconPin className="size-4 shrink-0" aria-hidden />
        <span>Lời giải được ghim</span>
      </div>

      <div className="flex flex-col divide-y divide-border/70">
        {pinned.map((comment) => (
          <div key={comment.id} className="pt-3 first:pt-0">
            <DiscussionItem
              comment={comment}
              currentUserId={currentUserId}
              allowReply={allowReply}
              allowRichText={allowRichText}
              isPendingAction={isPendingAction}
              isPinnedCard
              onToggleVote={onToggleVote}
              onReplySubmit={onReplySubmit}
              onEditSubmit={onEditSubmit}
              onDelete={onDelete}
              onPin={onPin}
              onUnpin={onUnpin}
              onHide={onHide}
              onRestore={onRestore}
              onReport={onReport}
            />
          </div>
        ))}
      </div>
    </section>
  )
}
