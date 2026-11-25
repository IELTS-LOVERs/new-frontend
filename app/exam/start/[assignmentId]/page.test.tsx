import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import ExamLobbyPage from "./page"
import { useMyAssignmentsQuery } from "@/hooks/use-assignments"
import { getExamDetailApi } from "@/lib/api/attempts"
import type { CandidateExam, MyAssignment } from "@/lib/api/types"

const mockReplace = vi.fn()
const mockStartMutateAsync = vi.fn()

vi.mock("next/navigation", () => ({
  useParams: () => ({ assignmentId: "assign-1" }),
  useRouter: () => ({ replace: mockReplace }),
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

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    info: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
  },
}))

vi.mock("@/components/layout/brand-logo", () => ({
  BrandLogo: () => <div data-testid="brand-logo" />,
}))

vi.mock("@/hooks/use-assignments", () => ({
  useMyAssignmentsQuery: vi.fn(),
}))

vi.mock("@/hooks/use-attempts", () => ({
  useStartAttemptMutation: () => ({
    mutateAsync: mockStartMutateAsync,
    isPending: false,
  }),
}))

vi.mock("@/lib/api/attempts", () => ({
  getExamDetailApi: vi.fn(),
}))

class StubAudio {
  preload = ""
  src = ""
  currentTime = 0
  onended: (() => void) | null = null
  pause = vi.fn()
  play = vi.fn().mockResolvedValue(undefined)
}

const assignmentFixture: MyAssignment = {
  id: "assign-1",
  examId: "exam-1",
  examTitle: "Test Assignment",
  durationMinutes: 60,
  teacherName: "Teacher A",
  className: "IELTS 7.0",
  deadline: null,
  submissionStatus: "not_started",
  attemptId: null,
  scores: null,
}

function makeExam(kind: "mock" | "practice"): CandidateExam {
  return {
    id: "exam-1",
    title: "Test Exam",
    durationMinutes: 60,
    kind,
    sections: [
      {
        skill: "reading",
        part: 1,
        title: "Reading 1",
        questionGroups: [
          {
            id: "g1",
            groupType: "short_answer",
            instructions: "",
            config: {},
            questions: [{ id: "q1", questionNumber: 1, prompt: "Q1" }],
          },
        ],
      },
    ],
  }
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe("ExamLobbyPage (/exam/start/[assignmentId])", () => {
  const requestFullscreenSpy = vi.fn().mockResolvedValue(undefined)

  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal("Audio", StubAudio as unknown as typeof Audio)
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      writable: true,
      value: requestFullscreenSpy,
    })
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [assignmentFixture],
      isLoading: false,
      isSuccess: true,
      isError: false,
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    mockStartMutateAsync.mockResolvedValue({ attemptId: "att-new" })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it("gọi requestFullscreen khi exam.kind === 'mock'", async () => {
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    const checkbox = await screen.findByRole("checkbox")
    fireEvent.click(checkbox)
    fireEvent.click(screen.getByRole("button", { name: /Bắt đầu làm bài thi/ }))

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith("/exam/att-new")
    )
    expect(requestFullscreenSpy).toHaveBeenCalledTimes(1)
  })

  it("KHÔNG gọi requestFullscreen khi exam.kind === 'practice'", async () => {
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("practice"))

    renderWithQuery(<ExamLobbyPage />)

    const checkbox = await screen.findByRole("checkbox")
    fireEvent.click(checkbox)
    fireEvent.click(screen.getByRole("button", { name: /Bắt đầu làm bài thi/ }))

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith("/exam/att-new")
    )
    expect(requestFullscreenSpy).not.toHaveBeenCalled()
  })
})
