import * as React from "react"
import type { Editor } from "@tiptap/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { RichTextToolbar } from "./toolbar"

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
})

afterEach(() => {
  cleanup()
})

function createMockEditor(
  overrides: {
    fontSize?: string
    lineHeight?: string
  } = {}
) {
  const calls = {
    focus: vi.fn(),
    setFontSize: vi.fn(),
    unsetFontSize: vi.fn(),
    setBlockLineHeight: vi.fn(),
    unsetBlockLineHeight: vi.fn(),
    run: vi.fn(),
  }

  const chainObj = {
    focus: () => {
      calls.focus()
      return chainObj
    },
    setFontSize: (value: string) => {
      calls.setFontSize(value)
      return chainObj
    },
    unsetFontSize: () => {
      calls.unsetFontSize()
      return chainObj
    },
    setBlockLineHeight: (value: string) => {
      calls.setBlockLineHeight(value)
      return chainObj
    },
    unsetBlockLineHeight: () => {
      calls.unsetBlockLineHeight()
      return chainObj
    },
    toggleBold: () => chainObj,
    toggleItalic: () => chainObj,
    toggleUnderline: () => chainObj,
    toggleStrike: () => chainObj,
    toggleHighlight: () => chainObj,
    setHeading: () => chainObj,
    setParagraph: () => chainObj,
    setTextAlign: () => chainObj,
    unsetTextAlign: () => chainObj,
    toggleBulletList: () => chainObj,
    toggleOrderedList: () => chainObj,
    toggleBlockquote: () => chainObj,
    undo: () => chainObj,
    redo: () => chainObj,
    unsetAllMarks: () => chainObj,
    clearNodes: () => chainObj,
    run: () => {
      calls.run()
      return true
    },
  }

  const editor = {
    on: vi.fn(),
    off: vi.fn(),
    isActive: vi.fn(() => false),
    can: vi.fn(() => ({ undo: () => false, redo: () => false })),
    getAttributes: vi.fn((type: string) => {
      if (type === "textStyle") {
        return overrides.fontSize ? { fontSize: overrides.fontSize } : {}
      }
      if (type === "paragraph") {
        return overrides.lineHeight ? { lineHeight: overrides.lineHeight } : {}
      }
      return {}
    }),
    chain: () => chainObj,
  } as unknown as Editor

  return { editor, calls }
}

describe("RichTextToolbar <Select> controls", () => {
  it("sets and unsets fontSize via '__default__' sentinel", () => {
    const { editor, calls } = createMockEditor({ fontSize: "18px" })

    render(<RichTextToolbar editor={editor} />)

    const sizeTrigger = screen.getByRole("combobox", { name: "Cỡ chữ" })
    expect(sizeTrigger.textContent).toContain("18")

    fireEvent.keyDown(sizeTrigger, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "24" }))
    expect(calls.focus).toHaveBeenCalledTimes(1)
    expect(calls.setFontSize).toHaveBeenCalledWith("24px")
    expect(calls.run).toHaveBeenCalledTimes(1)

    fireEvent.keyDown(sizeTrigger, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "14 (Mặc định)" }))
    expect(calls.unsetFontSize).toHaveBeenCalledTimes(1)
  })

  it("sets and unsets lineHeight via '__default__' sentinel", () => {
    const { editor, calls } = createMockEditor({ lineHeight: "1.6" })

    render(<RichTextToolbar editor={editor} />)

    const lhTrigger = screen.getByRole("combobox", { name: "Giãn dòng" })
    expect(lhTrigger.textContent).toContain("1.6×")

    fireEvent.keyDown(lhTrigger, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "1.8×" }))
    expect(calls.focus).toHaveBeenCalledTimes(1)
    expect(calls.setBlockLineHeight).toHaveBeenCalledWith("1.8")

    fireEvent.keyDown(lhTrigger, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "Giãn dòng" }))
    expect(calls.unsetBlockLineHeight).toHaveBeenCalledTimes(1)
  })

  it("renders custom fontSize/lineHeight values and keeps focus away from trigger on close", () => {
    const { editor } = createMockEditor({
      fontSize: "22px",
      lineHeight: "1.9",
    })

    render(
      <div>
        <RichTextToolbar editor={editor} />
        <div className="ProseMirror" tabIndex={0} data-testid="prose">
          Editor content
        </div>
      </div>
    )

    const sizeTrigger = screen.getByRole("combobox", { name: "Cỡ chữ" })
    const lhTrigger = screen.getByRole("combobox", { name: "Giãn dòng" })
    expect(sizeTrigger.textContent).toContain("22px")
    expect(lhTrigger.textContent).toContain("1.9×")

    // When selecting an option, onCloseAutoFocus={(e) => e.preventDefault()} prevents
    // Radix from stealing focus back onto the trigger button.
    const prose = screen.getByTestId("prose")
    prose.focus()
    fireEvent.keyDown(sizeTrigger, { key: "ArrowDown" })
    fireEvent.click(screen.getByRole("option", { name: "18" }))
    expect(document.activeElement).not.toBe(sizeTrigger)
  })
})
