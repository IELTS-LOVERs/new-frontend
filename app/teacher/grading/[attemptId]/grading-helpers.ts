export const BAND_OPTIONS = Array.from({ length: 19 }, (_, i) => (i * 0.5).toFixed(1))

export interface GradingDraft {
  task1Score: string | null
  task1Comment: string
  task2Score: string | null
  task2Comment: string
  generalFeedback: string
}

export const EMPTY_GRADING_DRAFT: GradingDraft = {
  task1Score: null,
  task1Comment: "",
  task2Score: null,
  task2Comment: "",
  generalFeedback: "",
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

export function getGradingDraftStorageKey(attemptId: string): string {
  return `grading-draft:${attemptId}`
}

export function loadGradingDraft(attemptId: string): GradingDraft | null {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(getGradingDraftStorageKey(attemptId))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null
    const record = parsed as Partial<GradingDraft>
    return {
      task1Score: typeof record.task1Score === "string" ? record.task1Score : null,
      task1Comment: typeof record.task1Comment === "string" ? record.task1Comment : "",
      task2Score: typeof record.task2Score === "string" ? record.task2Score : null,
      task2Comment: typeof record.task2Comment === "string" ? record.task2Comment : "",
      generalFeedback: typeof record.generalFeedback === "string" ? record.generalFeedback : "",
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
