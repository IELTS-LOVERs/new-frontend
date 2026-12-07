import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SpeakingQuestionReview } from "./speaking-question-review"

describe("SpeakingQuestionReview", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve())
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined)
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("hỗ trợ tốc độ 1x/1.25x/1.5x/2x, tua -5s/+5s và gắn mốc đánh dấu theo giây", () => {
    const onFeedbackChange = vi.fn()

    render(
      <SpeakingQuestionReview
        parts={[
          {
            part: 2,
            title: "Part 2 - Long Turn",
            questions: [
              {
                questionId: "q-p2",
                questionNumber: 1,
                prompt: "Describe a useful skill you learned.",
                cueCard: "Describe a useful skill you learned.",
                bulletPoints: ["What it was", "How you learned it"],
                recording: {
                  id: "rec-1",
                  mediaId: "m-1",
                  url: "https://example.com/audio.webm",
                  durationMs: 65000,
                  speechActivity: [{ start: 1, end: 50 }],
                },
              },
            ],
          },
        ]}
        feedbackByQuestion={{}}
        onFeedbackChange={onFeedbackChange}
      />
    )

    expect(screen.getByText("Cue Card")).toBeTruthy()
    expect(screen.getByText("What it was")).toBeTruthy()
    expect(screen.getByText("Tỷ lệ nói: 75%")).toBeTruthy()

    const audio = document.querySelector("audio") as HTMLAudioElement
    expect(audio).toBeTruthy()
    Object.defineProperty(audio, "duration", { value: 65, configurable: true })
    audio.currentTime = 14
    fireEvent.timeUpdate(audio)

    fireEvent.click(screen.getByRole("button", { name: "1.5x" }))
    expect(audio.playbackRate).toBe(1.5)

    fireEvent.click(screen.getByRole("button", { name: /\+5s/i }))
    expect(audio.currentTime).toBe(19)

    fireEvent.click(screen.getByRole("button", { name: /-5s/i }))
    expect(audio.currentTime).toBe(14)

    fireEvent.change(screen.getByPlaceholderText(/Ghi chú mốc thời gian/i), {
      target: { value: "Ngắt nghỉ hơi dài" },
    })
    fireEvent.click(screen.getByRole("button", { name: /Đánh dấu tại 00:14/i }))

    expect(onFeedbackChange).toHaveBeenCalledWith("q-p2", {
      questionId: "q-p2",
      note: "",
      markers: [{ atSec: 14, note: "Ngắt nghỉ hơi dài" }],
    })
  })
})
