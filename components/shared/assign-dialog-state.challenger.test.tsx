import { renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useAssignDialogState } from "./assign-dialog-state"

const mockUseExamsQuery = vi.fn()
const mockUseClassesQuery = vi.fn()
const mockUseClassDetailQuery = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

vi.mock("@/hooks/use-exams", () => ({
  useExamsQuery: (...args: unknown[]) => mockUseExamsQuery(...args),
}))

vi.mock("@/hooks/use-classes", () => ({
  useClassesQuery: (...args: unknown[]) => mockUseClassesQuery(...args),
  useClassDetailQuery: (...args: unknown[]) => mockUseClassDetailQuery(...args),
}))

vi.mock("@/hooks/use-assignments", () => ({
  useCreateAssignmentMutation: () => ({ mutateAsync: vi.fn() }),
  useBulkCreateAssignmentMutation: () => ({ mutateAsync: vi.fn() }),
}))

describe("AssignDialog picker placement exclusion Challenger", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseClassesQuery.mockReturnValue({ data: [], isLoading: false })
    mockUseClassDetailQuery.mockReturnValue({ data: undefined, isLoading: false })
  })

  it("excludes purpose === 'placement' exams from assignment picker publishedExams", () => {
    mockUseExamsQuery.mockReturnValue({
      isLoading: false,
      data: {
        items: [
          {
            id: "ex-std",
            title: "Mock Test 1",
            kind: "mock",
            purpose: "standard",
            status: "published",
            durationMinutes: 60,
          },
          {
            id: "ex-place",
            title: "Entrance Placement Test",
            kind: "mock",
            purpose: "placement",
            status: "published",
            durationMinutes: 90,
          },
        ],
      },
    })

    const { result } = renderHook(() =>
      useAssignDialogState({ open: true, onOpenChange: vi.fn() })
    )

    expect(result.current.publishedExams.map((e) => e.id)).toEqual(["ex-std"])
  })
})
