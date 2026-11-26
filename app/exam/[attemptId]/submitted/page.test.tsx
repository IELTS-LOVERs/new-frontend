import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import ExamSubmittedPage from "./page"
import { useAttemptResultQuery } from "@/hooks/use-attempts"
import { ApiError } from "@/lib/api/client"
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

  it("hiển thị số câu đúng/sai/bỏ trống/tỷ lệ và link /student/practice cho luyện tập L/R raw", () => {
    mockResult({
      attemptId: "att-raw-lr",
      examTitle: "Reading Practice Raw",
      status: "submitted",
      examKind: "practice",
      scoreMode: "raw",
      correctCount: 8,
      wrongCount: 1,
      blankCount: 1,
      totalPoints: 10,
      percentage: 80,
      scores: {},
      details: [],
    })

    render(<ExamSubmittedPage />)

    expect(screen.getByText("Số câu đúng")).toBeTruthy()
    expect(screen.getByText("80%")).toBeTruthy()
    expect(screen.getByText("Mã lượt làm: att-1")).toBeTruthy()
    const practiceLinks = screen.getAllByRole("link", { name: /Về mục luyện tập/i })
    expect(practiceLinks[0].getAttribute("href")).toBe("/student/practice")
  })

  it("hiển thị 'Số bài viết' cho luyện tập chỉ có Writing (không hiện 0/0 hay Số câu đúng)", () => {
    mockResult({
      attemptId: "att-raw-w",
      examTitle: "Writing Only Practice",
      status: "submitted",
      examKind: "practice",
      scoreMode: "raw",
      scores: {},
      writingReview: null,
      details: [
        {
          questionId: "q-w1",
          skill: "writing",
          groupType: "writing_task_1",
          studentAnswer: "My essay",
          acceptedAnswers: [],
          isCorrect: false,
        },
      ],
    })

    const { container } = render(<ExamSubmittedPage />)

    expect(screen.getByText("Số bài viết")).toBeTruthy()
    expect(screen.queryByText("Số câu đúng")).toBeNull()
    expect(container.textContent).not.toContain("0/0")
  })

  it("hiển thị Band cards cho bài practice có scoreMode === 'band' theo isRawAttemptScoring", () => {
    mockResult({
      attemptId: "att-practice-band",
      examTitle: "Practice Band Mode",
      status: "submitted",
      examKind: "practice",
      scoreMode: "band",
      scores: {
        listeningBand: 7.0,
        readingBand: 7.5,
        overallBand: 7.5,
      },
      details: [
        {
          questionId: "q-r1",
          skill: "reading",
          studentAnswer: "TRUE",
          acceptedAnswers: ["TRUE"],
          isCorrect: true,
        },
      ],
    })

    render(<ExamSubmittedPage />)

    expect(screen.queryByText("Số câu đúng")).toBeNull()
    expect(screen.getByText("7.0")).toBeTruthy()
    expect(screen.getAllByText("7.5")).toHaveLength(2)
  })

  it("hiển thị badge 'Tự động nộp khi hết giờ' khi expired và nút 'Thử lại' khi lỗi tải kết quả", () => {
    mockResult({
      attemptId: "att-exp",
      examTitle: "Expired Mock",
      status: "expired",
      examKind: "mock",
      scoreMode: "band",
      scores: { overallBand: 6.0 },
      details: [],
    })

    const { unmount } = render(<ExamSubmittedPage />)
    expect(screen.getByText("Tự động nộp khi hết giờ")).toBeTruthy()
    unmount()

    const refetch = vi.fn()
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new ApiError(500, "INTERNAL", "Lỗi máy chủ tạm thời"),
      refetch,
    } as unknown as ReturnType<typeof useAttemptResultQuery>)

    render(<ExamSubmittedPage />)
    expect(screen.getByText("Lỗi máy chủ tạm thời")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it("ẩn 0/N, 0%, Số câu đúng/sai khi showScore=false trên bài thi mock scoreMode='raw'", () => {
    mockResult({
      attemptId: "att-hidden-raw",
      examTitle: "Hidden Raw Mock",
      status: "submitted",
      showScore: false,
      examKind: "mock",
      scoreMode: "raw",
      scores: {},
      writingReview: null,
      details: [
        {
          questionId: "q1",
          skill: "reading",
          studentAnswer: "answer-1",
          acceptedAnswers: [],
          isCorrect: false,
        },
        {
          questionId: "q2",
          skill: "reading",
          studentAnswer: "",
          acceptedAnswers: [],
          isCorrect: false,
        },
      ],
    })

    const { container } = render(<ExamSubmittedPage />)

    expect(
      screen.getByText(/Giáo viên đã ẩn điểm số và đáp án sau khi nộp bài/)
    ).toBeTruthy()
    expect(screen.queryByText("Số câu đúng")).toBeNull()
    expect(screen.queryByText("Số câu sai")).toBeNull()
    expect(container.textContent).not.toContain("0/2")
    expect(container.textContent).not.toContain("0%")
  })

  it("ẩn thông báo chờ chấm Writing khi showScore=false trên bài thi Writing-only scoreMode='raw'", () => {
    mockResult({
      attemptId: "att-hidden-writing",
      examTitle: "Hidden Writing Raw",
      status: "submitted",
      showScore: false,
      examKind: "mock",
      scoreMode: "raw",
      scores: {},
      writingReview: null,
      details: [
        {
          questionId: "w1",
          skill: "writing",
          groupType: "writing_task_1",
          studentAnswer: "My essay",
          acceptedAnswers: [],
          isCorrect: false,
        },
      ],
    })

    render(<ExamSubmittedPage />)

    expect(
      screen.getByText(/Giáo viên đã ẩn điểm số và đáp án sau khi nộp bài/)
    ).toBeTruthy()
    expect(screen.queryByText("Số bài viết")).toBeNull()
    expect(screen.queryByText(/Writing sẽ được giáo viên chấm/)).toBeNull()
  })

  it("hiển thị 'Chờ chấm Writing' và thông báo chờ chấm (không hiện ẩn điểm) cho bài thi Writing-only band mock có showScore=true", () => {
    mockResult({
      attemptId: "att-band-writing-only",
      examTitle: "Mock Writing Only Band",
      status: "submitted",
      showScore: true,
      examKind: "mock",
      scoreMode: "band",
      scores: {},
      writingReview: null,
      details: [
        {
          questionId: "w1",
          skill: "writing",
          groupType: "writing_task_1",
          studentAnswer: "The chart illustrates...",
          acceptedAnswers: [],
          isCorrect: false,
        },
      ],
    })

    render(<ExamSubmittedPage />)

    expect(screen.getAllByText("Chờ chấm Writing")).toHaveLength(2)
    expect(screen.getByText(/Writing sẽ được giáo viên chấm/)).toBeTruthy()
    expect(
      screen.queryByText(/Giáo viên đã ẩn điểm số và đáp án sau khi nộp bài/)
    ).toBeNull()
  })
})
