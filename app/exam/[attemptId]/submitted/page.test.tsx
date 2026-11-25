import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import ExamSubmittedPage from "./page"
import { useAttemptResultQuery } from "@/hooks/use-attempts"
import type { AttemptResult } from "@/lib/api/types"

vi.mock("next/navigation", () => ({
  useParams: () => ({ attemptId: "att-1" }),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
  }: {
    href: string
    children: React.ReactNode
  }) => <a href={href}>{children}</a>,
}))

vi.mock("@/components/layout/brand-logo", () => ({
  BrandLogo: () => <div data-testid="brand-logo" />,
}))

vi.mock("@/hooks/use-attempts", () => ({
  useAttemptResultQuery: vi.fn(),
}))

function mockResult(result: AttemptResult) {
  vi.mocked(useAttemptResultQuery).mockReturnValue({
    data: result,
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof useAttemptResultQuery>)
}

describe("ExamSubmittedPage (/exam/[attemptId]/submitted)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it("hiển thị 'Chờ chấm Writing' trên cả thẻ Writing và Overall khi đề mock có Writing chưa chấm", () => {
    mockResult({
      attemptId: "att-1",
      examTitle: "Mock Full Test",
      status: "submitted",
      examKind: "mock",
      scoreMode: "band",
      scores: {
        listeningBand: 7.5,
        readingBand: 8.0,
        overallBand: 7.5,
      },
      writingReview: null,
      details: [
        {
          questionId: "q-w1",
          skill: "writing",
          groupType: "writing_task_1",
          studentAnswer: "Essay...",
          acceptedAnswers: [],
          isCorrect: false,
        },
      ],
    })

    render(<ExamSubmittedPage />)

    expect(screen.getAllByText("Chờ chấm Writing")).toHaveLength(2)
    expect(screen.getByText("7.5")).toBeTruthy()
    expect(screen.getByText("8.0")).toBeTruthy()
  })

  it("hiển thị overallBand dạng số cho đề mock KHÔNG có Writing", () => {
    mockResult({
      attemptId: "att-2",
      examTitle: "Mock LR Only",
      status: "submitted",
      examKind: "mock",
      scoreMode: "band",
      scores: {
        listeningBand: 7.0,
        readingBand: 8.0,
        overallBand: 7.5,
      },
      writingReview: null,
      details: [
        {
          questionId: "q-l1",
          skill: "listening",
          studentAnswer: "cat",
          acceptedAnswers: ["cat"],
          isCorrect: true,
        },
      ],
    })

    render(<ExamSubmittedPage />)

    expect(screen.queryByText("Chờ chấm Writing")).toBeNull()
    expect(screen.getByText("7.0")).toBeTruthy()
    expect(screen.getByText("8.0")).toBeTruthy()
    expect(screen.getByText("7.5")).toBeTruthy()
  })

  it("hiển thị writingBand và overallBand khi Writing đã được chấm", () => {
    mockResult({
      attemptId: "att-3",
      examTitle: "Mock Full Graded",
      status: "submitted",
      examKind: "mock",
      scoreMode: "band",
      scores: {
        listeningBand: 7.5,
        readingBand: 8.0,
        writingBand: 6.5,
        overallBand: 7.5,
      },
      writingReview: {
        id: "rev-1",
        attemptId: "att-3",
        overallWritingScore: 6.5,
        createdAt: "2026-11-25T10:00:00Z",
        updatedAt: "2026-11-25T10:00:00Z",
      },
      details: [
        {
          questionId: "q-w1",
          skill: "writing",
          groupType: "writing_task_1",
          studentAnswer: "Essay...",
          acceptedAnswers: [],
          isCorrect: false,
        },
      ],
    })

    render(<ExamSubmittedPage />)

    expect(screen.queryByText("Chờ chấm Writing")).toBeNull()
    expect(screen.getByText("6.5")).toBeTruthy()
    expect(screen.getByText("8.0")).toBeTruthy()
    expect(screen.getAllByText("7.5")).toHaveLength(2)
  })
})
