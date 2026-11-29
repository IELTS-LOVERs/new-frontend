import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { StartExamDialog, type StartExamDialogTarget } from "./start-exam-dialog"
import { getExamDetailApi } from "@/lib/api/attempts"
import { ApiError } from "@/lib/api/client"
import { toast } from "sonner"
import type { CandidateExam, MyAssignment } from "@/lib/api/types"

const mockReplace = vi.fn()
const mockStartMutateAsync = vi.fn()
const mockUseMyAssignmentsQuery = vi.fn()
const mockUseMyAttemptsQuery = vi.fn()
const mockUseAttemptResultQuery = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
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
    warning: vi.fn(),
  },
}))

vi.mock("@/hooks/use-assignments", () => ({
  useMyAssignmentsQuery: (...args: unknown[]) => mockUseMyAssignmentsQuery(...args),
}))

vi.mock("@/hooks/use-attempts", () => ({
  useMyAttemptsQuery: (...args: unknown[]) => mockUseMyAttemptsQuery(...args),
  useAttemptResultQuery: (...args: unknown[]) => mockUseAttemptResultQuery(...args),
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
  examId: "exam-mock-1",
  examTitle: "Cambridge 18 Mock Test 1",
  durationMinutes: 60,
  teacherName: "Cô Lan",
  className: "IELTS 6.5",
  deadline: "2099-01-01T00:00:00.000Z",
  submissionStatus: "not_started",
  attemptId: null,
  scores: null,
  examKind: "mock",
}

function makeExam(
  kind: "mock" | "practice",
  skills: Array<"listening" | "reading" | "writing"> = ["listening", "reading"]
): CandidateExam {
  return {
    id: kind === "mock" ? "exam-mock-1" : "exam-prac-1",
    title: kind === "mock" ? "Cambridge 18 Mock Test 1" : "Reading Practice Set 3",
    durationMinutes: kind === "mock" ? 60 : 40,
    kind,
    sections: skills.map((skill, idx) => ({
      skill,
      part: idx + 1,
      title: `${skill} ${idx + 1}`,
      questionGroups: [
        {
          id: `g-${idx}`,
          groupType: skill === "writing" ? "writing_task_1" : "short_answer",
          instructions: "",
          config: {},
          questions: [{ id: `q-${idx}`, questionNumber: idx + 1, prompt: `Q${idx + 1}` }],
        },
      ],
    })),
  }
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

describe("StartExamDialog", () => {
  const requestFullscreenSpy = vi.fn().mockResolvedValue(undefined)

  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal("Audio", StubAudio as unknown as typeof Audio)
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      writable: true,
      value: requestFullscreenSpy,
    })
    mockUseMyAssignmentsQuery.mockReturnValue({
      data: [assignmentFixture],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    })
    mockUseAttemptResultQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    mockUseMyAttemptsQuery.mockReturnValue({
      data: { items: [] },
      isLoading: false,
      isError: false,
    })
    mockStartMutateAsync.mockResolvedValue({ attemptId: "att-123" })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it("không render khi target === null", () => {
    renderWithQuery(
      <StartExamDialog open onOpenChange={vi.fn()} target={null} />
    )
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("render bố cục split 2 cột cho assignment mock với SKILL_LABEL chuẩn, sound-check 1 chạm và yêu cầu xác nhận quy chế", async () => {
    vi.mocked(getExamDetailApi).mockResolvedValue(
      makeExam("mock", ["listening", "reading", "writing"])
    )
    const onOpenChange = vi.fn()
    const target: StartExamDialogTarget = {
      kind: "assignment",
      assignment: assignmentFixture,
    }

    renderWithQuery(
      <StartExamDialog open onOpenChange={onOpenChange} target={target} />
    )

    const dialog = await screen.findByRole("dialog")
    expect(dialog.getAttribute("data-size")).toBe("split")

    expect(await screen.findByText("Cambridge 18 Mock Test 1")).toBeTruthy()
    expect(screen.getByText("Listening")).toBeTruthy()
    expect(screen.getByText("Reading")).toBeTruthy()
    expect(screen.getByText("Writing")).toBeTruthy()

    const soundBtn = screen.getByRole("button", { name: "Phát âm thanh thử nghiệm" })
    fireEvent.click(soundBtn)
    await waitFor(() => {
      expect(screen.getByText("Đã kiểm tra")).toBeTruthy()
    })

    const startBtn = screen.getByRole("button", {
      name: "Bắt đầu làm bài thi",
    }) as HTMLButtonElement
    expect(startBtn.disabled).toBe(true)

    fireEvent.click(screen.getByRole("checkbox"))
    expect(startBtn.disabled).toBe(false)

    fireEvent.click(startBtn)

    await waitFor(() => {
      expect(requestFullscreenSpy).toHaveBeenCalledTimes(1)
      expect(mockStartMutateAsync).toHaveBeenCalledWith({
        examId: "exam-mock-1",
        assignmentId: "assign-1",
      })
      expect(onOpenChange).toHaveBeenCalledWith(false)
      expect(mockReplace).toHaveBeenCalledWith("/exam/att-123")
    })
  })

  it("render practice mode không gọi requestFullscreen và hiện cảnh báo resume/conflict", async () => {
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("practice", ["reading"]))
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "att-prac-active",
            assignmentId: null,
            status: "in_progress",
            startedAt: new Date(Date.now() - 60_000).toISOString(),
            expiresAt: new Date(Date.now() + 20 * 60_000).toISOString(),
            submittedAt: null,
            scores: {},
            exam: { id: "exam-prac-1", title: "Reading Practice Set 3", durationMinutes: 40 },
          },
        ],
      },
    })

    renderWithQuery(
      <StartExamDialog
        open
        onOpenChange={vi.fn()}
        target={{ kind: "practice", examId: "exam-prac-1" }}
      />
    )

    expect(await screen.findByText("Reading Practice Set 3")).toBeTruthy()
    expect(screen.getByText("Bạn đang có bài luyện tập chưa nộp")).toBeTruthy()
    const resumeLink = screen.getByRole("link", { name: "Tiếp tục luyện tập" })
    expect(resumeLink.getAttribute("href")).toBe("/exam/att-prac-active")
    expect(requestFullscreenSpy).not.toHaveBeenCalled()
  })

  it("ánh xạ lỗi ApiError sang thông báo tiếng Việt khi bắt đầu bài thi thất bại", async () => {
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock", ["reading"]))
    mockStartMutateAsync.mockRejectedValueOnce(
      new ApiError(400, "ASSIGNMENT_DEADLINE_PASSED", "Quá hạn")
    )

    renderWithQuery(
      <StartExamDialog
        open
        onOpenChange={vi.fn()}
        target={{ kind: "assignment", assignment: assignmentFixture }}
      />
    )

    const checkbox = await screen.findByRole("checkbox")
    fireEvent.click(checkbox)
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu làm bài thi" }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Đã quá hạn làm bài", {
        description: "Quá hạn",
      })
    })
  })

  it("chặn bắt đầu luyện tập khi có bài tập được giao xung đột và reset checkbox khi đổi bài tập", async () => {
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock", ["reading"]))

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const { rerender } = render(
      <QueryClientProvider client={client}>
        <StartExamDialog
          open
          onOpenChange={vi.fn()}
          target={{ kind: "assignment", assignment: assignmentFixture }}
        />
      </QueryClientProvider>
    )

    const checkbox1 = (await screen.findByRole("checkbox")) as HTMLButtonElement
    fireEvent.click(checkbox1)
    expect(checkbox1.getAttribute("aria-checked")).toBe("true")

    rerender(
      <QueryClientProvider client={client}>
        <StartExamDialog
          open
          onOpenChange={vi.fn()}
          target={{
            kind: "assignment",
            assignment: { ...assignmentFixture, id: "assign-2" },
          }}
        />
      </QueryClientProvider>
    )

    const checkbox2 = (await screen.findByRole("checkbox")) as HTMLButtonElement
    expect(checkbox2.getAttribute("aria-checked")).toBe("false")

    vi.mocked(getExamDetailApi).mockResolvedValueOnce(makeExam("practice", ["reading"]))
    mockUseMyAttemptsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: "att-conflict",
            assignmentId: "asg-99",
            status: "in_progress",
            startedAt: new Date(Date.now() - 60_000).toISOString(),
            expiresAt: new Date(Date.now() + 20 * 60_000).toISOString(),
            submittedAt: null,
            scores: {},
            exam: { id: "exam-prac-1", title: "Reading Practice Set 3", durationMinutes: 40 },
          },
        ],
      },
    })

    rerender(
      <QueryClientProvider client={client}>
        <StartExamDialog
          open
          onOpenChange={vi.fn()}
          target={{ kind: "practice", examId: "exam-prac-1" }}
        />
      </QueryClientProvider>
    )

    expect(
      await screen.findByText("Đang có bài tập được giao chưa nộp cho đề này")
    ).toBeTruthy()
    const startBtn = screen.getByRole("button", {
      name: "Bắt đầu luyện tập",
    }) as HTMLButtonElement
    expect(startBtn.disabled).toBe(true)
  })
})
