import * as React from "react"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import AttemptLessonPage from "./page"
import { useAttemptLessonQuery } from "@/features/lesson-flow/hooks/use-lesson"
import { useLessonProgress } from "@/features/lesson-flow/hooks/use-lesson-progress"
import { ApiError } from "@/lib/api/client"

const mockReplace = vi.fn()

vi.mock("next/navigation", () => ({
  useParams: () => ({ attemptId: "att-lesson-1" }),
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: React.ReactNode
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("nuqs", () => ({
  parseAsString: { withDefault: () => ({}) },
  useQueryState: () => ["", vi.fn()],
}))

vi.mock("@/features/lesson-flow/hooks/use-lesson", () => ({
  useAttemptLessonQuery: vi.fn(),
}))

vi.mock("@/features/lesson-flow/hooks/use-lesson-progress", () => ({
  useLessonProgress: vi.fn(),
}))

vi.mock("@/features/lesson-flow/components/lesson-shell", () => ({
  LessonShell: ({
    children,
    currentStep,
  }: {
    children: React.ReactNode
    currentStep: string
  }) => (
    <div data-testid="lesson-shell" data-step={currentStep}>
      {children}
    </div>
  ),
}))

vi.mock("@/features/lesson-flow/components/resources-step", () => ({
  ResourcesStep: () => <div data-testid="resources-step">Resources Step</div>,
}))

vi.mock("@/features/lesson-flow/components/dictation-step", () => ({
  DictationStep: () => <div data-testid="dictation-step">Dictation Step</div>,
}))

vi.mock("@/features/lesson-flow/components/post-vocabulary-step", () => ({
  PostVocabularyStep: () => <div data-testid="post-vocab-step">Post Vocab Step</div>,
}))

describe("AttemptLessonPage (/exam/[attemptId]/lesson)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useLessonProgress).mockReturnValue({
      completedSteps: [],
      syncStatus: "idle",
      dictationAnswers: {},
      postVocabularyAnswers: {},
      summaryText: "",
      summaryUsedCardIds: [],
      setCurrentStep: vi.fn(),
      markStepCompleted: vi.fn(),
      setDictationAnswer: vi.fn(),
      resetDictationAnswers: vi.fn(),
      setPostVocabularyAnswer: vi.fn(),
      setSummaryText: vi.fn(),
      setSummaryUsedCardIds: vi.fn(),
    } as unknown as ReturnType<typeof useLessonProgress>)
  })

  afterEach(() => {
    cleanup()
  })

  it("redirects to /exam/[attemptId] when API returns 400 EXAM_NOT_SUBMITTED", async () => {
    vi.mocked(useAttemptLessonQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new ApiError(400, "EXAM_NOT_SUBMITTED", "Bài thi chưa được nộp."),
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptLessonQuery>)

    render(<AttemptLessonPage />)

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/exam/att-lesson-1")
    })
  })

  it("blocks post-submission steps and displays locked notice when API returns 403 SCORE_HIDDEN", () => {
    vi.mocked(useAttemptLessonQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new ApiError(403, "SCORE_HIDDEN", "Điểm đang ẩn"),
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptLessonQuery>)

    render(<AttemptLessonPage />)

    expect(
      screen.getByText("Bài học sẽ mở khi giáo viên công bố kết quả")
    ).toBeTruthy()
    expect(screen.queryByTestId("lesson-shell")).toBeNull()
    expect(
      screen.getByRole("link", { name: "Về trang kết quả" }).getAttribute("href")
    ).toBe("/student/results/att-lesson-1")
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it("renders LessonShell and active post-submission step when lesson data is available", () => {
    vi.mocked(useAttemptLessonQuery).mockReturnValue({
      data: {
        steps: ["attempt", "resources"],
        currentStep: "resources",
        resources: { solutionNotes: "Ghi chú mẫu" },
        resourcesLocked: false,
        richMedia: {},
        progress: {
          completedSteps: [],
          dictation: { answers: {}, lastCheck: null },
          postVocabulary: { answers: {}, lastCheck: null },
        },
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useAttemptLessonQuery>)

    render(<AttemptLessonPage />)

    expect(screen.getByTestId("lesson-shell").getAttribute("data-step")).toBe("resources")
    expect(screen.getByTestId("resources-step")).toBeTruthy()
  })
})
