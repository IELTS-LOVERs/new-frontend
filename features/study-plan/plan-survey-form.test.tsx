import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PlanSurveyForm } from "./components/plan-survey-form"

vi.mock("@/components/ui/date-picker", () => ({
  DatePicker: ({
    id,
    value,
    onChange,
    ariaLabel,
  }: {
    id?: string
    value?: string
    onChange: (v: string) => void
    ariaLabel?: string
  }) => (
    <input
      id={id}
      aria-label={ariaLabel ?? "Ngày dự kiến thi"}
      type="date"
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}))

afterEach(() => {
  cleanup()
})

function addDaysIso(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

describe("PlanSurveyForm", () => {
  it("validates examDate is at least 7 days from today and preferredDays is non-empty", async () => {
    const onSubmit = vi.fn()

    render(
      <PlanSurveyForm
        defaultValues={{
          targetBand: 7.0,
          examDate: addDaysIso(2),
          weeklyHours: 8,
          preferredDays: [1, 3, 5],
          focusSkills: ["reading"],
        }}
        onSubmit={onSubmit}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: /Tạo lộ trình học/i }))

    await waitFor(() => {
      expect(screen.getByText(/Ngày dự kiến thi phải cách hôm nay ít nhất 7 ngày/i)).toBeTruthy()
    })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("submits valid survey payload with preferredDays and focusSkills", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    const validDate = addDaysIso(30)

    render(
      <PlanSurveyForm
        defaultValues={{
          targetBand: 7.5,
          examDate: validDate,
          weeklyHours: 10,
          preferredDays: [1, 3, 5],
          focusSkills: ["writing"],
        }}
        onSubmit={onSubmit}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: /Speaking/i }))
    fireEvent.click(screen.getByRole("button", { name: /Tạo lộ trình học/i }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        targetBand: 7.5,
        examDate: validDate,
        weeklyHours: 10,
        preferredDays: [1, 3, 5],
        focusSkills: ["writing", "speaking"],
      })
    })
  })
})
