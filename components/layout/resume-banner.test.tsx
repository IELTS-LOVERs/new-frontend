import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ResumeBanner } from "./resume-banner"

let mockPathname = "/student"
const mockUseMyAttemptsQuery = vi.fn()

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("@/hooks/use-attempts", () => ({
  useMyAttemptsQuery: (...args: unknown[]) => mockUseMyAttemptsQuery(...args),
}))

const futureIso = (minutesAhead = 30) =>
  new Date(Date.now() + minutesAhead * 60_000).toISOString()

const pastIso = (minutesAgo = 10) =>
  new Date(Date.now() - minutesAgo * 60_000).toISOString()

describe("ResumeBanner", () => {
  beforeEach(() => {
    mockPathname = "/student/practice"
    mockUseMyAttemptsQuery.mockReset()
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [] },
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("does NOT render and disables query when pathname is outside /student/* or on exact /student", () => {
    mockPathname = "/student"
    const studentOverview = render(<ResumeBanner />)
    expect(mockUseMyAttemptsQuery).toHaveBeenCalledWith(
      { status: "in_progress", limit: 10 },
      false
    )
    expect(studentOverview.container.firstChild).toBeNull()

    cleanup()
    mockPathname = "/teacher/dashboard"
    const { container } = render(<ResumeBanner />)

    expect(mockUseMyAttemptsQuery).toHaveBeenCalledWith(
      { status: "in_progress", limit: 10 },
      false
    )
    expect(container.firstChild).toBeNull()

    cleanup()
    mockPathname = "/exam/att-1"
    const examRender = render(<ResumeBanner />)
    expect(mockUseMyAttemptsQuery).toHaveBeenLastCalledWith(
      { status: "in_progress", limit: 10 },
      false
    )
    expect(examRender.container.firstChild).toBeNull()
  })

  it("renders 'Luyện tập' badge, title, duration, and link for an active free practice attempt", () => {
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "att-practice-1",
            assignmentId: null,
            examKind: "practice",
            status: "in_progress",
            startedAt: pastIso(5),
            expiresAt: futureIso(25),
            submittedAt: null,
            scores: {},
            exam: {
              id: "ex-p1",
              title: "Reading Practice Test 3",
              durationMinutes: 20,
              kind: "practice",
            },
          },
        ],
      },
    })

    render(<ResumeBanner />)

    expect(mockUseMyAttemptsQuery).toHaveBeenCalledWith(
      { status: "in_progress", limit: 10 },
      true
    )
    expect(screen.getByText("Luyện tập")).toBeTruthy()
    expect(screen.getByText("Reading Practice Test 3")).toBeTruthy()
    expect(screen.getByText(/20 phút/)).toBeTruthy()
    const link = screen.getByRole("link", { name: /Tiếp tục/i })
    expect(link.getAttribute("href")).toBe("/exam/att-practice-1")
  })

  it("renders 'Bài thi được giao' badge and link for an active assigned mock attempt", () => {
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "att-mock-1",
            assignmentId: "asg-1",
            examKind: "mock",
            status: "in_progress",
            startedAt: pastIso(10),
            expiresAt: futureIso(50),
            submittedAt: null,
            scores: {},
            exam: {
              id: "ex-m1",
              title: "Cambridge 19 Full Test",
              durationMinutes: 60,
              kind: "mock",
            },
          },
        ],
      },
    })

    render(<ResumeBanner />)

    expect(screen.getByText("Bài thi được giao")).toBeTruthy()
    expect(screen.getByText("Cambridge 19 Full Test")).toBeTruthy()
    expect(screen.getByText(/60 phút/)).toBeTruthy()
    expect(screen.getByRole("link", { name: /Tiếp tục/i }).getAttribute("href")).toBe(
      "/exam/att-mock-1"
    )
  })

  it("skips expired in_progress attempts and falls through to next unexpired attempt or null", () => {
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "att-expired",
            assignmentId: null,
            examKind: "practice",
            status: "in_progress",
            startedAt: pastIso(60),
            expiresAt: pastIso(5),
            submittedAt: null,
            scores: {},
            exam: {
              id: "ex-old",
              title: "Expired Session",
              durationMinutes: 30,
              kind: "practice",
            },
          },
          {
            id: "att-valid",
            assignmentId: "asg-2",
            examKind: "mock",
            status: "in_progress",
            startedAt: pastIso(2),
            expiresAt: futureIso(40),
            submittedAt: null,
            scores: {},
            exam: {
              id: "ex-new",
              title: "Valid Session",
              durationMinutes: 45,
              kind: "mock",
            },
          },
        ],
      },
    })

    render(<ResumeBanner />)

    expect(screen.queryByText("Expired Session")).toBeNull()
    expect(screen.getByText("Valid Session")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Tiếp tục/i }).getAttribute("href")).toBe(
      "/exam/att-valid"
    )

    cleanup()
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "att-only-expired",
            assignmentId: null,
            examKind: "practice",
            status: "in_progress",
            startedAt: pastIso(60),
            expiresAt: pastIso(1),
            submittedAt: null,
            scores: {},
            exam: {
              id: "ex-old",
              title: "Expired Only",
              durationMinutes: 30,
              kind: "practice",
            },
          },
        ],
      },
    })

    const { container } = render(<ResumeBanner />)
    expect(container.firstChild).toBeNull()
  })

  it("handles runtime null exam defensively without crashing", () => {
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "att-null-exam",
            assignmentId: null,
            examKind: "practice",
            status: "in_progress",
            startedAt: pastIso(2),
            expiresAt: futureIso(20),
            submittedAt: null,
            scores: {},
            exam: null,
          },
        ],
      },
    })

    const { container } = render(<ResumeBanner />)

    expect(screen.getByText("Bài thi")).toBeTruthy()
    expect(container.textContent).not.toContain("0 phút")
    expect(container.textContent).not.toContain("undefined phút")
    expect(screen.getByRole("link", { name: /Tiếp tục/i }).getAttribute("href")).toBe(
      "/exam/att-null-exam"
    )
  })
})
