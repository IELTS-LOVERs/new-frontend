import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { AiSpeakingQuestionFeedback } from "@/lib/api/types"
import { SpeakingTranscriptPlayer } from "./speaking-transcript-player"

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

const sampleQuestion: AiSpeakingQuestionFeedback = {
  questionId: "q-1",
  recordingId: "rec-1",
  part: 1,
  transcript: {
    text: "Um I really like reading books. Actually I read every night.",
    segments: [
      { start: 0, end: 2.5, text: "Um I really like reading books." },
      { start: 5.3, end: 8.1, text: "Actually I read every night." },
    ],
    hasNativeTimestamps: true,
  },
  metrics: {
    wpm: 128,
    speakingSec: 8.1,
    wordCount: 11,
    longPauses: [{ start: 2.5, end: 5.3, durationSec: 2.8 }],
    fillers: { total: 1, byWord: { um: 1 } },
    fillersPerMinute: 7.4,
  },
  prosody: {
    pronunciationBand: 6.5,
    intonationVi: "Ngữ điệu tự nhiên ở cuối câu.",
    stressVi: "Nhấn đúng trọng âm từ.",
    endingSoundsVi: "Cần chú ý âm cuối /s/ ở books.",
    rhythmVi: "Nhịp nói ổn định.",
    overallPronunciationVi: "Phát âm rõ ràng.",
    audioIssues: [
      {
        quote: "reading books",
        startSec: 1.5,
        issueType: "ending_sound",
        explanationVi: "Bị nuốt âm cuối /s/ trong books.",
        tipVi: "Bật nhẹ âm /s/ ở cuối từ books.",
      },
    ],
  },
  strengths: ["Trả lời trực tiếp vào câu hỏi."],
  issues: [
    {
      quote: "really like",
      category: "vocabulary",
      explanationVi: "Cách diễn đạt còn đơn giản.",
      better: "am genuinely fond of",
    },
  ],
  improvedAnswer: "I am genuinely fond of reading books every evening.",
  improvedVocab: "I am genuinely fond of reading novels.",
  improvedIdea: "I read fiction to unwind after work.",
  upgradedVocabulary: [
    { word: "unwind", ipa: "/ʌnˈwaɪnd/", meaningVi: "thư giãn" },
  ],
}

describe("SpeakingTranscriptPlayer", () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("jumps audio.currentTime and calls play() when clicking a transcript segment", () => {
    const playMock = vi.fn().mockResolvedValue(undefined)
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(playMock)

    const { container } = render(
      <SpeakingTranscriptPlayer
        question={sampleQuestion}
        audioUrl="https://cdn.local/audio.webm"
        examKind="practice"
        examId="exam-1"
      />
    )

    const audio = container.querySelector("audio") as HTMLAudioElement
    expect(audio).toBeTruthy()

    const secondSeg = screen.getByRole("button", {
      name: /Actually I read every night/i,
    })
    fireEvent.click(secondSeg)

    expect(audio.currentTime).toBe(5.3)
    expect(playMock).toHaveBeenCalledTimes(1)

    // Practice shows "Luyện lại đề này" linking to /exam/start/practice/exam-1
    const retryLink = screen.getByRole("link", { name: /Luyện lại đề này/i })
    expect(retryLink.getAttribute("href")).toBe("/exam/start/practice/exam-1")
  })

  it("switches filter tabs between Tất cả, Trôi chảy, Ngữ điệu & Phát âm, and Từ vựng & Ngữ pháp", () => {
    render(
      <SpeakingTranscriptPlayer
        question={sampleQuestion}
        audioUrl="https://cdn.local/audio.webm"
      />
    )

    // Default "Tất cả" shows pause chip, prosody issue, and vocab issue
    expect(screen.getByText(/⏸ 2\.8s/)).toBeTruthy()
    expect(screen.getByText(/Bị nuốt âm cuối/i)).toBeTruthy()
    expect(screen.getByText(/am genuinely fond of/i)).toBeTruthy()

    // Switch to Fluency & Pronunciation tab
    fireEvent.click(
      screen.getByRole("tab", { name: /Trôi chảy, Ngữ điệu & Phát âm/i })
    )
    expect(screen.getByText(/Ngữ điệu tự nhiên ở cuối câu/i)).toBeTruthy()
    expect(screen.getByText(/Bị nuốt âm cuối/i)).toBeTruthy()
    expect(screen.queryByText(/am genuinely fond of/i)).toBeNull()

    // Switch to Vocab & Grammar tab
    fireEvent.click(
      screen.getByRole("tab", { name: /Từ vựng & Ngữ pháp/i })
    )
    expect(screen.getByText(/am genuinely fond of/i)).toBeTruthy()
    expect(screen.queryByText(/Bị nuốt âm cuối/i)).toBeNull()
  })
})
