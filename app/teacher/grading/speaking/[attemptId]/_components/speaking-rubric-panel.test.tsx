import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  SpeakingRubricPanel,
  computeSpeakingOverall,
} from "./speaking-rubric-panel"

describe("computeSpeakingOverall", () => {
  it("làm tròn chuẩn IELTS 0.5 từ trung bình 4 tiêu chí Speaking", () => {
    expect(computeSpeakingOverall({ fc: 7, lr: 7.5, gra: 7, p: 7.5 })).toBe(7.5)
    expect(computeSpeakingOverall({ fc: 6.5, lr: 7, gra: 6.5, p: 6.5 })).toBe(6.5)
    expect(computeSpeakingOverall({ fc: 6, lr: 6, gra: 6.5, p: 6 })).toBe(6.0)
    expect(computeSpeakingOverall({ fc: 7, lr: 7, gra: null, p: 7 })).toBeNull()
  })
})

describe("SpeakingRubricPanel", () => {
  afterEach(() => {
    cleanup()
  })

  it("tự động tính Overall khi đủ 4 tiêu chí và gửi đúng payload khi bấm Lưu điểm", () => {
    const onSave = vi.fn()

    render(
      <SpeakingRubricPanel
        initialCriteria={{ fc: 7, lr: 7.5, gra: 7, p: 7 }}
        initialNotes="Trả lời mạch lạc."
        initialNextFocus="Giảm từ đệm 'um' ở Part 3."
        hasNext={true}
        isPending={false}
        onSave={onSave}
      />
    )

    expect(screen.getByText("7.0")).toBeTruthy()
    expect(screen.getAllByRole("combobox")).toHaveLength(4)

    fireEvent.change(screen.getByLabelText(/Nhận xét tổng quan/i), {
      target: { value: "Phát âm rõ ràng, ý tốt." },
    })
    fireEvent.change(screen.getByLabelText(/Trọng tâm cần cải thiện/i), {
      target: { value: "Mở rộng ví dụ Part 2." },
    })

    fireEvent.click(screen.getByRole("button", { name: /^Lưu điểm$/i }))

    expect(onSave).toHaveBeenCalledWith(
      {
        criteria: { fc: 7, lr: 7.5, gra: 7, p: 7 },
        overallBand: 7.0,
        notes: "Phát âm rõ ràng, ý tốt.",
        nextFocus: "Mở rộng ví dụ Part 2.",
      },
      false
    )

    fireEvent.click(screen.getByRole("button", { name: /Lưu & bài tiếp theo/i }))
    expect(onSave).toHaveBeenLastCalledWith(
      expect.objectContaining({ overallBand: 7.0 }),
      true
    )
  })

  it("vô hiệu hóa nút lưu khi thiếu tiêu chí hoặc ở chế độ chỉ xem", () => {
    const onSave = vi.fn()
    const { rerender } = render(
      <SpeakingRubricPanel
        initialCriteria={{ fc: 7, lr: null, gra: null, p: null }}
        initialNotes=""
        initialNextFocus=""
        hasNext={false}
        isPending={false}
        onSave={onSave}
      />
    )

    const saveBtn = screen.getByRole("button", { name: /^Lưu điểm$/i }) as HTMLButtonElement
    expect(saveBtn.disabled).toBe(true)

    rerender(
      <SpeakingRubricPanel
        initialCriteria={{ fc: 7, lr: 7, gra: 7, p: 7 }}
        initialNotes=""
        initialNextFocus=""
        hasNext={true}
        isPending={false}
        readOnly={true}
        onSave={onSave}
      />
    )

    expect((screen.getByRole("button", { name: /^Lưu điểm$/i }) as HTMLButtonElement).disabled).toBe(
      true
    )
  })
})
