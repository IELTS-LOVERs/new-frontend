import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import * as aiFeedbackApi from "@/lib/api/ai-feedback"
import type { AiWritingFeedback, WritingReview } from "@/lib/api/types"
import { ResultWritingReview } from "./result-writing-review"

vi.mock("@/lib/api/ai-feedback", () => ({
  getAiWritingFeedbackApi: vi.fn(),
  requestAiWritingFeedbackApi: vi.fn(),
}))

afterEach(() => {
  cleanup()
})

const REVIEW_WITH_COMMENTS: WritingReview = {
  id: "rev-1",
  attemptId: "att-1",
  task1: {
    score: 6.5,
    comment: "Nhận xét chung Task 1",
    criteria: { ta: 6.5, cc: 6.5, lr: 6.0, gra: 6.5 },
    criteriaComments: {
      ta: "Đã nêu đủ số liệu nổi bật",
      cc: "",
      lr: "Từ vựng mô tả xu hướng tốt",
    },
  },
  task2: {
    score: 7.0,
    comment: "Nhận xét chung Task 2",
    criteria: { tr: 7.0, cc: 7.0, lr: 7.0, gra: 6.5 },
    criteriaComments: {
      tr: "Trả lời trực diện câu hỏi",
      gra: "Cần chú ý thì quá khứ",
    },
  },
  overallWritingScore: 7.0,
  generalFeedback: "Tiến bộ rõ rệt",
  createdAt: "2026-12-01T10:00:00Z",
  updatedAt: "2026-12-01T10:00:00Z",
}

describe("ResultWritingReview", () => {
  it("renders non-empty criteriaComments beneath Task 1 and Task 2 criteria and displays 3 tabs", () => {
    render(
      <ResultWritingReview
        attemptId="att-1"
        hasWritingSection={true}
        isWritingGraded={true}
        isScoreHidden={false}
        revisionAvailable={true}
        writingReview={REVIEW_WITH_COMMENTS}
      />
    )

    expect(screen.getByRole("tab", { name: /Nhận xét GV/i })).toBeTruthy()
    expect(screen.getByRole("tab", { name: /Bài sửa/i })).toBeTruthy()
    expect(screen.getByRole("tab", { name: /AI chấm/i })).toBeTruthy()

    expect(screen.getByText("Đã nêu đủ số liệu nổi bật")).toBeTruthy()
    expect(screen.getByText("Từ vựng mô tả xu hướng tốt")).toBeTruthy()
    expect(screen.getByText("Trả lời trực diện câu hỏi")).toBeTruthy()
    expect(screen.getByText("Cần chú ý thì quá khứ")).toBeTruthy()
  })

  it("hides criteriaComments, all 3 tabs, and entire card when isScoreHidden is true", () => {
    const { container } = render(
      <ResultWritingReview
        attemptId="att-1"
        hasWritingSection={true}
        isWritingGraded={true}
        isScoreHidden={true}
        revisionAvailable={true}
        writingReview={REVIEW_WITH_COMMENTS}
      />
    )

    expect(container.innerHTML).toBe("")
    expect(screen.queryByRole("tab", { name: /Bài sửa/i })).toBeNull()
    expect(screen.queryByRole("tab", { name: /AI chấm/i })).toBeNull()
    expect(screen.queryByText("Đã nêu đủ số liệu nổi bật")).toBeNull()
  })

  it("synchronizes Task 1 and Task 2 switching between WritingFeedbackCard and error overlay in AI tab", async () => {
    const feedback: AiWritingFeedback = {
      id: "fb-1",
      attemptId: "att-1",
      studentId: "stu-1",
      requestedBy: "stu-1",
      status: "succeeded",
      overallWritingScore: 6.5,
      runCount: 1,
      createdAt: "2026-12-07T00:00:00.000Z",
      updatedAt: "2026-12-07T00:00:00.000Z",
      tasks: [
        {
          task: 1,
          questionId: "q-1",
          criteria: { ta: 6.0, cc: 6.0, lr: 6.0, gra: 6.0 },
          criteriaComments: {
            ta: "Task 1 TA feedback",
            cc: "Task 1 CC",
            lr: "Task 1 LR",
            gra: "Task 1 GRA",
          },
          taskBand: 6.0,
          strengths: ["Clear overview"],
          priorities: ["Compare trends"],
          errors: [],
          bandUpRewrites: [],
          overallCommentVi: "Nhận xét tổng quan Task 1 AI",
          wordCount: 165,
        },
        {
          task: 2,
          questionId: "q-2",
          criteria: { tr: 7.0, cc: 7.0, lr: 6.5, gra: 6.5 },
          criteriaComments: {
            tr: "Task 2 TR feedback",
            cc: "Task 2 CC",
            lr: "Task 2 LR",
            gra: "Task 2 GRA",
          },
          taskBand: 7.0,
          strengths: ["Strong thesis"],
          priorities: ["Vary sentence structures"],
          errors: [],
          bandUpRewrites: [],
          overallCommentVi: "Nhận xét tổng quan Task 2 AI",
          wordCount: 270,
        },
      ],
    }

    vi.mocked(aiFeedbackApi.getAiWritingFeedbackApi).mockResolvedValue({
      feedback,
    })

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    render(
      <QueryClientProvider client={client}>
        <ResultWritingReview
          attemptId="att-1"
          hasWritingSection={true}
          isWritingGraded={true}
          isScoreHidden={false}
          writingReview={REVIEW_WITH_COMMENTS}
        />
      </QueryClientProvider>
    )

    const aiTab = screen.getByRole("tab", { name: /AI chấm/i })
    fireEvent.mouseDown(aiTab)
    fireEvent.click(aiTab)

    expect(await screen.findByText("Nhận xét tổng quan Task 1 AI")).toBeTruthy()
    expect(screen.getByText(/Phân tích lỗi chi tiết & Câu viết lại \(Task 1\)/)).toBeTruthy()

    const task2Buttons = screen.getAllByRole("button", { name: "Task 2" })
    fireEvent.click(task2Buttons[0])

    expect(screen.getByText("Nhận xét tổng quan Task 2 AI")).toBeTruthy()
    expect(screen.getByText(/Phân tích lỗi chi tiết & Câu viết lại \(Task 2\)/)).toBeTruthy()
  })
})
