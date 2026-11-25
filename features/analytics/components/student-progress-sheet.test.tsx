import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { StudentProgressSheet } from "./student-progress-sheet"
import type { ClassRosterStudent } from "@/lib/api/types"

const mockUseStudentProgressQuery = vi.fn()

vi.mock("@/hooks/use-analytics", () => ({
  useStudentProgressQuery: (...args: unknown[]) => mockUseStudentProgressQuery(...args),
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  SheetContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SheetTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  SheetDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
}))

const sampleStudent: ClassRosterStudent = {
  id: "stu-1",
  fullName: "Nguyễn Văn An",
  email: "an@example.com",
  targetBand: 7.0,
  overall: 6.5,
  listening: 6.5,
  reading: 7.0,
  writing: 6.0,
  attemptsCount: 3,
}

beforeEach(() => {
  mockUseStudentProgressQuery.mockReset()
})

afterEach(() => {
  cleanup()
})

describe("StudentProgressSheet", () => {
  it("filters out points with null overall so 0 is never plotted on AreaChart", () => {
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        points: [
          { attemptId: "a1", submittedAt: "2026-11-01T10:00:00Z", overall: null },
          { attemptId: "a2", submittedAt: "2026-11-02T10:00:00Z", overall: 6.5 },
          { attemptId: "a3", submittedAt: "2026-11-03T10:00:00Z", overall: 7.0 },
        ],
      },
      refetch: vi.fn(),
    })

    const { container } = render(
      <StudentProgressSheet student={sampleStudent} onClose={vi.fn()} />
    )

    // AreaChart has a <linearGradient> inside <defs> — Radar/Radial do not
    const areaSvg = container.querySelector("linearGradient")?.closest("svg")
    expect(areaSvg).toBeTruthy()
    const circles = areaSvg?.querySelectorAll("circle") ?? []
    expect(circles).toHaveLength(2)
    expect(container.textContent).not.toContain("(0)")
    expect(container.textContent).toContain("(6.5)")
    expect(container.textContent).toContain("(7)")
  })

  it("renders empty state when all points have null overall", () => {
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        points: [
          { attemptId: "a1", submittedAt: "2026-11-01T10:00:00Z", overall: null },
          { attemptId: "a2", submittedAt: "2026-11-02T10:00:00Z", overall: undefined },
        ],
      },
      refetch: vi.fn(),
    })

    const { container } = render(
      <StudentProgressSheet student={sampleStudent} onClose={vi.fn()} />
    )

    expect(screen.getByText("Chưa có dữ liệu điểm Overall.")).toBeTruthy()
    expect(container.querySelector("linearGradient")).toBeNull()
  })

  it("lowers AreaChart min bound to 0 when valid overall scores are below 4", () => {
    mockUseStudentProgressQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        points: [
          { attemptId: "a1", submittedAt: "2026-11-01T10:00:00Z", overall: 3.5 },
          { attemptId: "a2", submittedAt: "2026-11-02T10:00:00Z", overall: 4.5 },
        ],
      },
      refetch: vi.fn(),
    })

    const { container } = render(
      <StudentProgressSheet student={sampleStudent} onClose={vi.fn()} />
    )

    const areaSvg = container.querySelector("linearGradient")?.closest("svg")
    expect(areaSvg).toBeTruthy()
    const circles = Array.from(areaSvg?.querySelectorAll("circle") ?? [])
    expect(circles).toHaveLength(2)
    for (const circle of circles) {
      const cy = Number(circle.getAttribute("cy"))
      expect(cy).toBeGreaterThanOrEqual(0)
      expect(cy).toBeLessThanOrEqual(160)
    }
  })
})
