import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { ProgressHistoryTable } from "./progress-history-table"

const mockUseMyAttemptsQuery = vi.fn()
const mockSetPage = vi.fn()
const mockSetExamKind = vi.fn()
const mockSetSkill = vi.fn()
const mockSetSearchQuery = vi.fn()
const mockSetStatus = vi.fn()
const mockSetExamId = vi.fn()
let mockQueryState: Record<string, string | number> = {}

vi.mock("nuqs", () => ({
  parseAsInteger: {
    withDefault: (def: number) => ({ defaultValue: def }),
  },
  parseAsString: {
    withDefault: (def: string) => ({ defaultValue: def }),
  },
  useQueryState: (key: string, parser: { defaultValue: string | number }) => {
    const val = key in mockQueryState ? mockQueryState[key] : parser.defaultValue
    if (key === "page") return [val, mockSetPage]
    if (key === "examKind") return [val, mockSetExamKind]
    if (key === "skill") return [val, mockSetSkill]
    if (key === "historySearch") return [val, mockSetSearchQuery]
    if (key === "status") return [val, mockSetStatus]
    if (key === "examId") return [val, mockSetExamId]
    return [val, vi.fn()]
  },
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("@/hooks/use-attempts", () => ({
  useMyAttemptsQuery: (...args: unknown[]) => mockUseMyAttemptsQuery(...args),
}))

beforeAll(() => {
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {}
  }
})

beforeEach(() => {
  mockUseMyAttemptsQuery.mockReset()
  mockSetPage.mockReset()
  mockSetExamKind.mockReset()
  mockSetSkill.mockReset()
  mockSetSearchQuery.mockReset()
  mockSetStatus.mockReset()
  mockSetExamId.mockReset()
  mockQueryState = {}
})

afterEach(() => {
  cleanup()
})

describe("ProgressHistoryTable", () => {
  it("uses a single useMyAttemptsQuery call with combined status and server pagination", () => {
    mockQueryState = { page: 2 }
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      data: {
        items: [
          {
            id: "att-1",
            status: "submitted",
            submittedAt: "2026-11-10T10:00:00Z",
            examKind: "mock",
            scoringMode: "band",
            exam: {
              id: "ex-1",
              title: "Mock Test 01",
              kind: "mock",
              skills: ["listening", "reading"],
            },
            scores: { listeningBand: 7.0, readingBand: 7.5, overallBand: 7.5 },
          },
        ],
        pagination: { total: 25, page: 2, limit: 10, totalPages: 3 },
      },
    })

    render(<ProgressHistoryTable isStudent fallbackPoints={[]} />)

    // Single query call — never dual calls for "submitted" and "expired"
    expect(mockUseMyAttemptsQuery).toHaveBeenCalledTimes(1)
    expect(mockUseMyAttemptsQuery).toHaveBeenCalledWith({
      status: "submitted,expired",
      page: 2,
      limit: 10,
    })

    expect(
      screen.getByText(
        (_, el) =>
          el?.tagName === "SPAN" &&
          (el.textContent?.includes("2 / 3") ?? false)
      ).textContent
    ).toContain("2 / 3")
    expect(screen.getByText(/25/)).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /Trang trước/i }))
    expect(mockSetPage).toHaveBeenCalledWith(1)

    fireEvent.click(screen.getByRole("button", { name: /Trang sau/i }))
    expect(mockSetPage).toHaveBeenCalledWith(3)
  })

  it("clamps invalid page < 1 to 1, handles null exam safely, and distinguishes raw attempts from pending writing", () => {
    mockQueryState = { page: 0 }
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      data: {
        items: [
          // 1. Raw L/R practice attempt missing exam.skills -> must NOT show "Chờ chấm Writing"
          {
            id: "att-raw-no-skills",
            status: "submitted",
            submittedAt: "2026-11-12T10:00:00Z",
            examKind: "practice",
            scoringMode: "raw",
            correctCount: 8,
            wrongCount: 2,
            blankCount: 0,
            totalPoints: 10,
            exam: { id: "ex-raw", title: "Reading Mini Drill", kind: "practice" },
            scores: {},
          },
          // 2. Writing-only raw practice attempt -> must NOT render "0/0"
          {
            id: "att-writing-raw",
            status: "submitted",
            submittedAt: "2026-11-11T10:00:00Z",
            examKind: "practice",
            scoringMode: "raw",
            correctCount: 0,
            wrongCount: 0,
            blankCount: 0,
            totalPoints: 0,
            exam: {
              id: "ex-w",
              title: "Writing Task 2 Drill",
              kind: "practice",
              skills: ["writing"],
            },
            scores: {},
          },
          // 3. Deleted exam (att.exam === null) -> fallback title "Bài thi"
          {
            id: "att-null-exam",
            status: "expired",
            submittedAt: "2026-11-09T10:00:00Z",
            examKind: "mock",
            scoringMode: "band",
            exam: null,
            scores: { listeningBand: 6.5, readingBand: 6.5, overallBand: 6.5 },
          },
        ],
        pagination: { total: 3, page: 1, limit: 10, totalPages: 1 },
      },
    })

    const { container } = render(
      <ProgressHistoryTable isStudent fallbackPoints={[]} />
    )

    expect(mockUseMyAttemptsQuery).toHaveBeenCalledWith({
      status: "submitted,expired",
      page: 1,
      limit: 10,
    })

    expect(screen.getByText("8/10 (80%)")).toBeTruthy()
    expect(screen.getByText("Đã chấm xong")).toBeTruthy()

    expect(container.textContent).not.toContain("0/0")
    expect(screen.getAllByText("Chờ chấm Writing").length).toBeGreaterThanOrEqual(1)

    expect(screen.getByText("Bài thi")).toBeTruthy()
    expect(screen.getByText("Hết giờ")).toBeTruthy()
  })

  it("renders band for practice attempts configured with scoringMode='band' and rawScore fallback without correctCount", () => {
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      data: {
        items: [
          {
            id: "att-practice-band",
            status: "submitted",
            submittedAt: "2026-11-12T10:00:00Z",
            examKind: "practice",
            scoringMode: "band",
            correctCount: 30,
            wrongCount: 10,
            blankCount: 0,
            exam: {
              id: "ex-pb",
              title: "Practice Band Reading",
              kind: "practice",
              skills: ["reading"],
            },
            scores: { readingBand: 7.0, overallBand: 7.0 },
          },
          {
            id: "att-raw-fallback",
            status: "submitted",
            submittedAt: "2026-11-11T10:00:00Z",
            examKind: "practice",
            scoringMode: "raw",
            rawScore: 15,
            totalPoints: 20,
            percentage: 75,
            exam: {
              id: "ex-rf",
              title: "Listening Raw Fallback",
              kind: "practice",
              skills: ["listening"],
            },
            scores: {},
          },
        ],
        pagination: { total: 2, page: 1, limit: 10, totalPages: 1 },
      },
    })

    const { container } = render(
      <ProgressHistoryTable isStudent fallbackPoints={[]} />
    )

    expect(screen.getByText("Practice Band Reading")).toBeTruthy()
    expect(screen.getAllByText("7.0").length).toBeGreaterThanOrEqual(2)
    expect(container.textContent).not.toContain("30/40")
    expect(screen.getByText("15/20 (75%)")).toBeTruthy()
  })

  it("forwards examKind, skill, status, examId, and search params to useMyAttemptsQuery", () => {
    mockQueryState = {
      page: 1,
      examKind: "practice",
      skill: "reading",
      historySearch: "Cambridge",
      status: "submitted",
      examId: "ex-9",
    }
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      data: { items: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 1 } },
    })

    render(<ProgressHistoryTable isStudent fallbackPoints={[]} />)

    expect(mockUseMyAttemptsQuery).toHaveBeenCalledWith({
      status: "submitted",
      page: 1,
      limit: 10,
      examId: "ex-9",
      examKind: "practice",
      skill: "reading",
      search: "Cambridge",
    })
  })

  it("treats carried-over status and examId URL filters as active, renders clearable indicators, and resets them via resetFilters", () => {
    mockQueryState = {
      status: "submitted",
      examId: "ex-9",
    }
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      data: { items: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 1 } },
    })

    render(<ProgressHistoryTable isStudent fallbackPoints={[]} />)

    expect(screen.getByText("Trạng thái: Đã nộp")).toBeTruthy()
    expect(screen.getByText("Đề thi: ex-9")).toBeTruthy()
    expect(screen.getByText("Không tìm thấy bài làm phù hợp")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Xóa lọc trạng thái" }))
    expect(mockSetStatus).toHaveBeenCalledWith(null)
    expect(mockSetPage).toHaveBeenCalledWith(1)

    fireEvent.click(screen.getByRole("button", { name: "Xóa lọc đề thi" }))
    expect(mockSetExamId).toHaveBeenCalledWith(null)

    mockSetStatus.mockClear()
    mockSetExamId.mockClear()
    mockSetPage.mockClear()

    fireEvent.click(screen.getByRole("button", { name: "Đặt lại bộ lọc" }))
    expect(mockSetExamKind).toHaveBeenCalledWith(null)
    expect(mockSetSkill).toHaveBeenCalledWith(null)
    expect(mockSetSearchQuery).toHaveBeenCalledWith(null)
    expect(mockSetStatus).toHaveBeenCalledWith(null)
    expect(mockSetExamId).toHaveBeenCalledWith(null)
    expect(mockSetPage).toHaveBeenCalledWith(1)
  })

  it("does not treat default status='submitted,expired' as an active filter", () => {
    mockQueryState = {
      status: "submitted,expired",
    }
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      error: null,
      refetch: vi.fn(),
      data: { items: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 1 } },
    })

    render(<ProgressHistoryTable isStudent fallbackPoints={[]} />)

    expect(screen.queryByText(/Đang lọc:/)).toBeNull()
    expect(screen.getByText("Chưa có bài thi nào đã nộp")).toBeTruthy()
  })

  it("renders analytics.points fallback without calling useMyAttemptsQuery when isStudent=false", () => {
    render(
      <ProgressHistoryTable
        isStudent={false}
        fallbackPoints={[
          {
            attemptId: "att-staff-1",
            examId: "ex-1",
            examTitle: "Cambridge 19 Mock 1",
            submittedAt: "2026-11-15T08:00:00Z",
            listening: 7.5,
            reading: 8.0,
            writing: 6.5,
            overall: 7.5,
            examKind: "mock",
          },
        ]}
      />
    )

    expect(mockUseMyAttemptsQuery).not.toHaveBeenCalled()
    expect(screen.getByText("Cambridge 19 Mock 1")).toBeTruthy()
    const link = screen.getByRole("link", { name: "Xem bài nộp" })
    expect(link.getAttribute("href")).toBe("/teacher/submissions/att-staff-1")
  })
})
