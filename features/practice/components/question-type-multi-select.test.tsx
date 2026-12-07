import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { QuestionTypeMultiSelect } from "./question-type-multi-select"

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {}
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {}
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {}
  }
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
})

afterEach(() => {
  cleanup()
})

describe("QuestionTypeMultiSelect", () => {
  it("renders grouped Vietnamese question type categories and toggles multi-selection", () => {
    const onChange = vi.fn()

    function Harness() {
      const [selected, setSelected] = React.useState<string[]>([])
      return (
        <QuestionTypeMultiSelect
          skill="reading"
          selectedTypes={selected}
          onChange={(next) => {
            setSelected(next)
            onChange(next)
          }}
        />
      )
    }

    render(<Harness />)

    const trigger = screen.getByRole("button", { name: /Dạng câu hỏi/i })
    fireEvent.click(trigger)

    expect(screen.getByText("Trắc nghiệm")).toBeTruthy()
    expect(screen.getByText("Matching")).toBeTruthy()
    expect(screen.getByText("Completion")).toBeTruthy()
    expect(screen.getByText("Labelling")).toBeTruthy()
    expect(screen.getByText("Short answer")).toBeTruthy()

    fireEvent.click(screen.getByText(/Matching Headings/i))
    expect(onChange).toHaveBeenLastCalledWith(["matching_headings"])

    fireEvent.click(screen.getByText(/True \/ False \/ Not Given/i))
    expect(onChange).toHaveBeenLastCalledWith([
      "matching_headings",
      "true_false_not_given",
    ])

    expect(screen.getByTestId("question-type-selected-count").textContent).toBe("2")

    fireEvent.click(screen.getByRole("button", { name: /Xóa chọn/i }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it("filters question types via Command search and adapts options to Listening skill", () => {
    render(
      <QuestionTypeMultiSelect
        skill="listening"
        selectedTypes={["map_labelling"]}
        onChange={vi.fn()}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: /Dạng câu hỏi/i }))
    expect(screen.getByText(/Map Labelling/i)).toBeTruthy()
    expect(screen.queryByText(/True \/ False \/ Not Given/i)).toBeNull()

    const searchInput = screen.getByPlaceholderText("Tìm dạng câu hỏi...")
    fireEvent.change(searchInput, { target: { value: "Map" } })
    expect(screen.getByText(/Map Labelling/i)).toBeTruthy()
  })
})
