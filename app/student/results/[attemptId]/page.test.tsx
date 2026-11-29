import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import StudentResultDetailPage from "./page"

const mockUseAttemptResultQuery = vi.fn()
const mockUseAttemptReviewQuery = vi.fn()
const mockUseMyAttemptsQuery = vi.fn()
const mockUseExamDetailQuery = vi.fn()
const mockToastSuccess = vi.fn()
let mockViewMode = "review"
let mockJustSubmitted = ""

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
  },
}))

vi.mock("next/navigation", () => ({
  useParams: () => ({ attemptId: "att-1" }),
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (def: string) => ({ defaultValue: def }),
  },
  useQueryState: (key: string, parser: { defaultValue: string }) => {
    if (key === "view") return [mockViewMode, vi.fn()]
    if (key === "justSubmitted") return [mockJustSubmitted, vi.fn()]
    return [parser.defaultValue, vi.fn()]
  },
}))

vi.mock("@/hooks/use-attempts", () => ({
  useAttemptResultQuery: (...args: unknown[]) => mockUseAttemptResultQuery(...args),
  useAttemptReviewQuery: (...args: unknown[]) => mockUseAttemptReviewQuery(...args),
  useMyAttemptsQuery: (...args: unknown[]) => mockUseMyAttemptsQuery(...args),
}))

vi.mock("@/hooks/use-exams", () => ({
  useExamDetailQuery: (...args: unknown[]) => mockUseExamDetailQuery(...args),
}))

vi.mock("@/features/exam-engine/components/attempt-review-view", () => ({
  AttemptReviewView: () => <div data-testid="attempt-review-view">Review</div>,
}))

vi.mock("@/features/practice/components/post-submission-resources", () => ({
  PostSubmissionResources: () => null,
}))

const baseResult = {
  attemptId: "att-1",
  examId: "exam-1",
  examTitle: "Cambridge 18 Listening",
  examDurationMinutes: 40,
  examKind: "mock",
  status: "submitted",
  scores: {
    listeningBand: 7.5,
    listeningRaw: 33,
    overallBand: 7.5,
  },
  details: [
    {
      questionId: "q1",
      questionNumber: 1,
      skill: "listening",
      groupType: "gap_fill",
      prompt: "The museum opens at **9am**.",
      studentAnswer: "9am",
      acceptedAnswers: ["9am"],
      isCorrect: true,
    },
  ],
}

beforeEach(() => {
  mockUseAttemptResultQuery.mockReset()
  mockUseAttemptReviewQuery.mockReset()
  mockUseMyAttemptsQuery.mockReset()
  mockUseExamDetailQuery.mockReset()
  mockToastSuccess.mockReset()
  mockViewMode = "review"
  mockJustSubmitted = ""

  mockUseAttemptReviewQuery.mockReturnValue({
    isLoading: false,
    isError: false,
    data: { sections: [] },
    refetch: vi.fn(),
  })
  mockUseMyAttemptsQuery.mockReturnValue({
    isLoading: false,
    error: null,
    data: { items: [] },
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("StudentResultDetailPage", () => {
  it("disables myAttemptsQuery when resultQuery.data.examId exists and renders immediately without blocking on examQuery.isLoading", () => {
    mockUseAttemptResultQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: baseResult,
      refetch: vi.fn(),
    })
    mockUseExamDetailQuery.mockReturnValue({
      isLoading: true,
      error: null,
      data: undefined,
      refetch: vi.fn(),
    })

    render(<StudentResultDetailPage />)

    expect(mockUseMyAttemptsQuery).toHaveBeenCalledWith({ limit: 100 }, false)
    expect(mockUseExamDetailQuery).toHaveBeenCalledWith("exam-1", true)
    // Renders result immediately using result.examTitle without blocking on examQuery.isLoading
    expect(screen.getByText(/Cambridge 18 Listening/)).toBeTruthy()
    expect(screen.getByTestId("attempt-review-view")).toBeTruthy()
  })

  it("enables myAttemptsQuery fallback when resultQuery.data lacks examId", () => {
    mockUseAttemptResultQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: { ...baseResult, examId: undefined },
      refetch: vi.fn(),
    })
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: {
        items: [{ id: "att-1", exam: { id: "exam-fallback" } }],
      },
      refetch: vi.fn(),
    })
    mockUseExamDetailQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: { id: "exam-fallback", title: "Fallback Exam", durationMinutes: 30, sections: [] },
      refetch: vi.fn(),
    })

    render(<StudentResultDetailPage />)

    expect(mockUseMyAttemptsQuery).toHaveBeenCalledWith({ limit: 100 }, true)
    expect(mockUseExamDetailQuery).toHaveBeenCalledWith("exam-fallback", true)
    expect(screen.getByText(/Fallback Exam/)).toBeTruthy()
  })

  it("wraps RichText in div instead of p inside details view", () => {
    mockViewMode = "details"
    mockUseAttemptResultQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: baseResult,
      refetch: vi.fn(),
    })
    mockUseExamDetailQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: {
        id: "exam-1",
        title: "Cambridge 18 Listening",
        durationMinutes: 40,
        sections: [
          {
            id: "sec-1",
            skill: "listening",
            questionGroups: [
              {
                id: "g-1",
                groupType: "gap_fill",
                instructions: "Write **ONE WORD** only.",
                questions: [
                  {
                    id: "q1",
                    questionNumber: 1,
                    prompt: "The museum opens at **9am**.",
                  },
                ],
              },
            ],
          },
        ],
      },
      refetch: vi.fn(),
    })

    render(<StudentResultDetailPage />)

    const instructionsStrong = screen.getByText("ONE WORD")
    const promptStrong = screen.getByText("9am", { selector: "strong" })

    expect(instructionsStrong.closest("p")).toBeNull()
    expect(instructionsStrong.closest("div")).toBeTruthy()
    expect(promptStrong.closest("p")).toBeNull()
    expect(promptStrong.closest("div")).toBeTruthy()
  })

  it("renders metrics.backLabel exactly once and keeps /student/progress and /student/results links", () => {
    mockUseAttemptResultQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: baseResult,
      refetch: vi.fn(),
    })
    mockUseExamDetailQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: undefined,
      refetch: vi.fn(),
    })

    render(<StudentResultDetailPage />)

    const backLinks = screen.getAllByRole("link", { name: /Quay lại/i })
    expect(backLinks).toHaveLength(1)
    expect(backLinks[0].getAttribute("href")).toBe("/student/exams")

    const progressLinks = screen.getAllByRole("link", { name: /tiến độ/i })
    expect(progressLinks.length).toBeGreaterThanOrEqual(2)
    expect(progressLinks[0].getAttribute("href")).toBe("/student/progress")

    const allResultsLink = screen.getByRole("link", { name: "Tất cả kết quả" })
    expect(allResultsLink.getAttribute("href")).toBe("/student/progress?tab=history")
  })

  it("hides raw score cards and writing queue notice when showScore=false on raw mock exam", () => {
    mockUseAttemptResultQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: {
        ...baseResult,
        showScore: false,
        scoreMode: "raw",
        scores: {},
        writingReview: null,
        details: [
          {
            questionId: "q1",
            questionNumber: 1,
            skill: "reading",
            groupType: "short_answer",
            prompt: "Q1",
            studentAnswer: "answer-1",
            acceptedAnswers: [],
            isCorrect: false,
          },
          {
            questionId: "q2",
            questionNumber: 2,
            skill: "reading",
            groupType: "short_answer",
            prompt: "Q2",
            studentAnswer: "",
            acceptedAnswers: [],
            isCorrect: false,
          },
          {
            questionId: "w1",
            questionNumber: 1,
            skill: "writing",
            groupType: "writing_task_1",
            prompt: "Essay",
            studentAnswer: "My essay",
            acceptedAnswers: [],
            isCorrect: false,
          },
        ],
      },
      refetch: vi.fn(),
    })
    mockUseExamDetailQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: undefined,
      refetch: vi.fn(),
    })

    const { container } = render(<StudentResultDetailPage />)

    expect(
      screen.getByText(/Giáo viên đã ẩn điểm số và đáp án sau khi nộp bài/)
    ).toBeTruthy()
    expect(screen.queryByText("SỐ CÂU ĐÚNG")).toBeNull()
    expect(screen.queryByText("SỐ CÂU SAI")).toBeNull()
    expect(container.textContent).not.toContain("0/2")
    expect(container.textContent).not.toContain("0%")
    expect(
      screen.queryByText("Phần thi Writing đang trong hàng đợi chấm điểm")
    ).toBeNull()
  })

  it("renders hidden-score notice instead of 'Bài Writing đang chờ giáo viên chấm' for Writing-only raw exam with showScore=false", () => {
    mockUseAttemptResultQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: {
        ...baseResult,
        showScore: false,
        scoreMode: "raw",
        scores: {},
        writingReview: null,
        details: [
          {
            questionId: "w1",
            questionNumber: 1,
            skill: "writing",
            groupType: "writing_task_1",
            prompt: "Write a letter",
            studentAnswer: "Dear Sir",
            acceptedAnswers: [],
            isCorrect: false,
          },
        ],
      },
      refetch: vi.fn(),
    })
    mockUseExamDetailQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: undefined,
      refetch: vi.fn(),
    })

    render(<StudentResultDetailPage />)

    expect(
      screen.getByText(/Giáo viên đã ẩn điểm số và đáp án sau khi nộp bài/)
    ).toBeTruthy()
    expect(screen.queryByText("Bài Writing đang chờ giáo viên chấm")).toBeNull()
    expect(
      screen.queryByText("Phần thi Writing đang trong hàng đợi chấm điểm")
    ).toBeNull()
  })

  it("hides correctness badges, Đúng/Sai filters, and acceptedAnswers in details view when showScore=false", () => {
    mockViewMode = "details"
    mockUseAttemptResultQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: {
        ...baseResult,
        showScore: false,
        scoreMode: "raw",
        scores: {},
        details: [
          {
            questionId: "q1",
            questionNumber: 1,
            skill: "listening",
            groupType: "gap_fill",
            prompt: "Question 1",
            studentAnswer: "answer-1",
            acceptedAnswers: [],
            isCorrect: false,
            explanation: null,
          },
          {
            questionId: "q2",
            questionNumber: 2,
            skill: "listening",
            groupType: "gap_fill",
            prompt: "Question 2",
            studentAnswer: "",
            acceptedAnswers: [],
            isCorrect: false,
            explanation: null,
          },
        ],
      },
      refetch: vi.fn(),
    })
    mockUseExamDetailQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: undefined,
      refetch: vi.fn(),
    })

    render(<StudentResultDetailPage />)

    expect(screen.getByText("answer-1")).toBeTruthy()
    expect(screen.getByText("Đã ẩn kết quả")).toBeTruthy()
    expect(screen.queryByText("Chưa chính xác")).toBeNull()
    expect(screen.queryByText("Chính xác")).toBeNull()
    expect(screen.queryByText(/Đáp án chấp nhận/)).toBeNull()
    expect(screen.queryByRole("button", { name: /^Đúng/ })).toBeNull()
    expect(screen.queryByRole("button", { name: /^Sai/ })).toBeNull()
    expect(screen.getByRole("button", { name: /^Tất cả/ })).toBeTruthy()
    expect(screen.getByRole("button", { name: /^Bỏ trống/ })).toBeTruthy()
  })

  it("renders 'Chờ chấm Writing' and pending Writing notice (never hidden-score copy) for ungraded Writing-only band mock with showScore=true", () => {
    mockUseAttemptResultQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: {
        ...baseResult,
        showScore: true,
        examKind: "mock",
        scoreMode: "band",
        scores: {},
        writingReview: null,
        details: [
          {
            questionId: "w1",
            questionNumber: 1,
            skill: "writing",
            groupType: "writing_task_1",
            prompt: "Summarise the chart",
            studentAnswer: "The chart illustrates...",
            acceptedAnswers: [],
            isCorrect: false,
          },
        ],
      },
      refetch: vi.fn(),
    })
    mockUseExamDetailQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: undefined,
      refetch: vi.fn(),
    })

    render(<StudentResultDetailPage />)

    expect(screen.getByText("Chờ chấm Writing")).toBeTruthy()
    expect(screen.getByText("Bài Writing đang chờ giáo viên chấm")).toBeTruthy()
    expect(
      screen.getByText("Phần thi Writing đang trong hàng đợi chấm điểm")
    ).toBeTruthy()
    expect(
      screen.queryByText(/Giáo viên đã ẩn điểm số và đáp án sau khi nộp bài/)
    ).toBeNull()
    expect(
      screen.queryByText("Giáo viên chưa công bố điểm cho bài này")
    ).toBeNull()
  })

  it("renders neutral empty-score notice instead of hidden-score copy when showScore=true, scores={}, and not Writing-only", () => {
    mockUseAttemptResultQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: {
        ...baseResult,
        showScore: true,
        examKind: "mock",
        scoreMode: "band",
        scores: {},
        writingReview: null,
        details: [
          {
            questionId: "q1",
            questionNumber: 1,
            skill: "reading",
            groupType: "short_answer",
            prompt: "Question 1",
            studentAnswer: "answer-1",
            acceptedAnswers: ["answer-1"],
            isCorrect: true,
          },
        ],
      },
      refetch: vi.fn(),
    })
    mockUseExamDetailQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: undefined,
      refetch: vi.fn(),
    })

    render(<StudentResultDetailPage />)

    expect(
      screen.getByText("Chưa có dữ liệu điểm số cho bài thi này.")
    ).toBeTruthy()
    expect(
      screen.queryByText(/Giáo viên đã ẩn điểm số và đáp án sau khi nộp bài/)
    ).toBeNull()
    expect(
      screen.queryByText("Giáo viên chưa công bố điểm cho bài này")
    ).toBeNull()
    expect(screen.queryByText("Chờ chấm Writing")).toBeNull()
  })

  it("renders confirmation banner and fires toast once when ?justSubmitted=1", () => {
    mockJustSubmitted = "1"
    mockUseAttemptResultQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: baseResult,
      refetch: vi.fn(),
    })
    mockUseExamDetailQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: undefined,
      refetch: vi.fn(),
    })

    render(<StudentResultDetailPage />)

    expect(screen.getByText("Đã nộp bài thi thành công!")).toBeTruthy()
    expect(mockToastSuccess).toHaveBeenCalledTimes(1)
    expect(mockToastSuccess).toHaveBeenCalledWith("Đã nộp bài thi thành công!")
  })

  it("renders ResultMistakeMatrix when showScore=true and hides both MistakeMatrix and Resources when showScore=false", () => {
    mockUseAttemptResultQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: {
        ...baseResult,
        showScore: true,
        details: [
          {
            questionId: "q1",
            questionNumber: 1,
            skill: "reading",
            groupType: "true_false_not_given",
            prompt: "Q1",
            studentAnswer: "FALSE",
            acceptedAnswers: ["TRUE"],
            isCorrect: false,
          },
        ],
      },
      refetch: vi.fn(),
    })
    mockUseExamDetailQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: undefined,
      refetch: vi.fn(),
    })

    const { rerender } = render(<StudentResultDetailPage />)
    expect(screen.getByText("Ma trận lỗi sai theo dạng câu hỏi")).toBeTruthy()
    expect(screen.getByText("Sai nhiều nhất")).toBeTruthy()

    mockUseAttemptResultQuery.mockReturnValue({
      isLoading: false,
      error: null,
      data: {
        ...baseResult,
        showScore: false,
        scores: {},
        resourcesLocked: true,
        postSubmissionResources: {
          solutionNotes: "Secret answer explanation",
          vocabularyItems: [{ word: "secret", meaning: "bí mật" }],
        },
        details: [
          {
            questionId: "q1",
            questionNumber: 1,
            skill: "reading",
            groupType: "true_false_not_given",
            prompt: "Q1",
            studentAnswer: "FALSE",
            acceptedAnswers: [],
            isCorrect: false,
          },
        ],
      },
      refetch: vi.fn(),
    })

    rerender(<StudentResultDetailPage />)
    expect(screen.queryByText("Ma trận lỗi sai theo dạng câu hỏi")).toBeNull()
    expect(screen.queryByText("Sai nhiều nhất")).toBeNull()
    expect(screen.queryByText("Secret answer explanation")).toBeNull()
    expect(screen.queryByText(/Tài khoản Nâng cao/)).toBeNull()
  })
})
