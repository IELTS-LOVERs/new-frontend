import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import StudentResultsListPage from "./page"

const mockUseMyAttemptsQuery = vi.fn()
const mockSetPage = vi.fn()
let mockRawPage = 1

vi.mock("nuqs", () => ({
  parseAsInteger: {
    withDefault: () => ({}),
  },
  useQueryState: () => [mockRawPage, mockSetPage],
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("@/hooks/use-attempts", () => ({
  useMyAttemptsQuery: (...args: unknown[]) => mockUseMyAttemptsQuery(...args),
}))

beforeEach(() => {
  mockUseMyAttemptsQuery.mockReset()
  mockSetPage.mockReset()
  mockRawPage = 1
})

afterEach(() => {
  cleanup()
})

describe("StudentResultsListPage", () => {
  it("uses a single useMyAttemptsQuery call with combined status and server pagination", () => {
    mockRawPage = 2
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
            exam: { id: "ex-1", title: "Mock Test 01", kind: "mock", skills: ["listening", "reading"] },
            scores: { listeningBand: 7.0, readingBand: 7.5, overallBand: 7.5 },
          },
        ],
        pagination: { total: 25, page: 2, limit: 10, totalPages: 3 },
      },
    })

    render(<StudentResultsListPage />)

    // Single query call — never dual calls for "submitted" and "expired"
    expect(mockUseMyAttemptsQuery).toHaveBeenCalledTimes(1)
    expect(mockUseMyAttemptsQuery).toHaveBeenCalledWith({
      status: "submitted,expired",
      page: 2,
      limit: 10,
    })

    expect(
      screen.getByText((_, el) => el?.tagName === "SPAN" && (el.textContent?.includes("2 / 3") ?? false)).textContent
    ).toContain("2 / 3")
    expect(screen.getByText(/25/)).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /Trang trước/i }))
    expect(mockSetPage).toHaveBeenCalledWith(1)

    fireEvent.click(screen.getByRole("button", { name: /Trang sau/i }))
    expect(mockSetPage).toHaveBeenCalledWith(3)
  })

  it("clamps invalid page < 1 to 1, handles null exam safely, and distinguishes raw attempts from pending writing", () => {
    mockRawPage = 0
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
            exam: { id: "ex-w", title: "Writing Task 2 Drill", kind: "practice", skills: ["writing"] },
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

    const { container } = render(<StudentResultsListPage />)

    expect(mockUseMyAttemptsQuery).toHaveBeenCalledWith({
      status: "submitted,expired",
      page: 1,
      limit: 10,
    })

    // Raw L/R attempt shows 8/10 (80%) and "Đã chấm xong" (not "Chờ chấm Writing")
    expect(screen.getByText("8/10 (80%)")).toBeTruthy()
    expect(screen.getByText("Đã chấm xong")).toBeTruthy()

    // Writing-only raw practice does not render "0/0" and shows "Chờ chấm Writing"
    expect(container.textContent).not.toContain("0/0")
    expect(screen.getByText("Chờ chấm Writing")).toBeTruthy()

    // Null exam renders fallback title "Bài thi" and expired status "Hết giờ"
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
            exam: { id: "ex-pb", title: "Practice Band Reading", kind: "practice", skills: ["reading"] },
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
            exam: { id: "ex-rf", title: "Listening Raw Fallback", kind: "practice", skills: ["listening"] },
            scores: {},
          },
        ],
        pagination: { total: 2, page: 1, limit: 10, totalPages: 1 },
      },
    })

    const { container } = render(<StudentResultsListPage />)

    expect(screen.getByText("Practice Band Reading")).toBeTruthy()
    expect(screen.getAllByText("7.0").length).toBeGreaterThanOrEqual(2)
    expect(container.textContent).not.toContain("30/40")
    expect(screen.getByText("15/20 (75%)")).toBeTruthy()
  })
})
