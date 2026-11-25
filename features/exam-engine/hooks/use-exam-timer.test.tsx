import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, renderHook } from "@testing-library/react"
import { useExamTimer } from "./use-exam-timer"
import { useExamSessionStore } from "@/stores/exam-session.store"
import type { CandidateExam } from "@/lib/api/types"

const exam: CandidateExam = {
  id: "exam-1",
  title: "Mock exam",
  durationMinutes: 60,
  sections: [],
}

describe("useExamTimer", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: [
        "setTimeout",
        "clearTimeout",
        "setInterval",
        "clearInterval",
        "Date",
        "performance",
      ],
    })
    useExamSessionStore.getState().reset()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
    useExamSessionStore.getState().reset()
  })

  it("đếm ngược theo deadlineMono và gọi onExpire đúng một lần", () => {
    const onExpire = vi.fn()

    act(() => {
      useExamSessionStore.getState().init("attempt-1", exam, 10)
    })

    const { result } = renderHook(() => useExamTimer(onExpire))
    expect(result.current.secondsLeft).toBe(10)
    expect(result.current.isActive).toBe(true)

    act(() => {
      vi.advanceTimersByTime(3_000)
    })
    expect(result.current.secondsLeft).toBe(7)

    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(result.current.secondsLeft).toBe(0)
    expect(onExpire).toHaveBeenCalledTimes(1)

    // Không gọi lại onExpire ở các tick sau khi đã hết giờ.
    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(onExpire).toHaveBeenCalledTimes(1)
  })

  it("giữ nguyên interval khi onExpire là inline callback thay đổi qua các lần re-render", () => {
    const setIntervalSpy = vi.spyOn(globalThis, "setInterval")
    const expireSpy1 = vi.fn()
    const expireSpy2 = vi.fn()

    act(() => {
      useExamSessionStore.getState().init("attempt-1", exam, 5)
    })

    const { result, rerender } = renderHook(
      ({ cb }: { cb: () => void }) => useExamTimer(() => cb()),
      { initialProps: { cb: expireSpy1 } }
    )

    const initialIntervalCalls = setIntervalSpy.mock.calls.length
    expect(initialIntervalCalls).toBe(1)

    // Re-render nhiều lần với inline callback mới → interval không bị tạo lại
    rerender({ cb: expireSpy1 })
    rerender({ cb: expireSpy2 })
    expect(setIntervalSpy).toHaveBeenCalledTimes(1)

    act(() => {
      vi.advanceTimersByTime(5_000)
    })

    expect(result.current.secondsLeft).toBe(0)
    expect(expireSpy1).not.toHaveBeenCalled()
    expect(expireSpy2).toHaveBeenCalledTimes(1)

    // Re-render sau khi đã hết giờ vẫn không kích hoạt lại onExpire
    rerender({ cb: expireSpy2 })
    act(() => {
      vi.advanceTimersByTime(2_000)
    })
    expect(expireSpy2).toHaveBeenCalledTimes(1)
    expect(setIntervalSpy).toHaveBeenCalledTimes(1)
  })

  it("resyncTimer gia hạn deadlineMono cho phép đếm ngược và onExpire mới", () => {
    const onExpire = vi.fn()

    act(() => {
      useExamSessionStore.getState().init("attempt-1", exam, 3)
    })

    const { result } = renderHook(() => useExamTimer(onExpire))
    act(() => {
      vi.advanceTimersByTime(3_000)
    })
    expect(result.current.secondsLeft).toBe(0)
    expect(onExpire).toHaveBeenCalledTimes(1)

    // Giáo viên gia hạn thời gian qua server resync
    act(() => {
      useExamSessionStore.getState().resyncTimer(4)
    })
    expect(result.current.secondsLeft).toBe(4)

    act(() => {
      vi.advanceTimersByTime(4_000)
    })
    expect(result.current.secondsLeft).toBe(0)
    expect(onExpire).toHaveBeenCalledTimes(2)
  })

  it("giữ nguyên 0 giây khi chưa có deadline", () => {
    const { result } = renderHook(() => useExamTimer())
    expect(result.current.secondsLeft).toBe(0)
    expect(result.current.isActive).toBe(false)
  })
})
