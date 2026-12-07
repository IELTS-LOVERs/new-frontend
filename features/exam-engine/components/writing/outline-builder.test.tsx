import * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { OutlineBuilder } from "./outline-builder"
import type { WritingOutlineDto } from "@/lib/api/types"

describe("OutlineBuilder", () => {
  afterEach(() => {
    cleanup()
  })

  it("hiển thị form Task 1 với diagramAbout, overview, 2 nhóm Body mặc định và cho phép thêm nhóm thứ 3", () => {
    function Harness() {
      const [outline, setOutline] = React.useState<WritingOutlineDto>({
        questionId: "507f1f77bcf86cd799439011",
        task: 1,
        task1: {
          diagramAbout: "",
          overview: "",
          bodyGroups: [
            { label: "Body 1", details: "" },
            { label: "Body 2", details: "" },
          ],
        },
        updatedAt: new Date().toISOString(),
      })
      return (
        <OutlineBuilder
          task={1}
          questionId="507f1f77bcf86cd799439011"
          outline={outline}
          saveStatus="saved"
          onChange={(next) => setOutline((prev) => ({ ...prev, ...next }))}
          onStartWriting={vi.fn()}
        />
      )
    }

    render(<Harness />)

    expect(screen.getByText("Phân tích đề & Lập dàn ý")).toBeTruthy()
    expect(screen.getByLabelText(/What is the diagram about\?/i)).toBeTruthy()
    expect(screen.getByLabelText(/Overview – main features/i)).toBeTruthy()
    expect(screen.getByDisplayValue("Body 1")).toBeTruthy()
    expect(screen.getByDisplayValue("Body 2")).toBeTruthy()

    const addBtn = screen.getByRole("button", { name: /Thêm nhóm Body 3/i })
    fireEvent.click(addBtn)
    expect(screen.getByDisplayValue("Body 3")).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Thêm nhóm Body 3/i })).toBeNull()
  })

  it("hiển thị form Task 2 với Position, 4 kiểu OrganisationPicker và các thẻ PEEL (hỗ trợ thêm Body 3)", () => {
    const onChange = vi.fn()
    const onStartWriting = vi.fn()

    function Harness() {
      const [outline, setOutline] = React.useState<WritingOutlineDto>({
        questionId: "507f1f77bcf86cd799439012",
        task: 2,
        task2: {
          position: "",
          organisation: "parallel",
          paragraphs: [{}, {}],
        },
        updatedAt: new Date().toISOString(),
      })
      return (
        <OutlineBuilder
          task={2}
          questionId="507f1f77bcf86cd799439012"
          outline={outline}
          saveStatus="saving"
          onChange={(next) => {
            onChange(next)
            setOutline((prev) => ({ ...prev, ...next }))
          }}
          onStartWriting={onStartWriting}
        />
      )
    }

    render(<Harness />)

    expect(screen.getByText("Đang lưu…")).toBeTruthy()
    expect(screen.getByLabelText(/Position/i)).toBeTruthy()
    expect(screen.getByRole("radio", { name: /Parallel/i })).toBeTruthy()
    expect(screen.getByRole("radio", { name: /Single Point Paragraph/i })).toBeTruthy()
    expect(screen.getByRole("radio", { name: /Counter Argument/i })).toBeTruthy()
    expect(screen.getByRole("radio", { name: /It depends/i })).toBeTruthy()

    // Chọn Counter Argument → hiển thị nhãn Nhượng bộ / Phản biện
    fireEvent.click(screen.getByRole("radio", { name: /Counter Argument/i }))
    expect(screen.getByText(/Body 1 — Nhượng bộ/i)).toBeTruthy()
    expect(screen.getByText(/Body 2 — Phản biện/i)).toBeTruthy()

    // Mặc định có 2 đoạn PEEL (8 ô P/E/E/L)
    expect(screen.getAllByLabelText(/^Point/i)).toHaveLength(2)
    expect(screen.getAllByLabelText(/^Explanation/i)).toHaveLength(2)
    expect(screen.getAllByLabelText(/^Example/i)).toHaveLength(2)
    expect(screen.getAllByLabelText(/^Link/i)).toHaveLength(2)

    // Thêm Body 3 → 3 đoạn PEEL
    fireEvent.click(screen.getByRole("button", { name: /Thêm đoạn Body 3/i }))
    expect(screen.getAllByLabelText(/^Point/i)).toHaveLength(3)

    fireEvent.click(screen.getByRole("button", { name: /Bắt đầu viết/i }))
    expect(onStartWriting).toHaveBeenCalledTimes(1)
  })
})
