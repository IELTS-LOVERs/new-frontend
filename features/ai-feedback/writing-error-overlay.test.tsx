import * as React from "react"
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { AiWritingErrorItem } from "@/lib/api/types"
import { WritingErrorOverlay } from "./writing-error-overlay"

afterEach(() => {
  cleanup()
})

const SAMPLE_ESSAY =
  "Education play a vital role in modern society. Students should learns critical thinking."

const SAMPLE_ERRORS: AiWritingErrorItem[] = [
  {
    quote: "play",
    category: "grammar",
    severity: "major",
    explanationVi: "Chủ ngữ số ít 'Education' cần chia động từ ở ngôi thứ ba số ít.",
    correction: "plays",
    start: SAMPLE_ESSAY.indexOf("play"),
    end: SAMPLE_ESSAY.indexOf("play") + 4,
    unlocated: false,
  },
  {
    quote: "learns",
    category: "grammar",
    severity: "minor",
    explanationVi: "Sau động từ khuyết thiếu 'should' dùng động từ nguyên thể không 's'.",
    correction: "learn",
    start: SAMPLE_ESSAY.indexOf("learns"),
    end: SAMPLE_ESSAY.indexOf("learns") + 6,
    unlocated: false,
  },
  {
    quote: "missing conclusion statement",
    category: "task_response",
    severity: "major",
    explanationVi: "Bài viết chưa có câu kết luận tóm tắt quan điểm.",
    correction: "In conclusion, education empowers learners to thrive.",
    start: null,
    end: null,
    unlocated: true,
  },
]

describe("WritingErrorOverlay", () => {
  it("highlights located error spans and reveals Vietnamese explanation & correction on click", () => {
    const onSelectError = vi.fn()
    render(
      <WritingErrorOverlay
        essayText={SAMPLE_ESSAY}
        errors={SAMPLE_ERRORS}
        onSelectError={onSelectError}
      />
    )

    const playTrigger = screen.getByRole("button", { name: /play/i })
    expect(playTrigger.getAttribute("data-severity")).toBe("major")
    expect(playTrigger.getAttribute("data-category")).toBe("grammar")

    fireEvent.click(playTrigger)
    expect(onSelectError).toHaveBeenCalledWith(0)

    const detail = screen.getByTestId("writing-error-detail")
    expect(
      within(detail).getByText(
        "Chủ ngữ số ít 'Education' cần chia động từ ở ngôi thứ ba số ít."
      )
    ).toBeTruthy()
    expect(within(detail).getByText("plays")).toBeTruthy()
  })

  it("displays unlocated errors in a dedicated section instead of dropping them", () => {
    render(
      <WritingErrorOverlay essayText={SAMPLE_ESSAY} errors={SAMPLE_ERRORS} />
    )

    expect(screen.getByText(/Lỗi chưa định vị/i)).toBeTruthy()
    expect(
      screen.getByText("Bài viết chưa có câu kết luận tóm tắt quan điểm.")
    ).toBeTruthy()
    expect(
      screen.getByText("In conclusion, education empowers learners to thrive.")
    ).toBeTruthy()
  })

  it("handles overlapping located errors safely without corrupting essay text", () => {
    const overlapping: AiWritingErrorItem[] = [
      {
        quote: "Education play",
        category: "collocation",
        severity: "minor",
        explanationVi: "Lỗi cụm từ",
        correction: "Education plays",
        start: 0,
        end: 14,
      },
      {
        quote: "play",
        category: "grammar",
        severity: "major",
        explanationVi: "Lỗi chia động từ",
        correction: "plays",
        start: 10,
        end: 14,
      },
    ]

    render(
      <WritingErrorOverlay essayText={SAMPLE_ESSAY} errors={overlapping} />
    )

    const essayContainer = screen.getByTestId("writing-error-overlay-essay")
    expect(essayContainer.textContent).toBe(SAMPLE_ESSAY)
    expect(screen.getByText("Lỗi chia động từ")).toBeTruthy()
  })
})
