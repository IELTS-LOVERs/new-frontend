import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { MoveExamsDialog } from "./collection-exam-dialogs"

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
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  }
})

function MoveExamsDialogHarness({
  onConfirm,
  onTargetChange,
}: {
  onConfirm: () => void
  onTargetChange?: (val: string) => void
}) {
  const [moveTargetColId, setMoveTargetColId] = React.useState("")
  return (
    <MoveExamsDialog
      open
      onOpenChange={vi.fn()}
      activeCollectionName="Cam 17"
      selectedCount={2}
      moveTargets={[
        { id: "c1", label: "Cam 18" },
        { id: "c2", label: "Cam 19" },
      ]}
      moveTargetColId={moveTargetColId}
      onMoveTargetColIdChange={(val) => {
        setMoveTargetColId(val)
        onTargetChange?.(val)
      }}
      isPending={false}
      onConfirm={onConfirm}
    />
  )
}

describe("MoveExamsDialog (real Radix Select)", () => {
  let errorSpy: ReturnType<typeof vi.spyOn>
  let warnSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.clearAllMocks()
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  afterEach(() => {
    const logged = [
      ...errorSpy.mock.calls.flat().map(String),
      ...warnSpy.mock.calls.flat().map(String),
    ].join("\n")
    expect(logged).not.toMatch(/\b(controlled|uncontrolled)\b/i)
    errorSpy.mockRestore()
    warnSpy.mockRestore()
    cleanup()
  })

  it("stays controlled from moveTargetColId='' when selecting 'Cam 18' without React/Radix controlled/uncontrolled errors", () => {
    const onConfirm = vi.fn()
    const onTargetChange = vi.fn()

    render(<MoveExamsDialogHarness onConfirm={onConfirm} onTargetChange={onTargetChange} />)

    const combobox = screen.getByRole("combobox", { name: "Bộ đề đích" })
    expect(combobox.textContent).toContain("-- Chọn bộ đề đích --")

    const confirmBtn = screen.getByRole("button", { name: "Xác nhận chuyển" }) as HTMLButtonElement
    expect(confirmBtn.disabled).toBe(true)

    fireEvent.keyDown(combobox, { key: "ArrowDown" })
    const option = screen.getByRole("option", { name: "Cam 18" })
    fireEvent.click(option)

    expect(onTargetChange).toHaveBeenCalledWith("c1")
    expect(screen.getByRole("combobox", { name: "Bộ đề đích" }).textContent).toContain("Cam 18")
    expect(confirmBtn.disabled).toBe(false)

    fireEvent.click(confirmBtn)
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })
})
