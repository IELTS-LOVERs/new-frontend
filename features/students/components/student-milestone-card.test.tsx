import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { StudentTrackingSummary } from "@/lib/api/types"
import { StudentMilestoneCard } from "./student-milestone-card"

vi.mock("./student-tracking-edit-dialog", () => ({
  StudentTrackingEditDialog: () => <div data-testid="tracking-edit-dialog" />,
}))

const sampleTracking: StudentTrackingSummary = {
  phone: "0901234567",
  parentPhone: "0987654321",
  classLevelLabel: "IELTS 6.5+",
  targetBand: 7.0,
  examDate: "2026-12-20T00:00:00Z",
  daysToExam: 14,
  isExamWithinTwoMonths: true,
  tuitionFee: "12.000.000đ",
  academicNotes: "Cần tập trung Task 2 Coherence & Cohesion",
  milestoneTests: [
    {
      milestoneKey: "entrance",
      testDate: "2026-09-01T00:00:00Z",
      listening: 5.5,
      reading: 6.0,
      writing: 5.5,
      speaking: 5.5,
    },
  ],
}

afterEach(() => {
  cleanup()
})

describe("StudentMilestoneCard", () => {
  it("hides sensitive PII fields, academicNotes, and Cập nhật button for grader", () => {
    render(
      <StudentMilestoneCard
        student={{ id: "stu-1", fullName: "Minh Anh", email: "minhanh@example.com" }}
        tracking={sampleTracking}
        canEdit={false}
        hideSensitiveFields
      />
    )

    expect(screen.getByText("Band 7.0")).toBeTruthy()
    expect(screen.getByText("6.0")).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Cập nhật/i })).toBeNull()
    expect(screen.queryByText("SĐT học viên")).toBeNull()
    expect(screen.queryByText("SĐT phụ huynh")).toBeNull()
    expect(screen.queryByText("Học phí")).toBeNull()
    expect(screen.queryByText("0901234567")).toBeNull()
    expect(screen.queryByText("0987654321")).toBeNull()
    expect(screen.queryByText("12.000.000đ")).toBeNull()
    expect(screen.queryByText(/Cần tập trung Task 2/)).toBeNull()
  })

  it("shows phone, parentPhone, tuitionFee, academicNotes, and Cập nhật button when canEdit is true and hideSensitiveFields is false", () => {
    render(
      <StudentMilestoneCard
        student={{ id: "stu-1", fullName: "Minh Anh", email: "minhanh@example.com" }}
        tracking={sampleTracking}
      />
    )

    expect(screen.getByRole("button", { name: /Cập nhật/i })).toBeTruthy()
    expect(screen.getByText("SĐT học viên")).toBeTruthy()
    expect(screen.getByText("0901234567")).toBeTruthy()
    expect(screen.getByText("0987654321")).toBeTruthy()
    expect(screen.getByText("12.000.000đ")).toBeTruthy()
    expect(screen.getByText(/Cần tập trung Task 2/)).toBeTruthy()
  })
})
