import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import PracticeLobbyPage from "./page"
import { getExamDetailApi } from "@/lib/api/attempts"
import { ApiError } from "@/lib/api/client"
import type { CandidateExam } from "@/lib/api/types"

const mockReplace = vi.fn()
const mockStartMutateAsync = vi.fn()
const mockUseMyAttemptsQuery = vi.fn()

vi.mock("next/navigation", () => ({
  useParams: () => ({ examId: "exam-p1" }),
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    info: vi.fn(),
    success: vi.fn(),
  },
}))

vi.mock("@/components/layout/brand-logo", () => ({
  BrandLogo: ({ href }: { href?: string }) => (
    <a href={href ?? "/"} data-testid="brand-logo">
      IELTS LOVERs
    </a>
  ),
}))

vi.mock("@/hooks/use-attempts", () => ({
  useMyAttemptsQuery: (...args: unknown[]) => mockUseMyAttemptsQuery(...args),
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

const mixedExam: CandidateExam = {
  id: "exam-p1",
  title: "Reading & Writing Practice",
  durationMinutes: 45,
  kind: "practice",
  sections: [
    {
      skill: "reading",
      part: 1,
      title: "Reading",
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
    {
      skill: "writing",
      part: 1,
      title: "Writing",
      questionGroups: [
        {
          id: "g2",
          groupType: "writing_task_1",
          instructions: "",
          config: {},
          questions: [{ id: "q2", questionNumber: 2, prompt: "Q2" }],
        },
      ],
    },
  ],
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe("PracticeLobbyPage (/exam/start/practice/[examId])", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal("Audio", StubAudio as unknown as typeof Audio)
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [] },
    })
    mockStartMutateAsync.mockResolvedValue({ attemptId: "att-new" })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it("renders BrandLogo href='/student', multi-skill label, and starts fresh practice", async () => {
    vi.mocked(getExamDetailApi).mockResolvedValue(mixedExam)

    renderWithQuery(<PracticeLobbyPage />)

    const logo = await screen.findByTestId("brand-logo")
    expect(logo.getAttribute("href")).toBe("/student")
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Reading & Writing Practice"
    )
    expect(screen.getByText("Reading · Writing")).toBeTruthy()

    const startBtn = screen.getByRole("button", { name: "Bắt đầu luyện tập" })
    fireEvent.click(startBtn)

    await waitFor(() => {
      expect(mockStartMutateAsync).toHaveBeenCalledWith({
        examId: "exam-p1",
        practiceMode: undefined,
        timerMode: "default",
      })
      expect(mockReplace).toHaveBeenCalledWith("/exam/att-new")
    })
  })

  it("renders retry button on load error and calls refetch", async () => {
    vi.mocked(getExamDetailApi)
      .mockRejectedValueOnce(new ApiError(500, "INTERNAL", "Lỗi kết nối máy chủ"))
      .mockResolvedValueOnce(mixedExam)

    renderWithQuery(<PracticeLobbyPage />)

    expect(await screen.findByText("Lỗi kết nối máy chủ")).toBeTruthy()
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Không thể mở bài luyện tập"
    )

    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }))
    expect(await screen.findByText("Reading & Writing Practice")).toBeTruthy()
  })

  it("shows active practice resume banner and 'Tiếp tục luyện tập' link when unexpired practice attempt exists", async () => {
    vi.mocked(getExamDetailApi).mockResolvedValue(mixedExam)
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "att-1",
            assignmentId: null,
            status: "in_progress",
            startedAt: new Date(Date.now() - 60_000).toISOString(),
            expiresAt: new Date(Date.now() + 20 * 60_000).toISOString(),
            submittedAt: null,
            scores: {},
            exam: { id: "exam-p1", title: "Reading & Writing Practice", durationMinutes: 45 },
          },
        ],
      },
    })

    renderWithQuery(<PracticeLobbyPage />)

    expect(await screen.findByText("Bạn đang có bài luyện tập chưa nộp")).toBeTruthy()
    const resumeLink = screen.getByRole("link", { name: "Tiếp tục luyện tập" })
    expect(resumeLink.getAttribute("href")).toBe("/exam/att-1")
  })

  it("shows conflicting assignment warning and disables free start when assigned attempt is active", async () => {
    vi.mocked(getExamDetailApi).mockResolvedValue(mixedExam)
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "att-asg",
            assignmentId: "asg-99",
            status: "in_progress",
            startedAt: new Date(Date.now() - 60_000).toISOString(),
            expiresAt: new Date(Date.now() + 20 * 60_000).toISOString(),
            submittedAt: null,
            scores: {},
            exam: { id: "exam-p1", title: "Reading & Writing Practice", durationMinutes: 45 },
          },
        ],
      },
    })

    renderWithQuery(<PracticeLobbyPage />)

    expect(
      await screen.findByText("Đang có bài tập được giao chưa nộp cho đề này")
    ).toBeTruthy()
    const conflictLink = screen.getByRole("link", { name: "Tiếp tục bài tập được giao" })
    expect(conflictLink.getAttribute("href")).toBe("/exam/att-asg")
    const startBtn = screen.getByRole("button", {
      name: "Bắt đầu luyện tập",
    }) as HTMLButtonElement
    expect(startBtn.disabled).toBe(true)
  })
})
