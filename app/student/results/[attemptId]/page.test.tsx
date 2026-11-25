import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import StudentResultDetailPage from "./page"

const mockUseAttemptResultQuery = vi.fn()
const mockUseAttemptReviewQuery = vi.fn()
const mockUseMyAttemptsQuery = vi.fn()
const mockUseExamDetailQuery = vi.fn()
let mockViewMode = "review"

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
  mockViewMode = "review"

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
    expect(allResultsLink.getAttribute("href")).toBe("/student/results")
  })
})
