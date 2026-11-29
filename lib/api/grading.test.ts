import { describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import {
  getAttemptGradingViewApi,
  getPendingGradingApi,
  gradeWritingApi,
} from "./grading"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
}))

const mockClient = vi.mocked(apiClient)

describe("getPendingGradingApi", () => {
  it("gọi /api/grading/pending không query string khi không có filter", async () => {
    mockClient.mockResolvedValueOnce({
      data: [],
      meta: { totalPending: 0 },
    })

    const result = await getPendingGradingApi()

    expect(mockClient).toHaveBeenCalledWith("/api/grading/pending")
    expect(result).toEqual({ items: [], totalPending: 0 })
  })

  it("truyền page, limit, classId, examId, search và suspicious vào query string", async () => {
    mockClient.mockResolvedValueOnce({
      data: [{ attemptId: "att-1" }],
      meta: { totalPending: 4 },
    })

    const result = await getPendingGradingApi({
      page: 2,
      limit: 25,
      classId: "cls-1",
      examId: "ex-1",
      search: "Minh",
      suspicious: "true",
    })

    expect(mockClient).toHaveBeenCalledWith(
      "/api/grading/pending?page=2&limit=25&classId=cls-1&examId=ex-1&search=Minh&suspicious=true"
    )
    expect(result.totalPending).toBe(4)
    expect(result.items).toHaveLength(1)
  })
})

describe("getAttemptGradingViewApi", () => {
  it("bảo toàn promptDoc, media[] và các trường mở rộng của AttemptGradingView", async () => {
    const promptDoc = { type: "doc" as const, content: [{ type: "paragraph", content: [{ type: "text", text: "Chart" }] }] }
    const media = [{ id: "img-1", url: "https://cdn.local/chart.png", type: "image" as const, originalName: "chart.png" }]

    mockClient.mockResolvedValueOnce({
      data: {
        attemptId: "att-1",
        student: { id: "s1", fullName: "Nguyễn A" },
        examTitle: "Writing Mock 01",
        submittedAt: "2026-11-27T10:00:00.000Z",
        suspicious: true,
        existingReview: {
          task1: { score: 6.5, comment: "Tốt" },
          generalFeedback: "Cần chú ý từ vựng",
        },
        adjacentPending: {
          prevId: null,
          nextId: "att-2",
          remainingCount: 3,
        },
        writingTasks: [
          {
            task: 1,
            prompt: "Chart",
            promptDoc,
            media,
            studentContent: "Essay...",
            wordCount: 165,
          },
          {
            task: 2,
            prompt: "Opinion",
            studentContent: "Task 2...",
            wordCount: 260,
          },
        ],
      },
    })

    const result = await getAttemptGradingViewApi("att-1")
    expect(result.writingTasks[0].promptDoc).toEqual(promptDoc)
    expect(result.writingTasks[0].media).toEqual(media)
    expect(result.writingTasks[1].promptDoc).toBeNull()
    expect(result.writingTasks[1].media).toEqual([])
    expect(result.examTitle).toBe("Writing Mock 01")
    expect(result.adjacentPending).toEqual({
      prevId: null,
      nextId: "att-2",
      remainingCount: 3,
    })
  })
})

describe("gradeWritingApi", () => {
  it("trả về nextPendingAttemptId khi backend cung cấp", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        id: "rev-1",
        attemptId: "att-1",
        task1Score: 6.5,
        overallWritingScore: 6.5,
        attemptOverallBand: 6.5,
        nextPendingAttemptId: "att-2",
      },
    })

    const result = await gradeWritingApi({
      attemptId: "att-1",
      task1: { score: 6.5 },
    })

    expect(mockClient).toHaveBeenCalledWith("/api/writing-reviews", {
      method: "POST",
      body: JSON.stringify({ attemptId: "att-1", task1: { score: 6.5 } }),
    })
    expect(result.nextPendingAttemptId).toBe("att-2")
  })
})
