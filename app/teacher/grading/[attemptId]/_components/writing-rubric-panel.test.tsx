import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WritingRubricPanel } from "./writing-rubric-panel"

afterEach(() => {
  cleanup()
})

describe("WritingRubricPanel", () => {
  it("renders 4 criterion comment textareas per task with maxLength=2000 and char counter", () => {
    const onCriterionCommentChange = vi.fn()

    render(
      <WritingRubricPanel
        hasTask1={true}
        hasTask2={true}
        previewOverall="6.5"
        task1Score="6.0"
        onTask1ScoreChange={vi.fn()}
        task1Comment=""
        onTask1CommentChange={vi.fn()}
        task2Score="7.0"
        onTask2ScoreChange={vi.fn()}
        task2Comment=""
        onTask2CommentChange={vi.fn()}
        generalFeedback=""
        onGeneralFeedbackChange={vi.fn()}
        task1CriteriaComments={{
          taskAchievement: "Tổng quan rõ",
          coherence: "",
          lexical: "",
          grammar: "",
        }}
        task2CriteriaComments={{
          taskAchievement: "",
          coherence: "",
          lexical: "",
          grammar: "",
        }}
        onCriterionCommentChange={onCriterionCommentChange}
        onCriteriaChange={vi.fn()}
        onToggleErrorTag={vi.fn()}
      />
    )

    const t1Ta = screen.getByLabelText(/Nhận xét TA \(Task Achievement\) Task 1/i) as HTMLTextAreaElement
    const t1Cc = screen.getByLabelText(/Nhận xét CC \(Coherence & Cohesion\) Task 1/i) as HTMLTextAreaElement
    const t1Lr = screen.getByLabelText(/Nhận xét LR \(Lexical Resource\) Task 1/i) as HTMLTextAreaElement
    const t1Gra = screen.getByLabelText(/Nhận xét GRA \(Grammatical Range\) Task 1/i) as HTMLTextAreaElement
    const t2Tr = screen.getByLabelText(/Nhận xét TR \(Task Response\) Task 2/i) as HTMLTextAreaElement

    expect(t1Ta.maxLength).toBe(2000)
    expect(t1Ta.value).toBe("Tổng quan rõ")
    expect(t1Cc).toBeTruthy()
    expect(t1Lr).toBeTruthy()
    expect(t1Gra).toBeTruthy()
    expect(t2Tr).toBeTruthy()
    expect(screen.getByText("12/2000")).toBeTruthy()

    fireEvent.change(t2Tr, { target: { value: "Lập luận chặt chẽ" } })
    expect(onCriterionCommentChange).toHaveBeenCalledWith(2, "taskAchievement", "Lập luận chặt chẽ")
  })

  it("disables all inputs and textareas when readOnly is true", () => {
    render(
      <WritingRubricPanel
        hasTask1={true}
        hasTask2={false}
        previewOverall="6.0"
        task1Score="6.0"
        onTask1ScoreChange={vi.fn()}
        task1Comment=""
        onTask1CommentChange={vi.fn()}
        task2Score={null}
        onTask2ScoreChange={vi.fn()}
        task2Comment=""
        onTask2CommentChange={vi.fn()}
        generalFeedback=""
        onGeneralFeedbackChange={vi.fn()}
        onCriterionCommentChange={vi.fn()}
        onCriteriaChange={vi.fn()}
        onToggleErrorTag={vi.fn()}
        readOnly={true}
      />
    )

    const t1Ta = screen.getByLabelText(/Nhận xét TA \(Task Achievement\) Task 1/i) as HTMLTextAreaElement
    expect(t1Ta.disabled).toBe(true)
    const generalInput = screen.getByLabelText("Nhận xét tổng quan") as HTMLTextAreaElement
    expect(generalInput.disabled).toBe(true)
    const bandBtn = screen.getByRole("button", { name: "6.0" }) as HTMLButtonElement
    expect(bandBtn.disabled).toBe(true)
  })
})
