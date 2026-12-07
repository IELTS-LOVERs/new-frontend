import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PracticeHistoryDrawer } from "./practice-history-drawer"

const mockUseMyAttemptsQuery = vi.fn()

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
  }: {
    href: string
    children: React.ReactNode
    onClick?: () => void
  }) => (
    <a href={href} onClick={onClick}>
      {children}
    </a>
  ),
}))

vi.mock("@/hooks/use-attempts", () => ({
  useMyAttemptsQuery: (...args: unknown[]) => mockUseMyAttemptsQuery(...args),
}))

afterEach(() => {
  cleanup()
})

beforeEach(() => {
  mockUseMyAttemptsQuery.mockReset()
})

describe("PracticeHistoryDrawer (mode='exam')", () => {
  it("queries attempts for examId, renders attempts table, and masks score when showScore=false", () => {
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
      data: {
        items: [
          {
            id: "att-2",
            exam: {
              id: "exam-1",
              title: "Cam 18 Test 1 Passage 1",
              durationMinutes: 20,
              kind: "practice",
              skills: ["reading"],
            },
            assignmentId: "asg-1",
            startedAt: "2026-12-06T08:00:00Z",
            expiresAt: "2026-12-06T08:20:00Z",
            submittedAt: "2026-12-06T08:15:00Z",
            durationSeconds: 900,
            status: "submitted",
            examKind: "practice",
            scoringMode: "raw",
            showScore: false,
            scores: {},
          },
          {
            id: "att-1",
            exam: {
              id: "exam-1",
              title: "Cam 18 Test 1 Passage 1",
              durationMinutes: 20,
              kind: "practice",
              skills: ["reading"],
            },
            assignmentId: null,
            startedAt: "2026-12-05T08:00:00Z",
            expiresAt: "2026-12-05T08:20:00Z",
            submittedAt: "2026-12-05T08:12:30Z",
            durationSeconds: 750,
            status: "submitted",
            examKind: "practice",
            scoringMode: "raw",
            showScore: true,
            scores: { readingRaw: 11 },
            correctCount: 11,
            wrongCount: 2,
            blankCount: 0,
            totalPoints: 13,
          },
        ],
        pagination: { total: 2, page: 1, limit: 20, totalPages: 1 },
      },
    })

    render(
      <PracticeHistoryDrawer
        open
        onOpenChange={vi.fn()}
        activeSkill="reading"
        mode="exam"
        examId="exam-1"
        examTitle="Cam 18 Test 1 Passage 1"
      />
    )

    expect(mockUseMyAttemptsQuery).toHaveBeenCalledWith(
      {
        examId: "exam-1",
        status: "submitted,expired",
        limit: 20,
      },
      true
    )

    expect(screen.getByText(/Cam 18 Test 1 Passage 1/)).toBeTruthy()
    expect(screen.getByText("Lần")).toBeTruthy()
    expect(screen.getByText("Ngày nộp")).toBeTruthy()
    expect(screen.getByText("Thời lượng")).toBeTruthy()
    expect(screen.getByText("Kết quả")).toBeTruthy()

    // Visible attempt score
    expect(screen.getByText("11/13 (85%)")).toBeTruthy()
    expect(screen.getByText("12 phút 30 giây")).toBeTruthy()

    // Hidden score attempt (showScoreAfterSubmit === false)
    expect(screen.getByText("Đã nộp · Chưa công bố điểm")).toBeTruthy()
    expect(screen.queryByText(/readingRaw/)).toBeNull()

    const reviewLinks = screen.getAllByRole("link", { name: "Xem lại" })
    expect(reviewLinks).toHaveLength(2)
    expect(reviewLinks[0].getAttribute("href")).toBe("/student/results/att-2")
    expect(reviewLinks[1].getAttribute("href")).toBe("/student/results/att-1")
  })

  it("renders empty state and retry error state in exam mode", () => {
    const refetch = vi.fn()
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("fail"),
      refetch,
      data: undefined,
    })

    const { rerender } = render(
      <PracticeHistoryDrawer
        open
        onOpenChange={vi.fn()}
        activeSkill="reading"
        mode="exam"
        examId="exam-1"
        examTitle="Cam 18 Test 1 Passage 1"
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }))
    expect(refetch).toHaveBeenCalledTimes(1)

    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      error: null,
      refetch,
      data: { items: [], pagination: { total: 0, page: 1, limit: 20, totalPages: 1 } },
    })

    rerender(
      <PracticeHistoryDrawer
        open
        onOpenChange={vi.fn()}
        activeSkill="reading"
        mode="exam"
        examId="exam-1"
        examTitle="Cam 18 Test 1 Passage 1"
      />
    )

    expect(screen.getByText(/Chưa có lịch sử làm bài/i)).toBeTruthy()
  })
})
