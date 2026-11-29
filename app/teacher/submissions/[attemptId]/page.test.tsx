import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import TeacherSubmissionDetailPage from "./page"
import {
  useAttemptEventsQuery,
  useAttemptResultQuery,
  useAttemptReviewQuery,
} from "@/hooks/use-attempts"
import type { AttemptResult } from "@/lib/api/types"

const queryStore = new Map<string, string | null>()

vi.mock("next/navigation", () => ({
  useParams: () => ({ attemptId: "att-1" }),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("nuqs", () => ({
  parseAsString: {
    withDefault: (fallback: string) => ({ defaultValue: fallback }),
  },
  useQueryState: (key: string, parser?: { defaultValue?: string }) => {
    const initial = queryStore.has(key)
      ? (queryStore.get(key) ?? parser?.defaultValue ?? "answers")
      : (parser?.defaultValue ?? "answers")
    const [val, setVal] = React.useState<string>(initial)
    const setter = React.useCallback(
      (next: string | null) => {
        const resolved = next ?? parser?.defaultValue ?? "answers"
        queryStore.set(key, next)
        setVal(resolved)
        return Promise.resolve(new URLSearchParams())
      },
      [key, parser?.defaultValue]
    )
    return [val, setter] as const
  },
}))

vi.mock("@/hooks/use-attempts", () => ({
  useAttemptResultQuery: vi.fn(),
  useAttemptEventsQuery: vi.fn(),
  useAttemptReviewQuery: vi.fn(),
}))

vi.mock("@/features/exam-engine/components/attempt-review-view", () => ({
  AttemptReviewView: () => <div data-testid="attempt-review-view" />,
}))

function makeResult(overrides: Partial<AttemptResult> = {}): AttemptResult {
  return {
    attemptId: "att-1",
    examId: "exam-1",
    examTitle: "Cambridge 19 Mock 1",
    studentName: "Nguyen Van A",
    studentEmail: "a@example.com",
    status: "submitted",
    startedAt: "2026-11-25T08:00:00Z",
    submittedAt: "2026-11-25T09:00:00Z",
    durationSeconds: 3600,
    examKind: "mock",
    scoreMode: "band",
    scores: {
      listeningRaw: 30,
      listeningBand: 7.0,
      readingRaw: 32,
      readingBand: 7.5,
      writingBand: undefined,
      overallBand: undefined,
    },
    writingReview: null,
    details: [
      {
        questionId: "q-1",
        questionNumber: 1,
        skill: "listening",
        studentAnswer: "library",
        acceptedAnswers: ["library"],
        isCorrect: true,
      },
      {
        questionId: "q-2",
        questionNumber: 2,
        skill: "reading",
        studentAnswer: "FALSE",
        acceptedAnswers: ["TRUE"],
        isCorrect: false,
      },
      {
        questionId: "w-1",
        questionNumber: 1,
        skill: "writing",
        groupType: "writing_task1",
        studentAnswer: "The chart illustrates...",
        acceptedAnswers: [],
        isCorrect: false,
      },
    ],
    ...overrides,
  }
}

describe("TeacherSubmissionDetailPage (/teacher/submissions/[attemptId])", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    queryStore.clear()

    vi.mocked(useAttemptEventsQuery).mockReturnValue({
      data: {
        events: [
          {
            id: "ev-1",
            type: "TAB_SWITCH",
            timestamp: "2026-11-25T08:10:00Z",
          },
        ],
        suspicious: true,
        summary: { totalEvents: 1, tabSwitchOrBlur: 1, paste: 0, fullscreenExit: 0 },
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useAttemptEventsQuery>)

    vi.mocked(useAttemptReviewQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useAttemptReviewQuery>)
  })

  afterEach(() => {
    cleanup()
  })

  it("hiển thị CTA 'Chấm Writing' và callout chờ chấm khi Writing chưa chấm", () => {
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: makeResult(),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptResultQuery>)

    render(<TeacherSubmissionDetailPage />)

    expect(screen.getByText("Bài viết Writing đang chờ chấm")).toBeTruthy()
    const gradeLinks = screen.getAllByRole("link", { name: /Chấm Writing/i })
    expect(gradeLinks.length).toBeGreaterThanOrEqual(2)
    expect(
      gradeLinks.every((el) => el.getAttribute("href") === "/teacher/grading/att-1")
    ).toBe(true)
  })

  it("hiển thị breakdown Task 1, Task 2, nhận xét chung và CTA 'Xem / Sửa chấm Writing' khi đã chấm", () => {
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: makeResult({
        scores: {
          listeningRaw: 30,
          listeningBand: 7.0,
          readingRaw: 32,
          readingBand: 7.5,
          writingBand: 6.5,
          overallBand: 7.0,
        },
        writingReview: {
          id: "rev-1",
          attemptId: "att-1",
          task1: { score: 6.0, comment: "Overview rõ ràng" },
          task2: { score: 7.0, comment: "Lập luận mạch lạc" },
          overallWritingScore: 6.5,
          generalFeedback: "Cần chú ý thêm collocations.",
          createdAt: "2026-11-25T10:00:00Z",
          updatedAt: "2026-11-25T10:00:00Z",
        },
      }),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptResultQuery>)

    render(<TeacherSubmissionDetailPage />)

    expect(screen.getByText(/Đánh giá & Nhận xét Writing/i)).toBeTruthy()
    expect(screen.getByText("Band tổng")).toBeTruthy()
    expect(screen.queryByText("Overall")).toBeNull()
    expect(screen.getByText("Band 6.0")).toBeTruthy()
    expect(screen.getByText("Overview rõ ràng")).toBeTruthy()
    expect(screen.getByText("Lập luận mạch lạc")).toBeTruthy()
    expect(screen.getByText("Cần chú ý thêm collocations.")).toBeTruthy()

    const editLinks = screen.getAllByRole("link", { name: /Xem \/ Sửa chấm Writing/i })
    expect(editLinks.length).toBeGreaterThanOrEqual(1)
    expect(
      editLinks.every((el) => el.getAttribute("href") === "/teacher/grading/att-1")
    ).toBe(true)
  })

  it("dùng nhãn 'Học sinh:' thay vì 'Bạn:' và hiển thị dòng thời gian ở tab log", () => {
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: makeResult(),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptResultQuery>)

    render(<TeacherSubmissionDetailPage />)

    expect(screen.queryByText(/^Bạn:/)).toBeNull()
    expect(screen.getAllByText(/^Học sinh:/).length).toBeGreaterThanOrEqual(1)

    const logTab = screen.getByRole("tab", { name: /Nhật ký hành vi/i })
    fireEvent.mouseDown(logTab)
    fireEvent.click(logTab)

    expect(screen.getByText("Rời tab / chuyển cửa sổ")).toBeTruthy()
  })

  it("lọc danh sách câu trả lời theo ToggleGroup (Sai / Đúng / Bỏ trống / Tất cả)", () => {
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: makeResult(),
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptResultQuery>)

    render(<TeacherSubmissionDetailPage />)

    expect(screen.getByText("library")).toBeTruthy()
    expect(screen.getByText("FALSE")).toBeTruthy()

    fireEvent.click(screen.getByRole("radio", { name: /Đúng/i }))
    expect(screen.getByText("library")).toBeTruthy()
    expect(screen.queryByText("FALSE")).toBeNull()

    fireEvent.click(screen.getByRole("radio", { name: /Sai/i }))
    expect(screen.getByText("FALSE")).toBeTruthy()
    expect(screen.queryByText("library")).toBeNull()
  })
})
