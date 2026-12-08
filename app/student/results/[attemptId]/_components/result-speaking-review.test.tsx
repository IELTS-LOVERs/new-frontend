import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ResultSpeakingReview } from "./result-speaking-review"
import { useAttemptRecordingsQuery } from "@/hooks/use-speaking"
import {
  useAiSpeakingFeedbackQuery,
  useRequestAiSpeakingFeedbackMutation,
} from "@/features/ai-feedback/use-ai-speaking-feedback"
import { useMyAiQuotaQuery } from "@/features/ai-feedback/use-ai-job"
import type { SpeakingEvaluation } from "@/lib/api/types"

vi.mock("@/hooks/use-speaking", () => ({
  useAttemptRecordingsQuery: vi.fn(),
}))

vi.mock("@/features/ai-feedback/use-ai-speaking-feedback", () => ({
  useAiSpeakingFeedbackQuery: vi.fn(),
  useRequestAiSpeakingFeedbackMutation: vi.fn(),
}))

vi.mock("@/features/ai-feedback/use-ai-job", () => ({
  useMyAiQuotaQuery: vi.fn(),
}))

vi.mock("@/features/billing/components/book-teacher-grading-button", () => ({
  BookTeacherGradingButton: () => (
    <button type="button" data-testid="book-teacher-grading-btn">
      Đặt giáo viên chấm
    </button>
  ),
}))

function renderWithQueryClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>
  )
}

const sampleEvaluation: SpeakingEvaluation = {
  id: "sp-eval-1",
  studentId: "stu-1",
  teacherId: "tch-1",
  classId: null,
  attemptId: "att-sp-1",
  evaluatedAt: "2026-12-08T10:00:00.000Z",
  overallBand: 7.5,
  criteria: { fc: 7.5, lr: 7.0, gra: 7.5, p: 8.0 },
  notes: "Phát âm rõ ràng và mạch lạc.",
  nextFocus: "Mở rộng collocations học thuật cho Part 3.",
}

describe("ResultSpeakingReview", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useAttemptRecordingsQuery).mockReturnValue({
      data: {
        items: [
          {
            id: "rec-1",
            attemptId: "att-sp-1",
            questionId: "q-1",
            part: 1,
            take: 1,
            isSelected: true,
            durationMs: 32000,
            url: "https://cdn.example.com/rec-1.webm",
            status: "uploaded",
          },
        ],
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptRecordingsQuery>)

    vi.mocked(useAiSpeakingFeedbackQuery).mockReturnValue({
      data: { feedback: null },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAiSpeakingFeedbackQuery>)

    vi.mocked(useRequestAiSpeakingFeedbackMutation).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useRequestAiSpeakingFeedbackMutation>)

    vi.mocked(useMyAiQuotaQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useMyAiQuotaQuery>)
  })

  afterEach(() => {
    cleanup()
  })

  it("hides scores, audio recordings, booking button, and AI tab completely when isScoreHidden=true", () => {
    const { container } = renderWithQueryClient(
      <ResultSpeakingReview
        attemptId="att-sp-1"
        hasSpeakingSection
        isScoreHidden
        speakingEvaluation={sampleEvaluation}
      />
    )

    expect(container.innerHTML).toBe("")
    expect(screen.queryByText(/Band tổng/)).toBeNull()
    expect(screen.queryByText("Phát âm rõ ràng và mạch lạc.")).toBeNull()
    expect(screen.queryByText("AI chấm Speaking")).toBeNull()
    expect(screen.queryByTestId("book-teacher-grading-btn")).toBeNull()
    expect(container.querySelector("audio")).toBeNull()
  })

  it("renders teacher evaluation in Vietnamese and audio recordings when isScoreHidden=false", () => {
    const { container } = renderWithQueryClient(
      <ResultSpeakingReview
        attemptId="att-sp-1"
        hasSpeakingSection
        isScoreHidden={false}
        speakingEvaluation={sampleEvaluation}
      />
    )

    expect(screen.getByText("Band tổng 7.5")).toBeTruthy()
    expect(screen.getByText("Độ trôi chảy & mạch lạc (FC)")).toBeTruthy()
    expect(screen.getByText("Vốn từ vựng (LR)")).toBeTruthy()
    expect(screen.getByText("Ngữ pháp (GRA)")).toBeTruthy()
    expect(screen.getByText("Phát âm (P)")).toBeTruthy()
    expect(screen.getByText("Phát âm rõ ràng và mạch lạc.")).toBeTruthy()
    expect(screen.getByText("Bản ghi âm đã nộp (1)")).toBeTruthy()
    const audioEl = container.querySelector("audio")
    expect(audioEl?.getAttribute("src")).toBe("https://cdn.example.com/rec-1.webm")
  })

  it("shows QueryError with retry button when recordingsQuery fails instead of hiding section", () => {
    const refetch = vi.fn()
    vi.mocked(useAttemptRecordingsQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Network failure"),
      refetch,
    } as unknown as ReturnType<typeof useAttemptRecordingsQuery>)

    renderWithQueryClient(
      <ResultSpeakingReview
        attemptId="att-sp-1"
        hasSpeakingSection
        isScoreHidden={false}
        speakingEvaluation={null}
      />
    )

    expect(screen.getByTestId("book-teacher-grading-btn")).toBeTruthy()
    expect(screen.getByText("Không tải được danh sách bản ghi âm đã nộp.")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
