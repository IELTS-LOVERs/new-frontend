import * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { ExamBottomPalette } from "./exam-bottom-palette"
import type { IndexedExamQuestion } from "@/features/exam-engine/lib/exam-flow"

const questions: IndexedExamQuestion[] = [
  { id: "q1", prompt: "Q1", questionNumber: 1, sectionIndex: 0 },
  { id: "q2", prompt: "Q2", questionNumber: 2, sectionIndex: 0 },
  { id: "q3", prompt: "Q3", questionNumber: 3, sectionIndex: 1 },
]

describe("ExamBottomPalette", () => {
  afterEach(() => {
    cleanup()
  })

  it("hiển thị tiến độ, chấm đánh dấu flagged, nhảy câu hỏi và vô hiệu nút chuyển phần ở 2 đầu", () => {
    const onJumpToQuestion = vi.fn()
    const onPrevSection = vi.fn()
    const onNextSection = vi.fn()

    const { rerender } = render(
      <ExamBottomPalette
        allQuestions={questions}
        answers={{
          q1: { value: "ans", updatedAt: 1, dirty: false },
        }}
        flagged={{ q2: true }}
        answeredCount={1}
        totalQuestions={3}
        activeSectionIndex={0}
        totalSections={2}
        activeQuestionId="q1"
        onJumpToQuestion={onJumpToQuestion}
        onPrevSection={onPrevSection}
        onNextSection={onNextSection}
      />
    )

    expect(screen.getByText("1/3")).toBeTruthy()
    expect(document.querySelectorAll('[data-slot="palette-section-separator"]')).toHaveLength(1)
    const q1Btn = screen.getByRole("button", { name: "1" })
    expect(q1Btn.getAttribute("aria-current")).toBe("true")

    const q2Btn = screen.getByRole("button", { name: "2" })
    expect(q2Btn.querySelector("span")).toBeTruthy()

    const q3Btn = screen.getByRole("button", { name: "3" })
    fireEvent.click(q3Btn)
    expect(onJumpToQuestion).toHaveBeenCalledWith("q3", 1)

    const prevBtn = screen.getByRole("button", {
      name: "Phần trước",
    }) as HTMLButtonElement
    const nextBtn = screen.getByRole("button", {
      name: "Phần tiếp theo",
    }) as HTMLButtonElement
    expect(prevBtn.disabled).toBe(true)
    expect(nextBtn.disabled).toBe(false)
    expect(prevBtn.getAttribute("title")).toBe("Phần trước (Phím [)")
    expect(nextBtn.getAttribute("title")).toBe("Phần tiếp theo (Phím ])")

    fireEvent.click(nextBtn)
    expect(onNextSection).toHaveBeenCalledTimes(1)

    rerender(
      <ExamBottomPalette
        allQuestions={questions}
        answers={{}}
        flagged={{}}
        answeredCount={0}
        totalQuestions={3}
        activeSectionIndex={1}
        totalSections={2}
        activeQuestionId={null}
        onJumpToQuestion={onJumpToQuestion}
        onPrevSection={onPrevSection}
        onNextSection={onNextSection}
      />
    )

    expect(
      (screen.getByRole("button", { name: "Phần trước" }) as HTMLButtonElement)
        .disabled
    ).toBe(false)
    expect(
      (
        screen.getByRole("button", {
          name: "Phần tiếp theo",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true)
  })

  it("hỗ trợ lọc Tất cả | Chưa làm | Đánh dấu", () => {
    render(
      <ExamBottomPalette
        allQuestions={questions}
        answers={{
          q1: { value: "ans", updatedAt: 1, dirty: false },
        }}
        flagged={{ q2: true }}
        answeredCount={1}
        totalQuestions={3}
        activeSectionIndex={0}
        totalSections={2}
        activeQuestionId={null}
        onJumpToQuestion={vi.fn()}
        onPrevSection={vi.fn()}
        onNextSection={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole("radio", { name: "Chưa làm" }))
    expect(screen.queryByRole("button", { name: "1" })).toBeNull()
    expect(screen.getByRole("button", { name: "2" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "3" })).toBeTruthy()

    fireEvent.click(screen.getByRole("radio", { name: "Đánh dấu" }))
    expect(screen.queryByRole("button", { name: "1" })).toBeNull()
    expect(screen.getByRole("button", { name: "2" })).toBeTruthy()
    expect(screen.queryByRole("button", { name: "3" })).toBeNull()

    fireEvent.click(screen.getByRole("radio", { name: "Tất cả" }))
    expect(screen.getByRole("button", { name: "1" })).toBeTruthy()
  })
})
