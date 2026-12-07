import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { CandidateExam } from "@/lib/api/types"
import { useSpeakingSession } from "./use-speaking-session"

const mockExam: CandidateExam = {
  id: "exam-sp-1",
  title: "Speaking Mock Test 1",
  kind: "mock",
  durationMinutes: 15,
  sections: [
    {
      id: "sec-1",
      skill: "speaking",
      part: 1,
      title: "Part 1: Interview",
      questionGroups: [
        {
          id: "g-1",
          groupType: "speaking_part_1",
          instructions: "Answer short questions.",
          config: { answerTimeSeconds: 30 },
          questions: [
            { id: "q-p1-1", questionNumber: 1, prompt: "Do you work or study?" },
            { id: "q-p1-2", questionNumber: 2, prompt: "What do you like about your hometown?" },
          ],
        },
      ],
    },
    {
      id: "sec-2",
      skill: "speaking",
      part: 2,
      title: "Part 2: Cue Card",
      questionGroups: [
        {
          id: "g-2",
          groupType: "speaking_part_2",
          instructions: "Describe a memorable trip.",
          config: {
            prepTimeSeconds: 60,
            speakTimeSeconds: 120,
            cueCard: "Describe a memorable trip you took.",
            bulletPoints: ["Where you went", "Who you went with"],
          },
          questions: [{ id: "q-p2-1", questionNumber: 3, prompt: "Describe a memorable trip you took." }],
        },
      ],
    },
    {
      id: "sec-3",
      skill: "speaking",
      part: 3,
      title: "Part 3: Discussion",
      questionGroups: [
        {
          id: "g-3",
          groupType: "speaking_part_3",
          instructions: "Discuss travel trends.",
          config: { answerTimeSeconds: 45 },
          questions: [{ id: "q-p3-1", questionNumber: 4, prompt: "Why do people like traveling abroad?" }],
        },
      ],
    },
  ],
}

describe("useSpeakingSession (mock state machine)", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it("progresses sequentially MicCheck -> PartIntro -> QuestionShow -> Recording -> Part2Prep (60s) -> Part2Speak (120s) -> Part3 -> FlushQueue -> Submit with no backtrack", async () => {
    const onStartRecording = vi.fn().mockResolvedValue(undefined)
    const onStopAndQueue = vi.fn().mockResolvedValue(undefined)
    const onFlushQueue = vi.fn().mockResolvedValue({ pendingCount: 0, timedOut: false })
    const onSubmitAttempt = vi.fn().mockResolvedValue(undefined)

    const { result } = renderHook(() =>
      useSpeakingSession({
        exam: mockExam,
        onStartRecording,
        onStopAndQueue,
        onFlushQueue,
        onSubmitAttempt,
      })
    )

    expect(result.current.step).toBe("MicCheck")

    // Complete MicCheck -> Part 1 PartIntro
    act(() => {
      result.current.completeMicCheck()
    })
    expect(result.current.step).toBe("PartIntro")
    expect(result.current.currentPart).toBe(1)

    // Begin Part 1 -> QuestionShow for Q1
    act(() => {
      result.current.beginPart()
    })
    expect(result.current.step).toBe("QuestionShow")
    expect(result.current.currentQuestion?.id).toBe("q-p1-1")

    // Start recording Q1
    await act(async () => {
      await result.current.beginQuestionRecording()
    })
    expect(result.current.step).toBe("Recording")
    expect(onStartRecording).toHaveBeenCalledWith("q-p1-1", 1)

    // Auto-stop when 30s answerTimeSeconds elapses -> moves to Q2 QuestionShow
    await act(async () => {
      vi.advanceTimersByTime(30_000)
    })
    expect(onStopAndQueue).toHaveBeenCalledWith("q-p1-1", 1)
    expect(result.current.step).toBe("QuestionShow")
    expect(result.current.currentQuestion?.id).toBe("q-p1-2")

    // Record Q2 and finish early via "Kết thúc câu trả lời" -> advances to Part 2 PartIntro
    await act(async () => {
      await result.current.beginQuestionRecording()
    })
    await act(async () => {
      await result.current.finishCurrentRecording()
    })
    expect(onStopAndQueue).toHaveBeenCalledWith("q-p1-2", 1)
    expect(result.current.step).toBe("PartIntro")
    expect(result.current.currentPart).toBe(2)

    // Begin Part 2 -> Part2Prep (60s)
    act(() => {
      result.current.beginPart()
    })
    expect(result.current.step).toBe("Part2Prep")
    expect(result.current.stepSecondsLeft).toBe(60)

    // After 60s prep -> Part2Speak (120s) automatically starts recording
    await act(async () => {
      vi.advanceTimersByTime(60_000)
    })
    expect(result.current.step).toBe("Part2Speak")
    expect(result.current.stepSecondsLeft).toBe(120)
    expect(onStartRecording).toHaveBeenCalledWith("q-p2-1", 2)

    // After 120s speak -> moves to Part 3 PartIntro
    await act(async () => {
      vi.advanceTimersByTime(120_000)
    })
    expect(onStopAndQueue).toHaveBeenCalledWith("q-p2-1", 2)
    expect(result.current.step).toBe("PartIntro")
    expect(result.current.currentPart).toBe(3)

    // Part 3 QuestionShow -> Recording -> Finish -> FlushQueue -> Submit
    act(() => {
      result.current.beginPart()
    })
    await act(async () => {
      await result.current.beginQuestionRecording()
    })
    await act(async () => {
      await result.current.finishCurrentRecording()
    })

    expect(onFlushQueue).toHaveBeenCalled()
    expect(onSubmitAttempt).toHaveBeenCalled()
    expect(result.current.step).toBe("Submit")
  })
})
