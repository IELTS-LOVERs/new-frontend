import type { MediaItem, RichDoc, SkillType } from "./common"

export type ExamKind = "practice" | "mock"
export type ExamDifficulty = "foundation" | "intermediate" | "advanced"

export interface ExamMetadata {
  difficulty?: ExamDifficulty
  targetBandRange?: { min: number; max: number }
}

export type ExamScoringMode = "band" | "raw"
export type BandConversionMode = "auto" | "custom"
export type ReadingTrainingType = "academic" | "general"

export interface BandThreshold {
  minRaw: number
  band: number
}

export interface BandConversion {
  mode: BandConversionMode
  readingType: ReadingTrainingType
  listeningThresholds?: BandThreshold[]
  readingThresholds?: BandThreshold[]
}

export interface IExamCurriculum {
  collectionName?: string | null
  testNumber?: number | null
  part?: number | null
  orderIndex?: number | null
}

export const VOCABULARY_PART_OF_SPEECH = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "phrase",
  "phrasal_verb",
  "idiom",
  "preposition",
  "conjunction",
  "other",
] as const

export type VocabularyPartOfSpeech = (typeof VOCABULARY_PART_OF_SPEECH)[number]

export interface IExamVocabularyItem {
  _id?: string
  word: string
  phonetic?: string
  partOfSpeech?: VocabularyPartOfSpeech | null
  meaning: string
  meaningEn?: string
  contextSentence?: string
  examples?: string[]
  synonyms?: string[]
  antonyms?: string[]
  audioMediaId?: string | null
  audioUrl?: string | null
  imageMediaId?: string | null
  imageUrl?: string | null
}

export type VocabularyCard = IExamVocabularyItem

export interface IPracticeFlow {
  swapStep3And4?: boolean
  listeningIntroEndSeconds?: number | null
}

export interface IDictationBlank {
  key: string
  acceptedAnswers: string[]
}

export interface IDictationSegment {
  _id?: string
  sectionId: string
  order: number
  speaker?: string | null
  startSec: number
  endSec: number
  clozeText: string
  blanks: IDictationBlank[]
}

export interface IImageMatchingItem {
  _id?: string
  cardId?: string | null
  imageMediaId: string
  imageUrl?: string | null
  acceptedAnswers: string[]
}

export interface IMiniReading {
  passageDoc?: RichDoc | null
  passageText?: string | null
  questionGroups: QuestionGroup[]
}

export interface ISummaryWritingTask {
  promptDoc?: RichDoc | null
  promptText: string
  minWords: number
  maxWords: number
  outlineHints: string[]
  targetCardIds: string[]
}

export interface ILessonPreVocabulary {
  introDoc?: RichDoc | null
  introText?: string | null
  introImageMediaId?: string | null
  introImageUrl?: string | null
  cards: IExamVocabularyItem[]
  warmupGroups?: QuestionGroup[] | null
}

export interface ILessonPostVocabulary {
  imageMatching?: {
    showWordBank: boolean
    items: IImageMatchingItem[]
  } | null
  miniReading?: IMiniReading | null
  exerciseGroups?: QuestionGroup[] | null
  summaryWriting?: ISummaryWritingTask | null
}

export interface ILessonContent {
  preVocabulary?: ILessonPreVocabulary | null
  dictation?: {
    segments: IDictationSegment[]
  } | null
  postVocabulary?: ILessonPostVocabulary | null
  writingSupport?: IWritingSupport | null
}

export interface IExamPostSubmissionResources {
  solutionVideoUrl?: string | null
  solutionDocumentUrl?: string | null
  solutionDocumentMediaId?: string | null
  solutionDocumentMeta?: MediaItem | null
  solutionNotes?: string | null
  solutionNotesDoc?: RichDoc | null
  vocabularyItems?: IExamVocabularyItem[]
}

export type QuestionGroupType =
  | "multiple_choice_single"
  | "multiple_choice_multiple"
  | "true_false_not_given"
  | "yes_no_not_given"
  | "matching_headings"
  | "matching_information"
  | "matching_features"
  | "matching_sentence_endings"
  | "sentence_completion"
  | "note_completion"
  | "table_completion"
  | "summary_completion"
  | "summary_completion_options"
  | "form_completion"
  | "flow_chart_completion"
  | "map_labelling"
  | "diagram_labelling"
  | "short_answer"
  | "writing_task_1"
  | "writing_task_2"
  | "speaking_part_1"
  | "speaking_part_2"
  | "speaking_part_3"

export interface SpeakingSentenceTiming {
  start: number
  end: number
}

export interface SpeakingSupportBuilder {
  directAnswer?: string | null
  reason?: string | null
  example?: string | null
  conclusion?: string | null
}

export interface SpeakingSupport {
  sampleAnswerText?: string | null
  sampleAnswerDoc?: RichDoc | null
  sampleAnswerAudioMediaId?: string | null
  sampleAnswerAudioUrl?: string | null
  sampleSentenceTimings?: SpeakingSentenceTiming[] | null
  builder?: SpeakingSupportBuilder | null
  suggestedVocabulary?: string[] | null
}

export interface QuestionItem {
  id: string
  questionNumber: number
  prompt: string
  promptDoc?: RichDoc | null
  acceptedAnswers?: string[]
  points?: number
  explanation?: string | null
  explanationDoc?: RichDoc | null
  mediaIds?: string[]
  media?: MediaItem[]
  speakingSupport?: SpeakingSupport | null
}

export type WritingTask1Type = "dynamic" | "static" | "maps" | "process" | "rare"
export type WritingTask2Type = "opinion" | "discussion" | "two_part_questions"
export type WritingTaskType = WritingTask1Type | WritingTask2Type

export type SampleVisibility = "after_submit" | "during_practice" | "hidden"

export interface IWritingDiscipline {
  blockClipboard?: boolean
  timeLimitMinutes?: number
}

export interface IWritingCollocation {
  _id?: string
  id?: string
  phrase: string
  meaningVi?: string
  example?: string
  topic?: string
}

export interface IWritingSupport {
  collocations: IWritingCollocation[]
  outlineTips?: {
    task1?: string[]
    task2?: string[]
  }
}

export interface QuestionGroupConfig {
  options?: Array<{ id: string; text: string }>
  maxSelections?: number
  headingsPool?: Array<{ id: string; text: string }>
  paragraphLabels?: string[]
  featuresPool?: Array<{ id: string; text: string }>
  endingsPool?: Array<{ id: string; text: string }>
  allowReuse?: boolean
  template?: string
  templateDoc?: RichDoc | null
  maxWords?: number
  allowNumbers?: boolean
  wordLimitText?: string
  optionsPool?: Array<{ id: string; text: string }>
  /** #14: when false, a summary answer can only be chosen once. */
  allowChangeAnswer?: boolean
  imageMediaId?: string
  labels?: Array<{ id: string; label: string; xPercent?: number; yPercent?: number }>
  minWords?: number
  writingTaskType?: WritingTaskType | null
  sampleAnswer?: string
  sampleAnswerDoc?: RichDoc | null
  sampleAnswerImageMediaId?: string | null
  sampleAnswerImageUrl?: string | null
  sampleVisibility?: SampleVisibility
  bandDescriptors?: string
  topics?: Array<{ topicName: string; questions: string[] }>
  cueCard?: string
  bulletPoints?: string[]
  prepTimeSeconds?: number | null
  speakTimeSeconds?: number | null
  answerTimeSeconds?: number | null
  introAudioMediaId?: string | null
  introAudioUrl?: string | null
  questions?: string[]
  [key: string]: unknown
}

export interface QuestionGroup {
  id: string
  groupType: QuestionGroupType
  instructions: string
  /** Rich-text JSON for the group instructions. */
  instructionsDoc?: RichDoc | null
  config: QuestionGroupConfig
  /** Resolved group-level image (config.imageMediaId) with a presigned URL. */
  media?: MediaItem[]
  questions: QuestionItem[]
}

export interface BankQuestionItem {
  id: string
  prompt: string
  promptDoc?: RichDoc | null
  acceptedAnswers?: string[]
  points?: number
  explanation?: string | null
  explanationDoc?: RichDoc | null
  mediaIds?: string[]
  media?: MediaItem[]
}

export interface BankQuestionGroup {
  id: string
  skill: SkillType
  part: number
  groupType: QuestionGroupType
  instructions: string
  instructionsDoc?: RichDoc | null
  config: QuestionGroupConfig
  richMedia?: Record<string, string>
  questions: BankQuestionItem[]
  questionCount?: number
  createdBy?: string
  createdAt?: string
  updatedAt?: string
}

export interface CandidateQuestionItem {
  id: string
  questionNumber: number
  prompt: string
  promptDoc?: RichDoc | null
  points?: number
  mediaIds?: string[]
  media?: MediaItem[]
  speakingSupport?: SpeakingSupport | null
}

export interface CandidateQuestionGroup {
  id: string
  groupType: QuestionGroupType
  instructions: string
  instructionsDoc?: RichDoc | null
  config: QuestionGroupConfig
  /** Resolved group-level image (config.imageMediaId) with a presigned URL. */
  media?: MediaItem[]
  questions: CandidateQuestionItem[]
}

export interface CandidateSection {
  id?: string
  skill: SkillType
  part: number
  title: string
  instructions?: string | null
  instructionsDoc?: RichDoc | null
  passageText?: string | null
  passageDoc?: RichDoc | null
  transcript?: string | null
  audioIntroEndSeconds?: number | null
  mediaIds?: string[]
  media?: MediaItem[]
  questionGroups?: CandidateQuestionGroup[]
}

export interface CandidateExam extends ExamMetadata {
  id: string
  title: string
  description?: string | null
  bannerUrl?: string | null
  durationMinutes: number
  kind?: ExamKind
  purpose?: "standard" | "placement"
  discussionEnabled?: boolean
  scoringMode?: ExamScoringMode
  bandConversion?: BandConversion
  disableTextSelection?: boolean
  listeningIntroEndSeconds?: number | null
  listeningAudioMediaId?: string | null
  listeningAudio?: MediaItem | null
  writingDiscipline?: IWritingDiscipline
  writingSupport?: IWritingSupport
  richMedia?: Record<string, string>
  isPremium?: boolean
  curriculum?: IExamCurriculum
  topicTags?: string[]
  sections: CandidateSection[]
}

export interface ExamListItem extends ExamMetadata {
  id: string
  title: string
  bannerUrl?: string | null
  durationMinutes: number
  status: "draft" | "published" | "closed"
  createdAt: string
  sectionsCount?: number
  /** Distinct skills in the exam's sections, e.g. ["listening", "reading"]. */
  skills?: SkillType[]
  kind?: ExamKind
  purpose?: "standard" | "placement"
  discussionEnabled?: boolean
  scoringMode?: ExamScoringMode
  bandConversion?: BandConversion
  isPremium?: boolean
  curriculum?: IExamCurriculum
  topicTags?: string[]
  writingDiscipline?: IWritingDiscipline | null
  /** Teacher view: true when at least one student has attempted this exam. */
  hasAttempts?: boolean
  /** Teacher view: true when the exam is assigned to at least one class. */
  hasAssignments?: boolean
  /** Total attempts ever started (teacher view). */
  attemptsCount?: number
  /** Attempts currently in progress (teacher view). */
  activeAttemptsCount?: number
  /** Bumped when candidate-visible content changes. */
  contentRevision?: number
}

export interface ExamSummary extends ExamMetadata {
  id: string
  title: string
  description?: string | null
  durationMinutes: number
  status: "draft" | "published" | "closed"
  skills: SkillType[]
  purpose?: "standard" | "placement"
  discussionEnabled?: boolean
  questionCount: number
  assignmentCount: number
  openAt?: string | null
  closeAt?: string | null
  createdAt: string
  updatedAt?: string
  /** Teacher view: true when at least one student has attempted this exam. */
  hasAttempts?: boolean
  /** Teacher view: true when the exam is assigned to at least one class. */
  hasAssignments?: boolean
  /** Total attempts ever started (teacher view). */
  attemptsCount?: number
  /** Attempts currently in progress (teacher view). */
  activeAttemptsCount?: number
  /** Bumped when candidate-visible content changes. */
  contentRevision?: number
}

export interface BuilderQuestionItem {
  id: string
  questionNumber: number
  prompt: string
  promptDoc?: RichDoc | null
  acceptedAnswers?: string[]
  points?: number
  explanation?: string | null
  explanationDoc?: RichDoc | null
  mediaIds?: string[]
  media?: MediaItem[]
  speakingSupport?: SpeakingSupport | null
}

export interface BuilderQuestionGroup {
  id: string
  groupType: QuestionGroupType
  instructions: string
  instructionsDoc?: RichDoc | null
  config: QuestionGroupConfig
  media?: MediaItem[]
  questions: BuilderQuestionItem[]
}

export interface BuilderSection {
  id?: string
  skill: SkillType
  part: number
  title: string
  instructions?: string | null
  instructionsDoc?: RichDoc | null
  passageText?: string | null
  passageDoc?: RichDoc | null
  transcript?: string | null
  audioIntroEndSeconds?: number | null
  mediaIds?: string[]
  media?: MediaItem[]
  questionGroups?: BuilderQuestionGroup[]
}

export interface BuilderExam extends ExamMetadata {
  id: string
  title: string
  description?: string | null
  bannerUrl?: string | null
  status: "draft" | "published" | "closed"
  kind?: ExamKind
  purpose?: "standard" | "placement"
  discussionEnabled?: boolean
  scoringMode?: ExamScoringMode
  bandConversion?: BandConversion
  curriculum?: IExamCurriculum
  topicTags?: string[]
  writingDiscipline?: IWritingDiscipline | null
  practiceFlow?: IPracticeFlow | null
  lessonContent?: ILessonContent | null
  postSubmissionResources?: IExamPostSubmissionResources | null
  richMedia?: Record<string, string>
  sections: BuilderSection[]
  durationMinutes: number
  price?: number
  allowedAttempts?: number
  shuffleQuestions?: boolean
  showScoreAfterSubmit?: boolean
  openAt?: string | null
  closeAt?: string | null
  disableTextSelection?: boolean
  listeningIntroEndSeconds?: number | null
  listeningAudioMediaId?: string | null
  listeningAudio?: MediaItem | null
  isPremium?: boolean
  allowChangeAnswer?: boolean
  collectionId?: string | null
  createdAt?: string
  updatedAt?: string
}

