import * as React from "react"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PlacementIntakeForm } from "./components/placement-intake-form"

const mockPush = vi.fn()

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}))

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

beforeEach(() => {
  mockPush.mockReset()
})

describe("PlacementIntakeForm", () => {
  it("pre-fills 6 fields from intakeDefaults and validates required fields before submit", async () => {
    const onSubmit = vi.fn()

    render(
      <PlacementIntakeForm
        intakeDefaults={{
          fullName: "Nguyễn Văn A",
          classLevelLabel: "",
          phone: "0901234567",
          parentPhone: "",
          targetBand: 6.5,
          examDate: "2027-03-15",
        }}
        examTitle="Placement Test Đầu Vào"
        durationMinutes={60}
        onSubmit={onSubmit}
      />
    )

    expect((screen.getByLabelText(/Họ và tên/i) as HTMLInputElement).value).toBe("Nguyễn Văn A")
    expect((screen.getByLabelText(/SĐT cá nhân/i) as HTMLInputElement).value).toBe("0901234567")

    fireEvent.click(
      screen.getByRole("button", { name: /Lưu thông tin & Bắt đầu làm bài/i })
    )

    await waitFor(() => {
      expect(screen.getByText(/Vui lòng nhập lớp \/ trình độ hiện tại/i)).toBeTruthy()
      expect(screen.getByText(/Vui lòng nhập SĐT phụ huynh/i)).toBeTruthy()
    })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("submits all 6 validated fields to start placement", async () => {
    const onSubmit = vi.fn().mockResolvedValue({ attemptId: "att-place-1" })

    render(
      <PlacementIntakeForm
        intakeDefaults={{
          fullName: "Trần Thị B",
          classLevelLabel: "IELTS 5.5",
          phone: "0912345678",
          parentPhone: "0987654321",
          targetBand: 7.0,
          examDate: "2027-04-20",
        }}
        examTitle="Placement Test Đầu Vào"
        durationMinutes={90}
        onSubmit={onSubmit}
      />
    )

    fireEvent.click(
      screen.getByRole("button", { name: /Lưu thông tin & Bắt đầu làm bài/i })
    )

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        fullName: "Trần Thị B",
        classLevelLabel: "IELTS 5.5",
        phone: "0912345678",
        parentPhone: "0987654321",
        targetBand: 7.0,
        examDate: "2027-04-20",
      })
    })
  })
})
