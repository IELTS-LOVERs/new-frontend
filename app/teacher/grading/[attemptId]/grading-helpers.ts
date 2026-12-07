import type {
  AttemptGradingView,
  PendingWritingSubmission,
  WritingReview,
} from "@/lib/api/types"

export const BAND_OPTIONS = Array.from({ length: 19 }, (_, i) => (i * 0.5).toFixed(1))

export const GRADING_QUICK_SAVE_STORAGE_KEY = "grading-quick-save"

export interface CriterionComments {
  taskAchievement: string
  coherence: string
  lexical: string
  grammar: string
}

export const EMPTY_CRITERION_COMMENTS: CriterionComments = {
  taskAchievement: "",
  coherence: "",
  lexical: "",
  grammar: "",
}

export const CRITERIA_COMMENT_MAX_LENGTH = 2000

export interface GradingDraft {
  task1Score: string | null
  task1Comment: string
  task2Score: string | null
  task2Comment: string
  generalFeedback: string
  task1Criteria?: CriterionScores
  task2Criteria?: CriterionScores
  task1CriteriaComments?: CriterionComments
  task2CriteriaComments?: CriterionComments
  errorTags?: string[]
}

export const EMPTY_GRADING_DRAFT: GradingDraft = {
  task1Score: null,
  task1Comment: "",
  task2Score: null,
  task2Comment: "",
  generalFeedback: "",
}

export interface CriterionScores {
  taskAchievement: string
  coherence: string
  lexical: string
  grammar: string
}

export const EMPTY_CRITERION_SCORES: CriterionScores = {
  taskAchievement: "",
  coherence: "",
  lexical: "",
  grammar: "",
}

export function roundIeltsBand(score: number): number {
  const floor = Math.floor(score)
  const decimal = score - floor

  if (decimal < 0.25) {
    return floor
  }
  if (decimal < 0.75) {
    return floor + 0.5
  }
  return floor + 1.0
}

function parseBandScore(score: string | null): number | null {
  if (score === null || score.trim() === "") return null
  const parsed = Number(score)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Dự kiến Writing Band (khớp `calculateWritingBand` của backend):
 * - Cả 2 task: `roundIeltsBand((s1 + s2 * 2) / 3)`
 * - Chỉ 1 task: lấy nguyên band của task đó
 */
export function computePreviewOverall(
  task1Score: string | null,
  task2Score: string | null
): string | null {
  const s1 = parseBandScore(task1Score)
  const s2 = parseBandScore(task2Score)

  if (s1 !== null && s2 !== null) {
    return roundIeltsBand((s1 + s2 * 2) / 3).toFixed(1)
  }
  if (s1 !== null) return s1.toFixed(1)
  if (s2 !== null) return s2.toFixed(1)
  return null
}

/**
 * Tính Band IELTS làm tròn 0.5 từ 4 tiêu chí Writing (25% mỗi tiêu chí).
 */
export function computeCriterionBand(scores: CriterionScores): string | null {
  const values = [
    parseBandScore(scores.taskAchievement),
    parseBandScore(scores.coherence),
    parseBandScore(scores.lexical),
    parseBandScore(scores.grammar),
  ]
  if (values.some((v) => v === null)) return null
  const sum = (values as number[]).reduce((acc, v) => acc + v, 0)
  return roundIeltsBand(sum / 4).toFixed(1)
}

export function getGradingDraftStorageKey(attemptId: string): string {
  return `grading-draft:${attemptId}`
}

function sanitizeCriterionComments(raw: unknown): CriterionComments | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined
  const rec = raw as Partial<CriterionComments>
  return {
    taskAchievement: typeof rec.taskAchievement === "string" ? rec.taskAchievement : "",
    coherence: typeof rec.coherence === "string" ? rec.coherence : "",
    lexical: typeof rec.lexical === "string" ? rec.lexical : "",
    grammar: typeof rec.grammar === "string" ? rec.grammar : "",
  }
}

export function loadGradingDraft(attemptId: string): GradingDraft | null {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(getGradingDraftStorageKey(attemptId))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null
    const record = parsed as Partial<GradingDraft>
    const task1CriteriaComments = sanitizeCriterionComments(record.task1CriteriaComments)
    const task2CriteriaComments = sanitizeCriterionComments(record.task2CriteriaComments)
    return {
      task1Score: typeof record.task1Score === "string" ? record.task1Score : null,
      task1Comment: typeof record.task1Comment === "string" ? record.task1Comment : "",
      task2Score: typeof record.task2Score === "string" ? record.task2Score : null,
      task2Comment: typeof record.task2Comment === "string" ? record.task2Comment : "",
      generalFeedback: typeof record.generalFeedback === "string" ? record.generalFeedback : "",
      ...(record.task1Criteria ? { task1Criteria: record.task1Criteria } : {}),
      ...(record.task2Criteria ? { task2Criteria: record.task2Criteria } : {}),
      ...(task1CriteriaComments ? { task1CriteriaComments } : {}),
      ...(task2CriteriaComments ? { task2CriteriaComments } : {}),
      ...(Array.isArray(record.errorTags) ? { errorTags: record.errorTags.filter((value) => typeof value === "string") } : {}),
    }
  } catch (err) {
    console.warn("Failed to load grading draft:", err)
    return null
  }
}

export function saveGradingDraft(attemptId: string, draft: GradingDraft): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(getGradingDraftStorageKey(attemptId), JSON.stringify(draft))
  } catch (err) {
    console.warn("Failed to save grading draft:", err)
  }
}

export function clearGradingDraft(attemptId: string): void {
  if (typeof window === "undefined") return
  try {
    localStorage.removeItem(getGradingDraftStorageKey(attemptId))
  } catch (err) {
    console.warn("Failed to clear grading draft:", err)
  }
}

export function loadQuickSavePreference(): boolean {
  if (typeof window === "undefined") return false
  try {
    return localStorage.getItem(GRADING_QUICK_SAVE_STORAGE_KEY) === "true"
  } catch {
    return false
  }
}

export function saveQuickSavePreference(value: boolean): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(GRADING_QUICK_SAVE_STORAGE_KEY, value ? "true" : "false")
  } catch {
    // Ignore storage quota/privacy mode failures
  }
}

export function getNextPendingAttempt(
  queue: readonly PendingWritingSubmission[],
  currentAttemptId: string
): PendingWritingSubmission | null {
  const idx = queue.findIndex((p) => p.attemptId === currentAttemptId)
  if (idx >= 0) {
    return (
      queue.slice(idx + 1).find((p) => p.attemptId !== currentAttemptId) ??
      queue.find((p) => p.attemptId !== currentAttemptId) ??
      null
    )
  }
  return queue.find((p) => p.attemptId !== currentAttemptId) ?? null
}

export type HydratableWritingReview =
  | AttemptGradingView["existingReview"]
  | WritingReview
  | null
  | undefined

export function writingReviewToDraft(
  review: HydratableWritingReview
): GradingDraft | null {
  if (!review) return null
  const t1Comments = review.task1?.criteriaComments
  const t2Comments = review.task2?.criteriaComments
  return {
    task1Score: review.task1 ? review.task1.score.toFixed(1) : null,
    task1Comment: review.task1?.comment ?? "",
    task2Score: review.task2 ? review.task2.score.toFixed(1) : null,
    task2Comment: review.task2?.comment ?? "",
    generalFeedback: review.generalFeedback ?? "",
    ...(review.task1?.criteria ? { task1Criteria: criterionDraft(review.task1.criteria.ta, review.task1.criteria) } : {}),
    ...(review.task2?.criteria ? { task2Criteria: criterionDraft(review.task2.criteria.tr, review.task2.criteria) } : {}),
    ...(t1Comments
      ? {
          task1CriteriaComments: {
            taskAchievement: t1Comments.ta ?? "",
            coherence: t1Comments.cc ?? "",
            lexical: t1Comments.lr ?? "",
            grammar: t1Comments.gra ?? "",
          },
        }
      : {}),
    ...(t2Comments
      ? {
          task2CriteriaComments: {
            taskAchievement: t2Comments.tr ?? "",
            coherence: t2Comments.cc ?? "",
            lexical: t2Comments.lr ?? "",
            grammar: t2Comments.gra ?? "",
          },
        }
      : {}),
    ...(review.errorTags ? { errorTags: review.errorTags } : {}),
  }
}

function criterionDraft(task: number, criteria: { cc: number; lr: number; gra: number }): CriterionScores {
  return { taskAchievement: task.toFixed(1), coherence: criteria.cc.toFixed(1), lexical: criteria.lr.toFixed(1), grammar: criteria.gra.toFixed(1) }
}

export function getCriterionPayload(criteria?: CriterionScores) {
  if (!criteria || !computeCriterionBand(criteria)) return undefined
  return {
    first: Number(criteria.taskAchievement),
    cc: Number(criteria.coherence),
    lr: Number(criteria.lexical),
    gra: Number(criteria.grammar),
  }
}

export function getCriteriaCommentsPayload(
  task: 1,
  comments?: CriterionComments,
  forceIfPreviouslySet?: boolean
): { ta: string; cc: string; lr: string; gra: string } | undefined
export function getCriteriaCommentsPayload(
  task: 2,
  comments?: CriterionComments,
  forceIfPreviouslySet?: boolean
): { tr: string; cc: string; lr: string; gra: string } | undefined
export function getCriteriaCommentsPayload(
  task: 1 | 2,
  comments?: CriterionComments,
  forceIfPreviouslySet = false
):
  | { ta: string; cc: string; lr: string; gra: string }
  | { tr: string; cc: string; lr: string; gra: string }
  | undefined {
  if (!comments) return undefined
  const first = comments.taskAchievement.trim().slice(0, CRITERIA_COMMENT_MAX_LENGTH)
  const cc = comments.coherence.trim().slice(0, CRITERIA_COMMENT_MAX_LENGTH)
  const lr = comments.lexical.trim().slice(0, CRITERIA_COMMENT_MAX_LENGTH)
  const gra = comments.grammar.trim().slice(0, CRITERIA_COMMENT_MAX_LENGTH)

  const hasAny = Boolean(first || cc || lr || gra)
  if (!hasAny && !forceIfPreviouslySet) return undefined

  if (task === 1) {
    return { ta: first, cc, lr, gra }
  }
  return { tr: first, cc, lr, gra }
}

export const WRITING_ERROR_TAGS = [
  ["missing_overview", "Thiếu tổng quan"],
  ["no_data_comparison", "Thiếu so sánh số liệu"],
  ["under_length", "Bài quá ngắn"],
  ["partial_prompt_addressed", "Chưa trả lời đủ yêu cầu"],
  ["unclear_position", "Lập trường chưa rõ"],
  ["weak_paragraphing", "Chia đoạn chưa hợp lý"],
  ["mechanical_linkers", "Từ nối máy móc"],
  ["unclear_referencing", "Quy chiếu chưa rõ"],
  ["weak_topic_sentence", "Câu chủ đề chưa rõ"],
  ["word_repetition", "Lặp từ"],
  ["collocation_error", "Kết hợp từ chưa đúng"],
  ["informal_tone", "Văn phong thiếu trang trọng"],
  ["inaccurate_paraphrase", "Diễn đạt lại lệch nghĩa"],
  ["run_on_sentence", "Câu nối sai"],
  ["sva_tense_error", "Sai hòa hợp hoặc thì"],
  ["limited_complex_structures", "Ít cấu trúc phức"],
  ["punctuation_article_error", "Sai dấu câu hoặc mạo từ"],
] as const
