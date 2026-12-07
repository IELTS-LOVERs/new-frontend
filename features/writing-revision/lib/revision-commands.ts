import type { SuggestionResolverRole, WritingSuggestion } from "@/lib/api/types"

export interface SuggestionActor {
  id: string
  role: SuggestionResolverRole
}

export function acceptSuggestion(
  suggestions: readonly WritingSuggestion[],
  sid: string,
  actor: SuggestionActor,
  now: Date = new Date()
): WritingSuggestion[] {
  const resolvedAt = now.toISOString()
  return suggestions.map((item) =>
    item.sid === sid
      ? {
          ...item,
          status: "accepted",
          resolvedBy: actor.id,
          resolvedRole: actor.role,
          resolvedAt,
        }
      : item
  )
}

export function rejectSuggestion(
  suggestions: readonly WritingSuggestion[],
  sid: string,
  actor: SuggestionActor,
  now: Date = new Date()
): WritingSuggestion[] {
  const resolvedAt = now.toISOString()
  return suggestions.map((item) =>
    item.sid === sid
      ? {
          ...item,
          status: "rejected",
          resolvedBy: actor.id,
          resolvedRole: actor.role,
          resolvedAt,
        }
      : item
  )
}

export function reopenSuggestion(
  suggestions: readonly WritingSuggestion[],
  sid: string
): WritingSuggestion[] {
  return suggestions.map((item) => {
    if (item.sid !== sid) return item
    const next: WritingSuggestion = {
      sid: item.sid,
      kind: item.kind,
      authorId: item.authorId,
      authorRole: item.authorRole,
      authorName: item.authorName,
      status: "pending",
      createdAt: item.createdAt,
      ...(item.comment !== undefined ? { comment: item.comment } : {}),
      ...(item.aiErrorCategory !== undefined
        ? { aiErrorCategory: item.aiErrorCategory }
        : {}),
    }
    return next
  })
}

export function acceptAllPendingSuggestions(
  suggestions: readonly WritingSuggestion[],
  actor: SuggestionActor,
  now: Date = new Date()
): WritingSuggestion[] {
  const resolvedAt = now.toISOString()
  return suggestions.map((item) =>
    item.status === "pending"
      ? {
          ...item,
          status: "accepted",
          resolvedBy: actor.id,
          resolvedRole: actor.role,
          resolvedAt,
        }
      : item
  )
}

export function rejectAllPendingSuggestions(
  suggestions: readonly WritingSuggestion[],
  actor: SuggestionActor,
  now: Date = new Date()
): WritingSuggestion[] {
  const resolvedAt = now.toISOString()
  return suggestions.map((item) =>
    item.status === "pending"
      ? {
          ...item,
          status: "rejected",
          resolvedBy: actor.id,
          resolvedRole: actor.role,
          resolvedAt,
        }
      : item
  )
}

export function updateSuggestionComment(
  suggestions: readonly WritingSuggestion[],
  sid: string,
  comment: string
): WritingSuggestion[] {
  const trimmed = comment.trim()
  return suggestions.map((item) => {
    if (item.sid !== sid) return item
    if (!trimmed) {
      const next = { ...item }
      delete next.comment
      return next
    }
    return {
      ...item,
      comment: trimmed,
    }
  })
}
