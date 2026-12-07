import { beforeEach, describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import {
  bulkSaveVocabularyApi,
  checkVocabularyExistsApi,
  deleteVocabularyApi,
  getVocabularyReviewQueueApi,
  getVocabularyStatsApi,
  getVocabularyTagsApi,
  listVocabularyApi,
  reviewVocabularyApi,
  saveVocabularyApi,
  updateVocabularyApi,
} from "./vocabulary"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
}))

const mockClient = vi.mocked(apiClient)

describe("vocabulary API client", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("saveVocabularyApi & bulkSaveVocabularyApi gọi đúng POST endpoints", async () => {
    mockClient.mockResolvedValueOnce({ data: { item: { id: "v1" }, created: true } })
    await saveVocabularyApi({
      source: { type: "exam_card", examId: "e1", cardId: "c1" },
      tags: ["reading"],
    })
    expect(mockClient).toHaveBeenLastCalledWith("/api/vocabulary", {
      method: "POST",
      body: JSON.stringify({
        source: { type: "exam_card", examId: "e1", cardId: "c1" },
        tags: ["reading"],
      }),
    })

    mockClient.mockResolvedValueOnce({ data: { created: 2, existed: 1 } })
    await bulkSaveVocabularyApi({
      source: { type: "post_resources", examId: "e1", attemptId: "a1" },
      cardIds: ["c1", "c2", "c3"],
    })
    expect(mockClient).toHaveBeenLastCalledWith("/api/vocabulary/bulk", {
      method: "POST",
      body: JSON.stringify({
        source: { type: "post_resources", examId: "e1", attemptId: "a1" },
        cardIds: ["c1", "c2", "c3"],
      }),
    })
  })

  it("list, stats, tags, exists, review-queue gọi đúng GET endpoints", async () => {
    mockClient.mockResolvedValueOnce({ data: { items: [], pagination: { total: 0, page: 1, limit: 20, totalPages: 1 } } })
    await listVocabularyApi({ status: "due", tag: "ielts", search: "mitigate", sort: "next_review", page: 2, limit: 50 })
    expect(mockClient).toHaveBeenLastCalledWith(
      "/api/vocabulary?status=due&tag=ielts&search=mitigate&sort=next_review&page=2&limit=50"
    )

    mockClient.mockResolvedValueOnce({ data: { total: 5, mastered: 1, dueToday: 2, newCount: 2, learning: 2, streakDays: 3 } })
    await getVocabularyStatsApi()
    expect(mockClient).toHaveBeenLastCalledWith("/api/vocabulary/stats")

    mockClient.mockResolvedValueOnce({ data: { items: [{ tag: "ielts", count: 5 }] } })
    await getVocabularyTagsApi()
    expect(mockClient).toHaveBeenLastCalledWith("/api/vocabulary/tags")

    mockClient.mockResolvedValueOnce({ data: { saved: ["mitigate"] } })
    await checkVocabularyExistsApi(["mitigate", "resilient"])
    expect(mockClient).toHaveBeenLastCalledWith(
      "/api/vocabulary/exists?keys=mitigate%2Cresilient"
    )

    mockClient.mockResolvedValueOnce({ data: { items: [], dueRemaining: 0, newRemaining: 0 } })
    await getVocabularyReviewQueueApi(15)
    expect(mockClient).toHaveBeenLastCalledWith("/api/vocabulary/review-queue?limit=15")
  })

  it("review, update, delete gọi đúng POST/PATCH/DELETE endpoints", async () => {
    mockClient.mockResolvedValueOnce({ data: { item: { id: "v1" }, nextIntervals: {} } })
    await reviewVocabularyApi("v1", {
      quality: 4,
      reviewedAt: "2026-12-07T03:00:00.000Z",
      clientReviewId: "11111111-1111-4111-8111-111111111111",
    })
    expect(mockClient).toHaveBeenLastCalledWith("/api/vocabulary/v1/review", {
      method: "POST",
      body: JSON.stringify({
        quality: 4,
        reviewedAt: "2026-12-07T03:00:00.000Z",
        clientReviewId: "11111111-1111-4111-8111-111111111111",
      }),
    })

    mockClient.mockResolvedValueOnce({ data: { item: { id: "v1" } } })
    await updateVocabularyApi("v1", { note: "Ghi chú", archived: false })
    expect(mockClient).toHaveBeenLastCalledWith("/api/vocabulary/v1", {
      method: "PATCH",
      body: JSON.stringify({ note: "Ghi chú", archived: false }),
    })

    mockClient.mockResolvedValueOnce({ data: { message: "Đã xóa từ khỏi sổ." } })
    await deleteVocabularyApi("v1")
    expect(mockClient).toHaveBeenLastCalledWith("/api/vocabulary/v1", {
      method: "DELETE",
    })
  })
})
