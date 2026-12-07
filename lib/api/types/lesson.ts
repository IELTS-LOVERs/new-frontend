import type { RichDoc } from "./common"
import type {
  CandidateQuestionGroup,
  IExamPostSubmissionResources,
  IPracticeFlow,
  VocabularyPartOfSpeech,
} from "./exam"
import type { LessonStepKey } from "@/features/lesson-flow/lib/lesson-steps"

export type { LessonStepKey }

export interface SerializedLessonCard {
  id: string
  _id: string
  word: string
  phonetic?: string
  partOfSpeech?: VocabularyPartOfSpeech
  meaning: string
  meaningEn?: string
  contextSentence?: string
  examples?: string[]
  synonyms?: string[]
  antonyms?: string[]
  audioMediaId?: string
  imageMediaId?: string
  audioUrl?: string
  imageUrl?: string
}

export interface LessonLastCheckDto {
  correct: number
  total: number
  checkedAt: string
}

export interface LessonProgressDto {
  currentStep: LessonStepKey
  completedSteps: LessonStepKey[]
  dictation: {
    answers: Record<string, string>
    lastCheck?: LessonLastCheckDto
  }
  postVocabulary: {
    answers: Record<string, string>
    lastCheck?: LessonLastCheckDto
    summaryText: string
    summaryUsedCardIds: string[]
  }
  completedAt: string | null
}

export interface PreLessonResponse {
  steps: LessonStepKey[]
  practiceFlow: IPracticeFlow
  preVocabulary: {
    introDoc: RichDoc | null
    introText: string | null
    introImageUrl: string | null
    richMedia: Record<string, string>
    cards: SerializedLessonCard[]
    warmupGroups: CandidateQuestionGroup[]
  }
}

export interface CheckWarmupLessonPayload {
  answers: Array<{
    questionId: string
    value: string
  }>
}

export interface WarmupCheckResultItem {
  questionId: string
  isCorrect: boolean
  acceptedAnswers: string[]
}

export interface CheckWarmupLessonResponse {
  results: WarmupCheckResultItem[]
  correct: number
  total: number
}

export interface LessonAudioTrack {
  sectionId: string
  part: number
  title: string
  url: string
  introEndSeconds: number | null
}

export interface LessonAudioDto {
  kind: "shared" | "section"
  url: string
  introEndSeconds: number | null
  tracks?: LessonAudioTrack[]
}

export interface CandidateDictationSegment {
  id: string
  sectionId: string
  order: number
  speaker: string | null
  startSec: number
  endSec: number
  clozeText: string
  blankKeys: string[]
}

export interface CandidateImageMatchingItem {
  id: string
  cardId: string | null
  imageMediaId: string
  imageUrl: string | null
}

export interface CandidatePostVocabulary {
  cards: SerializedLessonCard[]
  imageMatching: {
    showWordBank: boolean
    wordBank?: string[]
    items: CandidateImageMatchingItem[]
  } | null
  miniReading: {
    passageDoc: RichDoc | null
    passageText: string | null
    questionGroups: CandidateQuestionGroup[]
  } | null
  exerciseGroups: CandidateQuestionGroup[] | null
  summaryWriting: {
    promptDoc: RichDoc | null
    promptText: string
    minWords: number
    maxWords: number
    outlineHints: string[]
    targetCardIds: string[]
  } | null
}

export interface AttemptLessonResponse {
  steps: LessonStepKey[]
  currentStep: LessonStepKey
  progress: LessonProgressDto
  resourcesLocked: boolean
  audio: LessonAudioDto | null
  dictation: {
    segments: CandidateDictationSegment[]
  } | null
  postVocabulary: CandidatePostVocabulary | null
  resources: IExamPostSubmissionResources | null
  richMedia: Record<string, string>
}

export interface UpdateLessonProgressPayload {
  currentStep?: LessonStepKey
  completedStep?: LessonStepKey
  dictationAnswers?: Record<string, string>
  postVocabularyAnswers?: Record<string, string>
  summaryText?: string
  summaryUsedCardIds?: string[]
}

export interface UpdateLessonProgressResponse {
  progress: LessonProgressDto
}

export interface CheckAttemptLessonPayload {
  step: "dictation" | "post_vocabulary"
  answers: Record<string, string>
}

export interface LessonCheckResultItem {
  key: string
  isCorrect: boolean
  acceptedAnswers: string[]
}

export interface CheckAttemptLessonResponse {
  results: LessonCheckResultItem[]
  correct: number
  total: number
}
