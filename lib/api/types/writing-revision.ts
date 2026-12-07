export type SuggestionKind = "insert" | "delete" | "replace"
export type SuggestionAuthorRole = "teacher" | "admin" | "ai"
export type SuggestionStatus = "pending" | "accepted" | "rejected"
export type SuggestionResolverRole = "teacher" | "admin" | "student"

export interface SuggestMark {
  type: "suggestionInsert" | "suggestionDelete"
  attrs: {
    sid: string
    [key: string]: unknown
  }
}

export interface SuggestTextNode {
  type: "text"
  text: string
  marks?: SuggestMark[]
}

export interface SuggestHardBreakNode {
  type: "hardBreak"
  marks?: SuggestMark[]
}

export type SuggestInlineNode = SuggestTextNode | SuggestHardBreakNode

export interface SuggestParagraphNode {
  type: "paragraph"
  attrs?: Record<string, unknown>
  content?: SuggestInlineNode[]
}

export interface SuggestDoc {
  type: "doc"
  content?: SuggestParagraphNode[]
}

export interface WritingSuggestion {
  sid: string
  kind: SuggestionKind
  authorId: string
  authorRole: SuggestionAuthorRole
  authorName: string
  comment?: string
  status: SuggestionStatus
  createdAt: string
  resolvedBy?: string
  resolvedRole?: SuggestionResolverRole
  resolvedAt?: string
  aiErrorCategory?: string
}

export interface WritingRevision {
  id?: string
  attemptId: string
  questionId: string
  task: 1 | 2
  studentId: string
  baseText: string
  baseHash: string
  docJson: SuggestDoc
  suggestions: WritingSuggestion[]
  version: number
  publishedToStudent: boolean
  createdAt?: string
  updatedAt?: string
}

export interface GetWritingRevisionsResponse {
  task1: WritingRevision | null
  task2: WritingRevision | null
  items: WritingRevision[]
}

export interface UpdateWritingRevisionSuggestionInput {
  sid: string
  kind: SuggestionKind
  authorId?: string
  authorRole?: SuggestionAuthorRole
  authorName?: string
  comment?: string
  status: SuggestionStatus
  createdAt?: string
  resolvedBy?: string
  resolvedRole?: SuggestionResolverRole
  resolvedAt?: string
  aiErrorCategory?: string
}

export interface UpdateWritingRevisionPayload {
  docJson: SuggestDoc | Record<string, unknown>
  suggestions: UpdateWritingRevisionSuggestionInput[]
  baseVersion: number
  publishedToStudent?: boolean
}

export interface ResolveWritingSuggestionPayload {
  sid: string
  action: "accept" | "reject" | "reopen"
}

export interface ResolveWritingSuggestionResponse {
  suggestion: WritingSuggestion
  version: number
  docJson: SuggestDoc
  suggestions: WritingSuggestion[]
}

export interface ImportAiSuggestionsPayload {
  errorIndexes?: number[]
}

export interface ImportAiSuggestionsResponse {
  added: number
  version: number
  docJson: SuggestDoc
  suggestions: WritingSuggestion[]
}
