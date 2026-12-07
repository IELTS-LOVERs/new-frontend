import * as React from "react"
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import ExamEnginePage from "@/app/exam/[attemptId]/page"
import { AttemptReviewView } from "@/features/exam-engine/components/attempt-review-view"
import { useSpeakingSession } from "@/features/speaking/hooks/use-speaking-session"
import { getAttemptRecoveryApi, getAttemptRevisionApi } from "@/lib/api/attempts"
import type { AttemptResult, AttemptReviewResponse, CandidateExam } from "@/lib/api/types"
import { useExamSessionStore } from "@/stores/exam-session.store"

const mockReplace = vi.fn()
const mockSubmitMutateAsync = vi.fn()

vi.mock("next/navigation", () => ({
  useParams: () => ({ attemptId: "attempt-sp-1" }),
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

vi.mock("@/hooks/use-attempts", () => ({
  useSubmitAttemptMutation: () => ({
    mutateAsync: mockSubmitMutateAsync,
    isPending: false,
  }),
}))

vi.mock("@/lib/api/attempts", () => ({
  getAttemptRecoveryApi: vi.fn(),
  getAttemptRevisionApi: vi.fn(),
  getAttemptExamApi: vi.fn(),
  saveAttemptAnswersApi: vi.fn(),
}))

vi.mock("@/lib/api/anti-cheat", () => ({
  recordAntiCheatEventApi: vi.fn().mockResolvedValue(undefined),
}))

vi.mock("@/features/exam-engine/lib/idb", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/exam-engine/lib/idb")>()
  return {
    ...actual,
    loadAttemptSnapshot: vi.fn().mockResolvedValue(null),
    saveAttemptSnapshot: vi.fn().mockResolvedValue(undefined),
    clearAttemptSnapshot: vi.fn().mockResolvedValue(undefined),
    loadSpeakingUploadItems: vi.fn().mockResolvedValue([]),
  }
})

vi.mock("@/features/exam-engine/hooks/use-autosave", () => ({
  useAutosave: () => ({ flush: vi.fn().mockResolvedValue(undefined) }),
}))

vi.mock("@/features/exam-engine/components/listening-section", () => ({
  ListeningSection: () => <div data-testid="listening-section" />,
}))

vi.mock("@/features/exam-engine/components/shared-listening-audio-bar", () => ({
  SharedListeningAudioBar: () => <div data-testid="shared-audio" />,
}))

vi.mock("@/features/exam-engine/components/reading-section", () => ({
  ReadingSection: () => <div data-testid="reading-section" />,
}))

vi.mock("@/features/exam-engine/components/writing-section", () => ({
  WritingSection: () => <div data-testid="writing-section" />,
}))

vi.mock("@/features/speaking/components/speaking-mock-runner", () => ({
  SpeakingMockRunner: () => <div data-testid="speaking-mock-runner" />,
}))

vi.mock("@/features/speaking/components/speaking-practice-room", () => ({
  SpeakingPracticeRoom: () => <div data-testid="speaking-practice-room" />,
}))

vi.mock("@/features/exam-engine/components/submit-review-dialog", () => ({
  SubmitReviewDialog: () => null,
}))

const speakingExam: CandidateExam = {
  id: "exam-sp-1",
  title: "IELTS Speaking Mock",
  durationMinutes: 15,
  kind: "mock",
  sections: [
    {
      id: "sec-p1",
      skill: "speaking",
      part: 1,
      title: "Part 1: Interview",
      questionGroups: [
        {
          id: "grp-p1",
          groupType: "speaking_part_1",
          instructions: "Answer short questions.",
          config: { answerTimeSeconds: 30 },
          questions: [
            {
              id: "q-p1-1",
              questionNumber: 1,
              prompt: "Do you work or study?",
            },
          ],
        },
      ],
    },
    {
      id: "sec-p2",
      skill: "speaking",
      part: 2,
      title: "Part 2: Cue Card",
      questionGroups: [
        {
          id: "grp-p2",
          groupType: "speaking_part_2",
          instructions: "Speak for 2 minutes.",
          config: {
            prepTimeSeconds: 60,
            speakTimeSeconds: 120,
            cueCard: "Describe a memorable trip.",
            bulletPoints: ["Where you went"],
          },
          questions: [
            {
              id: "q-p2-1",
              questionNumber: 2,
              prompt: "Describe a memorable trip.",
            },
          ],
        },
      ],
    },
  ],
}

describe("Phase 7 Speaking challenger regressions", () => {
  afterEach(() => {
    cleanup()
    useExamSessionStore.getState().reset()
    vi.clearAllMocks()
  })

  it("AttemptReviewView không render input/nhãn Sai/raw mediaId cho câu hỏi Speaking (open-ended)", () => {
    const rawMediaId = "675f1a2b3c4d5e6f7a8b9c0d"
    const review: AttemptReviewResponse = {
      attemptId: "attempt-sp-1",
      status: "submitted",
      showScore: true,
      exam: speakingExam,
      answers: [{ questionId: "q-p1-1", value: rawMediaId }],
    }
    const result: AttemptResult = {
      attemptId: "attempt-sp-1",
      status: "submitted",
      showScore: true,
      submittedAt: "2026-12-07T08:00:00.000Z",
      scores: {
        speakingBand: 7,
        overallBand: 7,
      },
      details: [
        {
          questionId: "q-p1-1",
          questionNumber: 1,
          skill: "speaking",
          studentAnswer: rawMediaId,
          acceptedAnswers: [],
          isCorrect: false,
        },
      ],
    }

    const { container } = render(
      <AttemptReviewView
        attemptId="attempt-sp-1"
        review={review}
        result={result}
      />
    )

    // Speaking is open-ended: review tab must not render an objective text <input> containing raw mediaId
    expect(container.querySelectorAll("input").length).toBe(0)
    // Must not falsely mark Speaking answers as objective "Sai" or dump raw ObjectId strings
    expect(screen.queryByText("Sai")).toBeNull()
    expect(container.textContent).not.toContain(rawMediaId)
  })

  it("useSpeakingSession.startPart2Speaking chống double-invoke khi gọi trùng trước khi state commit", async () => {
    const onStartRecording = vi.fn().mockResolvedValue(undefined)
    const onStopAndQueue = vi.fn().mockResolvedValue(undefined)
    const onFlushQueue = vi.fn().mockResolvedValue({ pendingCount: 0, timedOut: false })
    const onSubmitAttempt = vi.fn().mockResolvedValue(undefined)

    const { result } = renderHook(() =>
      useSpeakingSession({
        exam: speakingExam,
        onStartRecording,
        onStopAndQueue,
        onFlushQueue,
        onSubmitAttempt,
      })
    )

    act(() => {
      result.current.completeMicCheck()
    })
    act(() => {
      result.current.beginPart()
    })
    await act(async () => {
      await result.current.beginQuestionRecording()
    })
    await act(async () => {
      await result.current.finishCurrentRecording()
    })
    act(() => {
      result.current.beginPart()
    })

    expect(result.current.step).toBe("Part2Prep")
    onStartRecording.mockClear()

    await act(async () => {
      await Promise.all([
        result.current.startPart2Speaking(),
        result.current.startPart2Speaking(),
      ])
    })

    expect(onStartRecording).toHaveBeenCalledTimes(1)
  })

  it("ExamEnginePage khóa chuyển section qua phím tắt '[' / tab khi đang chạy SpeakingMockRunner trên đề mock", async () => {
    const multiSkillMockExam: CandidateExam = {
      id: "exam-multi-mock",
      title: "Full L+S Mock",
      durationMinutes: 75,
      kind: "mock",
      sections: [
        {
          id: "sec-r1",
          skill: "reading",
          part: 1,
          title: "Reading 1",
          questionGroups: [
            {
              id: "g-r1",
              groupType: "short_answer",
              instructions: "",
              config: {},
              questions: [{ id: "q-r1", questionNumber: 1, prompt: "Q1" }],
            },
          ],
        },
        speakingExam.sections[0],
      ],
    }

    vi.mocked(getAttemptRevisionApi).mockResolvedValue({
      revision: 1,
      status: "in_progress",
      remainingSeconds: 1800,
    })
    vi.mocked(getAttemptRecoveryApi).mockResolvedValue({
      attemptId: "attempt-sp-1",
      status: "in_progress",
      remainingSeconds: 1800,
      answers: [],
      exam: multiSkillMockExam,
      revision: 1,
    })

    render(<ExamEnginePage />)

    // Mock exams show fullscreen resume gate first
    const resumeBtn = await screen.findByRole("button", { name: /Tiếp tục làm bài/i })
    fireEvent.click(resumeBtn)

    await waitFor(() =>
      expect(screen.getByTestId("reading-section")).toBeTruthy()
    )

    // Chuyển sang section Speaking mock
    fireEvent.keyDown(window, { key: "]" })
    await waitFor(() =>
      expect(screen.getByTestId("speaking-mock-runner")).toBeTruthy()
    )

    // Khi đang ở Speaking mock, không được phép quay ngược về Reading bằng phím '['
    fireEvent.keyDown(window, { key: "[" })
    expect(screen.queryByTestId("reading-section")).toBeNull()
    expect(screen.getByTestId("speaking-mock-runner")).toBeTruthy()
  })
})
