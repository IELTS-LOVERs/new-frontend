import type { VocabularyPartOfSpeech } from "./exam"

export type SrsQuality = 0 | 1 | 2 | 3 | 4 | 5
export type SrsRatingQuality = 1 | 3 | 4 | 5

export type StoredVocabStatus = "new" | "learning" | "mastered"
export type VocabStatus = StoredVocabStatus | "archived"
export type VocabStatusFilter = VocabStatus | "due"
export type VocabSortMode = "created_desc" | "next_review" | "alpha"

export type VocabularySourceType =
  | "exam_card"
  | "post_resources"
  | "dictionary"
  | "speaking_builder"
  | "writing_collocation"
  | "manual"

export interface VocabularySourceDto {
  type: VocabularySourceType
  examId?: string
  attemptId?: string
  cardId?: string
  at: string
}

export interface VocabularySrsState {
  repetitions: number
  interval: number
  easeFactor: number
  nextReviewAt: string
  lastReviewedAt?: string | null
  lapses: number
}

export interface NextIntervalPreview {
  interval: number
  minutes: number
  nextReviewAt: string
}

export type NextIntervalsMap = Record<SrsRatingQuality, NextIntervalPreview>

export interface VocabularyItemDto {
  id: string
  userId: string
  key: string
  word: string
  ipa?: string
  partOfSpeech?: VocabularyPartOfSpeech
  meaningVi: string
  meaningEn?: string
  examples: string[]
  contextSentence?: string
  synonyms: string[]
  antonyms: string[]
  imageMediaId?: string
  audioMediaId?: string
  imageUrl: string | null
  audioUrl: string | null
  tags: string[]
  note?: string
  sources: VocabularySourceDto[]
  srs: VocabularySrsState
  status: VocabStatus
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface VocabularyStatsDto {
  total: number
  mastered: number
  dueToday: number
  newCount: number
  learning: number
  streakDays: number
}

export interface VocabularyTagItem {
  tag: string
  count: number
}

export interface VocabularyTagsResponse {
  items: VocabularyTagItem[]
}

export interface SaveExamCardVocabularyPayload {
  source: {
    type: "exam_card" | "post_resources"
    examId: string
    cardId: string
    attemptId?: string
  }
  tags?: string[]
  contextSentence?: string
}

export interface SaveFreeformVocabularyPayload {
  word: string
  meaningVi: string
  ipa?: string
  partOfSpeech?: VocabularyPartOfSpeech
  meaningEn?: string
  examples?: string[]
  synonyms?: string[]
  antonyms?: string[]
  contextSentence?: string
  tags?: string[]
  note?: string
  source: {
    type: "dictionary" | "speaking_builder" | "writing_collocation" | "manual"
    examId?: string
    attemptId?: string
  }
}

export type SaveVocabularyPayload =
  | SaveExamCardVocabularyPayload
  | SaveFreeformVocabularyPayload

export interface SaveVocabularyResponse {
  item: VocabularyItemDto
  created: boolean
}

export interface BulkSaveVocabularyPayload {
  source: {
    type: "exam_card" | "post_resources"
    examId: string
    attemptId?: string
  }
  cardIds: string[]
}

export interface BulkSaveVocabularyResponse {
  created: number
  existed: number
}

export interface ListVocabularyParams {
  status?: VocabStatusFilter
  tag?: string
  search?: string
  sort?: VocabSortMode
  page?: number
  limit?: number
}

export interface ListVocabularyResponse {
  items: VocabularyItemDto[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface ExistsVocabularyResponse {
  saved: string[]
}

export interface VocabularyReviewQueueResponse {
  items: VocabularyItemDto[]
  dueRemaining: number
  newRemaining: number
}

export interface ReviewVocabularyPayload {
  quality: SrsRatingQuality
  reviewedAt: string
  clientReviewId: string
}

export interface ReviewVocabularyResponse {
  item: VocabularyItemDto
  nextIntervals: NextIntervalsMap
}

export interface UpdateVocabularyPayload {
  meaningVi?: string
  examples?: string[]
  tags?: string[]
  note?: string | null
  archived?: boolean
}

export interface UpdateVocabularyResponse {
  item: VocabularyItemDto
}

export interface DeleteVocabularyResponse {
  message: string
}
