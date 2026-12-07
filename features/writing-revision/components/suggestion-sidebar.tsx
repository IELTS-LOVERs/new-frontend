"use client"

import * as React from "react"
import {
  IconArrowBackUp,
  IconCheck,
  IconMessage,
  IconSparkles,
  IconX,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  AI_WRITING_ERROR_CATEGORY_LABELS,
  type AiWritingErrorCategory,
  type SuggestDoc,
  type WritingSuggestion,
} from "@/lib/api/types"
import { formatRelative } from "@/lib/format"
import { cn } from "@/lib/utils"

type StatusFilter = "all" | "pending" | "accepted" | "rejected"

export interface SuggestionSidebarProps {
  docJson: SuggestDoc
  suggestions: WritingSuggestion[]
  role: "teacher" | "student"
  readOnly?: boolean
  focusedSid: string | null
  resolvingSid?: string | null
  onFocusSid: (sid: string | null) => void
  onAccept: (sid: string) => void
  onReject: (sid: string) => void
  onReopen?: (sid: string) => void
  onUpdateComment?: (sid: string, comment: string) => void
  className?: string
}

const KIND_LABELS: Record<WritingSuggestion["kind"], string> = {
  insert: "Thêm",
  delete: "Xoá",
  replace: "Thay thế",
}

const STATUS_LABELS: Record<WritingSuggestion["status"], string> = {
  pending: "Chờ duyệt",
  accepted: "Đã chấp nhận",
  rejected: "Đã từ chối",
}

const STATUS_BADGE_VARIANT: Record<
  WritingSuggestion["status"],
  "pending" | "success" | "destructive"
> = {
  pending: "pending",
  accepted: "success",
  rejected: "destructive",
}

function extractSuggestionSnippets(
  docJson: SuggestDoc
): Map<string, { deletedText: string; insertedText: string }> {
  const map = new Map<string, { deletedText: string; insertedText: string }>()
  for (const paragraph of docJson.content ?? []) {
    for (const child of paragraph.content ?? []) {
      if (child.type !== "text") continue
      for (const mark of child.marks ?? []) {
        const sid = typeof mark.attrs?.sid === "string" ? mark.attrs.sid : ""
        if (!sid) continue
        const entry = map.get(sid) ?? { deletedText: "", insertedText: "" }
        if (mark.type === "suggestionDelete") {
          entry.deletedText += child.text
        } else if (mark.type === "suggestionInsert") {
          entry.insertedText += child.text
        }
        map.set(sid, entry)
      }
    }
  }
  return map
}

export function SuggestionSidebar({
  docJson,
  suggestions,
  role,
  readOnly = false,
  focusedSid,
  resolvingSid = null,
  onFocusSid,
  onAccept,
  onReject,
  onReopen,
  onUpdateComment,
  className,
}: SuggestionSidebarProps) {
  const [filter, setFilter] = React.useState<StatusFilter>("all")
  const [commentDrafts, setCommentDrafts] = React.useState<Record<string, string>>({})

  const snippets = React.useMemo(() => extractSuggestionSnippets(docJson), [docJson])

  const counts = React.useMemo(() => {
    let pending = 0
    let accepted = 0
    let rejected = 0
    for (const s of suggestions) {
      if (s.status === "pending") pending += 1
      else if (s.status === "accepted") accepted += 1
      else if (s.status === "rejected") rejected += 1
    }
    return { all: suggestions.length, pending, accepted, rejected }
  }, [suggestions])

  const filtered = React.useMemo(() => {
    if (filter === "all") return suggestions
    return suggestions.filter((s) => s.status === filter)
  }, [suggestions, filter])

  return (
    <div
      data-testid="suggestion-sidebar"
      className={cn("flex flex-col gap-3", className)}
    >
      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Lọc đề xuất sửa">
        {(
          [
            { key: "all", label: `Tất cả (${counts.all})` },
            { key: "pending", label: `Chờ duyệt (${counts.pending})` },
            { key: "accepted", label: `Đã duyệt (${counts.accepted})` },
            { key: "rejected", label: `Từ chối (${counts.rejected})` },
          ] as const
        ).map((tab) => (
          <Button
            key={tab.key}
            type="button"
            variant={filter === tab.key ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(tab.key)}
            className="h-7 px-2.5 text-xs tabular-nums"
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-bg-subtle/40 px-4 py-6 text-center text-xs text-muted-foreground">
          {suggestions.length === 0
            ? role === "teacher"
              ? "Chưa có đề xuất sửa nào. Chuyển sang Chế độ Đề xuất và gõ hoặc bôi đen để sửa bài."
              : "Chưa có đề xuất sửa nào từ giáo viên."
            : "Không có đề xuất sửa nào trong mục lọc này."}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {filtered.map((item) => {
            const snippet = snippets.get(item.sid)
            const isFocused = focusedSid === item.sid
            const isResolving = resolvingSid === item.sid
            const canAct = !readOnly && !isResolving
            const draftVal =
              commentDrafts[item.sid] !== undefined
                ? commentDrafts[item.sid]
                : (item.comment ?? "")

            return (
              <div
                key={item.sid}
                data-testid={`suggestion-card-${item.sid}`}
                onClick={() => onFocusSid(item.sid)}
                className={cn(
                  "flex cursor-pointer flex-col gap-2 rounded-lg border bg-surface p-3 text-xs transition-colors",
                  isFocused
                    ? "border-primary ring-1 ring-primary/25"
                    : "border-border hover:border-border-strong"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                      {KIND_LABELS[item.kind]}
                    </Badge>
                    <Badge
                      variant={STATUS_BADGE_VARIANT[item.status]}
                      className="h-5 px-1.5 text-[10px]"
                    >
                      {STATUS_LABELS[item.status]}
                    </Badge>
                    {item.authorRole === "ai" && (
                      <Badge variant="categoryPurple" className="h-5 gap-1 px-1.5 text-[10px]">
                        <IconSparkles className="size-3" aria-hidden />
                        AI
                      </Badge>
                    )}
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {formatRelative(item.createdAt)}
                  </span>
                </div>

                <div className="text-[11px] font-medium text-text-secondary">
                  {item.authorName}
                  {item.aiErrorCategory
                    ? ` · ${
                        AI_WRITING_ERROR_CATEGORY_LABELS[
                          item.aiErrorCategory as AiWritingErrorCategory
                        ] ?? item.aiErrorCategory
                      }`
                    : ""}
                </div>

                {snippet && (snippet.deletedText || snippet.insertedText) && (
                  <div className="flex flex-wrap items-center gap-1.5 rounded-md bg-bg-subtle px-2.5 py-1.5 font-serif text-xs leading-snug">
                    {snippet.deletedText && (
                      <del className="sg-del">{snippet.deletedText}</del>
                    )}
                    {snippet.insertedText && (
                      <ins className="sg-ins">{snippet.insertedText}</ins>
                    )}
                  </div>
                )}

                {role === "teacher" && onUpdateComment && !readOnly ? (
                  <div
                    className="flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <IconMessage className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    <Input
                      value={draftVal}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({
                          ...prev,
                          [item.sid]: e.target.value,
                        }))
                      }
                      onBlur={() => {
                        if (draftVal.trim() !== (item.comment ?? "").trim()) {
                          onUpdateComment(item.sid, draftVal)
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          onUpdateComment(item.sid, draftVal)
                        }
                      }}
                      placeholder="Thêm ghi chú giải thích cho học viên..."
                      aria-label={`Ghi chú cho đề xuất ${item.sid}`}
                      className="h-7 text-xs"
                    />
                  </div>
                ) : item.comment ? (
                  <p className="rounded-md border border-border bg-bg-subtle/50 px-2.5 py-1.5 leading-relaxed text-text-secondary">
                    {item.comment}
                  </p>
                ) : null}

                <div
                  className="flex flex-wrap items-center gap-1.5 pt-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {item.status === "pending" && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!canAct}
                        onClick={() => onAccept(item.sid)}
                        className="h-7 gap-1 px-2 text-[11px] text-[var(--status-success-foreground)] hover:bg-[var(--status-success-muted)]/40"
                      >
                        <IconCheck className="size-3.5" aria-hidden />
                        Chấp nhận
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!canAct}
                        onClick={() => onReject(item.sid)}
                        className="h-7 gap-1 px-2 text-[11px] text-[var(--status-error-foreground)] hover:bg-[var(--status-error-muted)]/40"
                      >
                        <IconX className="size-3.5" aria-hidden />
                        Từ chối
                      </Button>
                    </>
                  )}
                  {role === "teacher" &&
                    item.status !== "pending" &&
                    onReopen && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!canAct}
                        onClick={() => onReopen(item.sid)}
                        className="h-7 gap-1 px-2 text-[11px]"
                      >
                        <IconArrowBackUp className="size-3.5" aria-hidden />
                        Hoàn tác
                      </Button>
                    )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
