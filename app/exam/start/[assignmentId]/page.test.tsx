import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import ExamLobbyPage from "./page"
import { useMyAssignmentsQuery } from "@/hooks/use-assignments"
import { useAttemptResultQuery } from "@/hooks/use-attempts"
import { getExamDetailApi } from "@/lib/api/attempts"
import type { AttemptResult, CandidateExam, MyAssignment } from "@/lib/api/types"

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
  useAttemptResultQuery: vi.fn(),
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
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptResultQuery>)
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
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Test Exam")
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
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Test Exam")
    fireEvent.click(checkbox)
    fireEvent.click(screen.getByRole("button", { name: /Bắt đầu làm bài thi/ }))

    await waitFor(() =>
      expect(mockReplace).toHaveBeenCalledWith("/exam/att-new")
    )
    expect(requestFullscreenSpy).not.toHaveBeenCalled()
  })

  it("ẩn nút Bắt đầu và hiện link kết quả khi submissionStatus === 'submitted' và canRetake === false", async () => {
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [
        {
          ...assignmentFixture,
          submissionStatus: "submitted",
          attemptId: "att-done",
        },
      ],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: {
        attemptId: "att-done",
        status: "submitted",
        scores: {},
        details: [],
        attemptsUsed: 1,
        maxAttempts: 1,
        canRetake: false,
      } satisfies AttemptResult,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptResultQuery>)
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    expect(await screen.findByText("Bạn đã hoàn thành bài tập này")).toBeTruthy()
    expect(screen.getByText(/Đã sử dụng 1\/1 lượt làm bài/i)).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Bắt đầu làm bài thi/i })).toBeNull()
    expect(
      screen.getByRole("link", { name: /Xem kết quả & coi lại bài làm/i }).getAttribute("href")
    ).toBe("/student/results/att-done")
    expect(
      screen.getByRole("link", { name: "Về danh sách đề thi" }).getAttribute("href")
    ).toBe("/student/exams")
  })

  it("hiện banner làm lại và cho phép bắt đầu khi submissionStatus === 'submitted' và canRetake === true", async () => {
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [
        {
          ...assignmentFixture,
          submissionStatus: "submitted",
          attemptId: "att-prev",
        },
      ],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: {
        attemptId: "att-prev",
        status: "submitted",
        scores: {},
        details: [],
        attemptsUsed: 1,
        maxAttempts: 2,
        canRetake: true,
      } satisfies AttemptResult,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptResultQuery>)
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    expect(await screen.findByText(/Đã nộp 1\/2 lượt|Bạn đã nộp 1\/2 lượt/i)).toBeTruthy()
    const checkbox = screen.getByRole("checkbox")
    fireEvent.click(checkbox)
    const startBtn = screen.getByRole("button", {
      name: /Bắt đầu làm bài thi/i,
    }) as HTMLButtonElement
    expect(startBtn.disabled).toBe(false)
    fireEvent.click(startBtn)

    await waitFor(() => {
      expect(mockStartMutateAsync).toHaveBeenCalledWith({
        examId: "exam-1",
        assignmentId: "assign-1",
      })
    })
  })

  it("hiện thông báo tiếp tục và gọi startAttempt khi submissionStatus === 'in_progress'", async () => {
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [
        {
          ...assignmentFixture,
          submissionStatus: "in_progress",
          attemptId: "att-ip",
        },
      ],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    expect(await screen.findByText("Bạn đang có lượt làm bài chưa nộp")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Tiếp tục làm bài" }))

    await waitFor(() => {
      expect(mockStartMutateAsync).toHaveBeenCalledWith({
        examId: "exam-1",
        assignmentId: "assign-1",
      })
      expect(mockReplace).toHaveBeenCalledWith("/exam/att-new")
    })
  })

  it("hiện 'Bài tập đã hết giờ' (không phải quá hạn nộp) và link /student/exams khi submissionStatus === 'expired', attemptId: null, deadline: null", async () => {
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [
        {
          ...assignmentFixture,
          submissionStatus: "expired",
          attemptId: null,
        },
      ],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    expect(await screen.findByText("Bài tập đã hết giờ")).toBeTruthy()
    expect(screen.queryByText("Bài tập đã quá hạn nộp")).toBeNull()
    expect(screen.queryByRole("button", { name: /Bắt đầu/i })).toBeNull()
    expect(
      screen.getByRole("link", { name: "Về danh sách đề thi" }).getAttribute("href")
    ).toBe("/student/exams")
  })

  it("hiện 'Bài tập đã quá hạn nộp' khi submissionStatus === 'expired', attemptId: null và deadline đã qua", async () => {
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [
        {
          ...assignmentFixture,
          submissionStatus: "expired",
          attemptId: null,
          deadline: "2020-01-01T00:00:00.000Z",
        },
      ],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    expect(await screen.findByText("Bài tập đã quá hạn nộp")).toBeTruthy()
    expect(screen.getByText(/Hạn nộp đã kết thúc lúc/i)).toBeTruthy()
    expect(screen.queryByRole("link", { name: /Xem kết quả/i })).toBeNull()
    expect(
      screen.getByRole("link", { name: "Về danh sách đề thi" }).getAttribute("href")
    ).toBe("/student/exams")
  })

  it("hiện 'Lượt làm bài trước đã hết giờ' và số lượt 1/1 thay vì quá hạn khi submissionStatus === 'expired', deadline tương lai, canRetake === false", async () => {
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [
        {
          ...assignmentFixture,
          submissionStatus: "expired",
          attemptId: "att-exp-maxed",
          deadline: "2099-01-01T00:00:00.000Z",
        },
      ],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: {
        attemptId: "att-exp-maxed",
        status: "expired",
        scores: {},
        details: [],
        attemptsUsed: 1,
        maxAttempts: 1,
        canRetake: false,
      } satisfies AttemptResult,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptResultQuery>)
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    expect(await screen.findByText("Lượt làm bài trước đã hết giờ")).toBeTruthy()
    expect(screen.queryByText("Bài tập đã quá hạn nộp")).toBeNull()
    expect(screen.queryByText(/Hạn nộp đã kết thúc/i)).toBeNull()
    expect(screen.getByText(/1\/1 lượt làm bài/i)).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Bắt đầu làm bài thi/i })).toBeNull()
    expect(
      screen.getByRole("link", { name: /Xem kết quả/i }).getAttribute("href")
    ).toBe("/student/results/att-exp-maxed")
    expect(
      screen.getByRole("link", { name: "Về danh sách đề thi" }).getAttribute("href")
    ).toBe("/student/exams")
  })

  it("hiện 'Bài tập đã hết giờ' thay vì 'Bài tập đã quá hạn nộp' khi submissionStatus === 'expired', deadline tương lai và attemptId: null", async () => {
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [
        {
          ...assignmentFixture,
          submissionStatus: "expired",
          attemptId: null,
          deadline: "2099-01-01T00:00:00.000Z",
        },
      ],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    expect(await screen.findByText("Bài tập đã hết giờ")).toBeTruthy()
    expect(screen.queryByText("Bài tập đã quá hạn nộp")).toBeNull()
    expect(screen.queryByText(/Hạn nộp đã kết thúc/i)).toBeNull()
    expect(screen.queryByRole("link", { name: /Xem kết quả/i })).toBeNull()
    expect(screen.queryByRole("button", { name: /Bắt đầu làm bài thi/i })).toBeNull()
    expect(
      screen.getByRole("link", { name: "Về danh sách đề thi" }).getAttribute("href")
    ).toBe("/student/exams")
  })

  it("không render '1/ lượt' khi canRetake === true và maxAttempts === null", async () => {
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [
        {
          ...assignmentFixture,
          submissionStatus: "expired",
          attemptId: "att-retake-null",
          deadline: "2099-01-01T00:00:00.000Z",
        },
      ],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: {
        attemptId: "att-retake-null",
        status: "expired",
        scores: {},
        details: [],
        attemptsUsed: 1,
        maxAttempts: null,
        canRetake: true,
      } satisfies AttemptResult,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptResultQuery>)
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    expect(
      await screen.findByText("Lượt làm bài trước đã hết giờ — còn lượt làm lại")
    ).toBeTruthy()
    expect(screen.queryByText(/1\/\s*lượt/i)).toBeNull()
    expect(screen.queryByText(/Bạn đã nộp/i)).toBeNull()
    expect(screen.getByRole("button", { name: /Bắt đầu làm bài thi/i })).toBeTruthy()
  })

  it("hiện wording hết giờ (1/2 lượt) trong banner làm lại khi submissionStatus === 'expired' và canRetake === true", async () => {
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [
        {
          ...assignmentFixture,
          submissionStatus: "expired",
          attemptId: "att-retake-exp",
          deadline: "2099-01-01T00:00:00.000Z",
        },
      ],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: {
        attemptId: "att-retake-exp",
        status: "expired",
        scores: {},
        details: [],
        attemptsUsed: 1,
        maxAttempts: 2,
        canRetake: true,
      } satisfies AttemptResult,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptResultQuery>)
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    expect(
      await screen.findByText("Lượt làm bài trước đã hết giờ (1/2 lượt) — còn lượt làm lại")
    ).toBeTruthy()
    expect(screen.queryByText(/Bạn đã nộp/i)).toBeNull()
  })

  it("không hiện 'Xem kết quả' khi submissionStatus === 'in_progress' đã quá hạn nộp", async () => {
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [
        {
          ...assignmentFixture,
          submissionStatus: "in_progress",
          attemptId: "att-ip",
          deadline: "2020-01-01T00:00:00.000Z",
        },
      ],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    expect(await screen.findByText("Bài tập đã quá hạn nộp")).toBeTruthy()
    expect(screen.queryByRole("link", { name: /Xem kết quả/i })).toBeNull()
    expect(document.querySelector('a[href="/student/results/att-ip"]')).toBeNull()
    expect(screen.queryByRole("button", { name: /Tiếp tục làm bài/i })).toBeNull()
    expect(
      screen.getByRole("link", { name: "Về danh sách đề thi" }).getAttribute("href")
    ).toBe("/student/exams")
  })

  it("hiện nút 'Thử lại' thay vì 'Bài tập đã quá hạn nộp' khi submissionStatus === 'expired' với deadline tương lai và resultQuery.isError === true", async () => {
    const refetchMock = vi.fn()
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [
        {
          ...assignmentFixture,
          submissionStatus: "expired",
          attemptId: "att-exp",
          deadline: "2099-01-01T00:00:00.000Z",
        },
      ],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: refetchMock,
    } as unknown as ReturnType<typeof useAttemptResultQuery>)
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    expect(await screen.findByText("Lượt làm bài trước đã hết giờ")).toBeTruthy()
    expect(screen.queryByText("Bài tập đã quá hạn nộp")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /Thử lại/i }))
    expect(refetchMock).toHaveBeenCalledTimes(1)

    expect(
      screen.getByRole("link", { name: /Xem kết quả/i }).getAttribute("href")
    ).toBe("/student/results/att-exp")
    expect(
      screen.getByRole("link", { name: "Về danh sách đề thi" }).getAttribute("href")
    ).toBe("/student/exams")
  })

  it("không render '1/ lượt' khi submissionStatus === 'submitted', canRetake === true và maxAttempts === null", async () => {
    vi.mocked(useMyAssignmentsQuery).mockReturnValue({
      data: [
        {
          ...assignmentFixture,
          submissionStatus: "submitted",
          attemptId: "att-sub-null",
          deadline: "2099-01-01T00:00:00.000Z",
        },
      ],
      isLoading: false,
      isSuccess: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useMyAssignmentsQuery>)
    vi.mocked(useAttemptResultQuery).mockReturnValue({
      data: {
        attemptId: "att-sub-null",
        status: "submitted",
        scores: {},
        details: [],
        attemptsUsed: 1,
        maxAttempts: null,
        canRetake: true,
      } satisfies AttemptResult,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptResultQuery>)
    vi.mocked(getExamDetailApi).mockResolvedValue(makeExam("mock"))

    renderWithQuery(<ExamLobbyPage />)

    expect(
      await screen.findByText("Bạn đã nộp bài trước đó — còn lượt làm lại")
    ).toBeTruthy()
    expect(screen.queryByText(/1\/\s*lượt/i)).toBeNull()
  })
})
