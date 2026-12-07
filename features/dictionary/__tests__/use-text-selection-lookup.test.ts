import * as React from "react"
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  extractContextSentence,
  useTextSelectionLookup,
  type TextSelectionLookupMatch,
} from "../hooks/use-text-selection-lookup"

function Harness({
  enabled = true,
  onSelect,
}: {
  enabled?: boolean
  onSelect: (match: TextSelectionLookupMatch) => void
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  useTextSelectionLookup({ containerRef: ref, enabled, onSelect })
  return React.createElement(
    "div",
    null,
    React.createElement("p", { "data-testid": "outside" }, "Outside paragraph text."),
    React.createElement(
      "div",
      { ref, "data-testid": "inside" },
      React.createElement(
        "p",
        { "data-testid": "para" },
        "Urban microforests cool down dense cities. Trees also improve biodiversity."
      ),
      React.createElement("input", {
        "data-testid": "input-el",
        defaultValue: "editable input value",
      }),
      React.createElement("textarea", {
        "data-testid": "textarea-el",
        defaultValue: "editable textarea value",
      })
    )
  )
}

function mockSelection(node: Node, start: number, end: number, overrideText?: string) {
  const range = document.createRange()
  range.setStart(node, start)
  range.setEnd(node, end)
  range.getBoundingClientRect = () =>
    ({
      left: 100,
      top: 120,
      right: 200,
      bottom: 144,
      width: 100,
      height: 24,
      x: 100,
      y: 120,
      toJSON: () => ({}),
    }) as DOMRect

  const selection = window.getSelection()
  if (!selection) throw new Error("Selection API unavailable")
  selection.removeAllRanges()
  selection.addRange(range)
  if (overrideText !== undefined) {
    vi.spyOn(selection, "toString").mockReturnValue(overrideText)
    vi.spyOn(range, "toString").mockReturnValue(overrideText)
  }
}

describe("useTextSelectionLookup", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    window.getSelection()?.removeAllRanges()
    cleanup()
  })

  it("debounces 250ms and reports selected text with containing contextSentence", () => {
    const onSelect = vi.fn()
    const { getByTestId } = render(React.createElement(Harness, { onSelect }))
    const para = getByTestId("para")
    const textNode = para.firstChild as Text

    mockSelection(textNode, 6, 18) // "microforests"
    fireEvent.mouseUp(para)

    expect(onSelect).not.toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(249)
    })
    expect(onSelect).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect.mock.calls[0][0].text).toBe("microforests")
    expect(onSelect.mock.calls[0][0].contextSentence).toContain(
      "Urban microforests cool down dense cities."
    )
    expect(onSelect.mock.calls[0][0].rect.width).toBe(100)
  })

  it("caps selection text at 500 characters", () => {
    const onSelect = vi.fn()
    const { getByTestId } = render(React.createElement(Harness, { onSelect }))
    const para = getByTestId("para")
    const textNode = para.firstChild as Text
    const longText = "a".repeat(650)

    mockSelection(textNode, 0, 10, longText)
    fireEvent.mouseUp(para)

    act(() => {
      vi.advanceTimersByTime(250)
    })
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect.mock.calls[0][0].text).toHaveLength(500)
  })

  it("ignores selections inside input/textarea or outside container or when disabled", () => {
    const onSelect = vi.fn()
    const { getByTestId, rerender } = render(
      React.createElement(Harness, { onSelect })
    )

    // Outside container
    const outside = getByTestId("outside")
    mockSelection(outside.firstChild as Text, 0, 7)
    fireEvent.mouseUp(outside)
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(onSelect).not.toHaveBeenCalled()

    // Inside input
    const input = getByTestId("input-el") as HTMLInputElement
    const para = getByTestId("para")
    input.focus()
    mockSelection(para.firstChild as Text, 0, 5)
    fireEvent.mouseUp(input)
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(onSelect).not.toHaveBeenCalled()
    input.blur()

    // Disabled
    rerender(React.createElement(Harness, { enabled: false, onSelect }))
    mockSelection(para.firstChild as Text, 6, 18)
    fireEvent.mouseUp(para)
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(onSelect).not.toHaveBeenCalled()
  })

  it("extractContextSentence isolates the sentence around the selected word", () => {
    const block =
      "First sentence here. Urban microforests cool cities quickly. Last sentence."
    expect(extractContextSentence(block, "microforests")).toBe(
      "Urban microforests cool cities quickly."
    )
  })
})
