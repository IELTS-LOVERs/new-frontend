import { describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import { getAttemptGradingViewApi } from "./grading"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
}))

const mockClient = vi.mocked(apiClient)

describe("getAttemptGradingViewApi", () => {
  it("bảo toàn promptDoc và media[] cho WritingTaskGradingView", async () => {
    const promptDoc = { type: "doc" as const, content: [{ type: "paragraph", content: [{ type: "text", text: "Chart" }] }] }
    const media = [{ id: "img-1", url: "https://cdn.local/chart.png", type: "image" as const, originalName: "chart.png" }]

    mockClient.mockResolvedValueOnce({
      data: {
        attemptId: "att-1",
        student: { id: "s1", fullName: "Nguyễn A" },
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
  })
})
