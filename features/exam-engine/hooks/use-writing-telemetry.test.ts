import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, renderHook } from "@testing-library/react"
import { useWritingTelemetry } from "./use-writing-telemetry"

function setDocumentHidden(hidden: boolean) {
  Object.defineProperty(document, "hidden", {
    configurable: true,
    get: () => hidden,
  })
  document.dispatchEvent(new Event("visibilitychange"))
}

describe("useWritingTelemetry", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setDocumentHidden(false)
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    setDocumentHidden(false)
  })

  it("chỉ đếm activeWritingMs khi tab focus và có gõ phím trong 60s gần nhất, dừng khi tab ẩn", () => {
    const { result } = renderHook(() =>
      useWritingTelemetry({
        questionId: "507f1f77bcf86cd799439011",
        editorMode: "structured",
        enabled: true,
      })
    )

    // Chưa gõ gì → không đếm
    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(result.current.activeWritingSeconds).toBe(0)

    // Gõ phím → bắt đầu đếm trong 10s
    act(() => {
      result.current.recordKeystroke()
      vi.advanceTimersByTime(10_000)
    })
    expect(result.current.activeWritingSeconds).toBe(10)

    // Ẩn tab → dừng đếm dù chưa hết 60s
    act(() => {
      setDocumentHidden(true)
      vi.advanceTimersByTime(15_000)
    })
    expect(result.current.activeWritingSeconds).toBe(10)

    // Hiện lại tab và gõ tiếp → đếm tiếp, sau 60s không gõ → dừng
    act(() => {
      setDocumentHidden(false)
      result.current.recordKeystroke()
      vi.advanceTimersByTime(70_000)
    })
    // Chỉ tính tối đa 60s kể từ lần gõ cuối
    expect(result.current.activeWritingSeconds).toBe(70)

    const deltas = result.current.consumeDeltas()
    expect(deltas).toHaveLength(1)
    expect(deltas[0]).toMatchObject({
      questionId: "507f1f77bcf86cd799439011",
      activeWritingMsDelta: 70_000,
      structuredModeMsDelta: 70_000,
      keystrokesDelta: 2,
    })
    // Sau khi consume → delta được reset về 0
    expect(result.current.consumeDeltas()).toEqual([])
  })

  it("phát hiện word-burst (>= 40 từ trong < 2s) vào suspectedInsertCountDelta nhưng bỏ qua chèn collocation có chủ đích", () => {
    const { result } = renderHook(() =>
      useWritingTelemetry({
        questionId: "507f1f77bcf86cd799439011",
        editorMode: "free",
        enabled: true,
      })
    )

    act(() => {
      result.current.recordWordCountChange(5)
    })
    // Chèn có chủ đích (collocation) 45 từ → không tính suspectedInsert
    act(() => {
      result.current.recordWordCountChange(50, { programmatic: true })
    })
    // Chèn bất thường 45 từ trong < 2s → tính suspectedInsertCountDelta
    act(() => {
      vi.advanceTimersByTime(500)
      result.current.recordWordCountChange(95)
    })
    act(() => {
      result.current.recordBlockedPaste()
      result.current.recordBlockedPaste()
    })

    const deltas = result.current.consumeDeltas()
    expect(deltas).toHaveLength(1)
    expect(deltas[0]).toMatchObject({
      questionId: "507f1f77bcf86cd799439011",
      suspectedInsertCountDelta: 1,
      blockedPasteCountDelta: 2,
    })
  })
})
