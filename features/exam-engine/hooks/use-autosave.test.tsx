import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, renderHook } from "@testing-library/react"
import { useAutosave } from "./use-autosave"
import { useExamSessionStore } from "@/stores/exam-session.store"
import { ApiError } from "@/lib/api/client"
import { saveAttemptAnswersApi } from "@/lib/api/attempts"
import { saveAttemptSnapshot } from "../lib/idb"
import type { CandidateExam } from "@/lib/api/types"

vi.mock("@/lib/api/attempts", () => ({
  saveAttemptAnswersApi: vi.fn(),
}))

vi.mock("../lib/idb", () => ({
  saveAttemptSnapshot: vi.fn().mockResolvedValue(undefined),
}))

const mockSave = vi.mocked(saveAttemptAnswersApi)
const mockSnapshot = vi.mocked(saveAttemptSnapshot)

const exam: CandidateExam = {
  id: "exam-1",
  title: "Mock exam",
  durationMinutes: 60,
  sections: [],
}

describe("useAutosave", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    mockSave.mockReset()
    mockSnapshot.mockClear()
    useExamSessionStore.getState().reset()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    useExamSessionStore.getState().reset()
  })

  it("debounce 2s rồi flush các câu dirty và đánh dấu synced", async () => {
    mockSave.mockResolvedValue({ savedCount: 1, serverRemainingSeconds: 120 })
    useExamSessionStore.getState().init("attempt-1", exam, 100)
    renderHook(() => useAutosave("attempt-1"))

    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "A")
    })

    expect(mockSave).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000)
    })

    expect(mockSave).toHaveBeenCalledTimes(1)
    expect(mockSave).toHaveBeenCalledWith("attempt-1", {
      answers: [{ questionId: "q1", value: "A" }],
    })

    const state = useExamSessionStore.getState()
    expect(state.answers.q1.dirty).toBe(false)
    expect(state.saveStatus).toBe("saved")
    expect(mockSnapshot).toHaveBeenCalled()
  })

  it("ghi snapshot IndexedDB ngay khi answers đổi (FIX-06)", () => {
    useExamSessionStore.getState().init("attempt-1", exam, 100)
    renderHook(() => useAutosave("attempt-1"))
    mockSnapshot.mockClear()

    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "A")
    })

    // No timers advanced — the snapshot must already be persisted.
    expect(mockSnapshot).toHaveBeenCalled()
  })

  it("ghi snapshot IndexedDB khi đánh dấu cờ (flagged) thay đổi", () => {
    useExamSessionStore.getState().init("attempt-1", exam, 100)
    renderHook(() => useAutosave("attempt-1"))
    mockSnapshot.mockClear()

    act(() => {
      useExamSessionStore.getState().toggleFlag("q1")
    })

    expect(mockSnapshot).toHaveBeenCalledTimes(1)
    expect(mockSnapshot).toHaveBeenCalledWith(
      "attempt-1",
      expect.objectContaining({
        flagged: { q1: true },
      })
    )
  })

  it("flush snapshot đang chờ 300ms khi unmount và bỏ qua nếu phase === finished", () => {
    useExamSessionStore.getState().init("attempt-1", exam, 100)
    const { unmount } = renderHook(() => useAutosave("attempt-1"))
    mockSnapshot.mockClear()

    // Nhịp 1: leading edge ghi ngay
    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "A")
    })
    expect(mockSnapshot).toHaveBeenCalledTimes(1)
    mockSnapshot.mockClear()

    // Nhịp 2 trong vòng 300ms: lên lịch trailing timeout
    act(() => {
      vi.advanceTimersByTime(50)
      useExamSessionStore.getState().setAnswer("q2", "B")
    })
    expect(mockSnapshot).not.toHaveBeenCalled()

    // Unmount trước khi hết 300ms → phải flush ngay lập tức
    unmount()
    expect(mockSnapshot).toHaveBeenCalledTimes(1)
    expect(mockSnapshot).toHaveBeenCalledWith(
      "attempt-1",
      expect.objectContaining({
        answers: expect.objectContaining({
          q2: expect.objectContaining({ value: "B" }),
        }),
      })
    )

    // Trường hợp phase === "finished" → không flush snapshot dư thừa khi unmount
    mockSnapshot.mockClear()
    useExamSessionStore.getState().init("attempt-2", exam, 100)
    const hook2 = renderHook(() => useAutosave("attempt-2"))
    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "X")
    })
    mockSnapshot.mockClear()
    act(() => {
      vi.advanceTimersByTime(50)
      useExamSessionStore.getState().setAnswer("q2", "Y")
      useExamSessionStore.getState().setPhase("finished")
    })
    hook2.unmount()
    expect(mockSnapshot).not.toHaveBeenCalled()
  })

  it("không ghi trailing snapshot 300ms sau khi phase chuyển sang finished dù chưa unmount (F1-04)", async () => {
    useExamSessionStore.getState().init("attempt-1", exam, 100)
    renderHook(() => useAutosave("attempt-1"))
    mockSnapshot.mockClear()

    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "alpha")
    })
    expect(mockSnapshot).toHaveBeenCalledTimes(1)

    act(() => {
      vi.advanceTimersByTime(50)
      useExamSessionStore.getState().toggleFlag("q1")
    })
    expect(mockSnapshot).toHaveBeenCalledTimes(1)

    act(() => {
      useExamSessionStore.getState().setPhase("finished")
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(400)
    })

    expect(mockSnapshot).toHaveBeenCalledTimes(1)
  })

  it("dọn dẹp retry timer khi unmount sau lỗi tạm thời", async () => {
    mockSave.mockRejectedValue(new ApiError(500, "INTERNAL_ERROR", "Lỗi server"))
    useExamSessionStore.getState().init("attempt-1", exam, 100)
    const { unmount } = renderHook(() => useAutosave("attempt-1"))

    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "A")
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000)
    })
    expect(mockSave).toHaveBeenCalledTimes(1)

    // Unmount trước khi retry backoff (2s) kích hoạt
    unmount()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000)
    })
    expect(mockSave).toHaveBeenCalledTimes(1)
  })

  it("dọn dẹp retry timer khi phase chuyển sang finished", async () => {
    mockSave.mockRejectedValue(new ApiError(500, "INTERNAL_ERROR", "Lỗi server"))
    useExamSessionStore.getState().init("attempt-1", exam, 100)
    renderHook(() => useAutosave("attempt-1"))

    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "A")
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000)
    })
    expect(mockSave).toHaveBeenCalledTimes(1)

    act(() => {
      useExamSessionStore.getState().setPhase("finished")
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000)
    })
    expect(mockSave).toHaveBeenCalledTimes(1)
  })

  it("không lên lịch retry song song khi có flushAgainRef đang chờ sau lỗi tạm thời", async () => {
    let rejectFirst!: (err: unknown) => void
    mockSave
      .mockImplementationOnce(
        () =>
          new Promise((_, rej) => {
            rejectFirst = rej
          })
      )
      .mockResolvedValue({ savedCount: 1, serverRemainingSeconds: 100 })

    useExamSessionStore.getState().init("attempt-1", exam, 100)
    const { result } = renderHook(() => useAutosave("attempt-1"))

    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "A")
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000)
    })
    expect(mockSave).toHaveBeenCalledTimes(1)

    // Gọi flush() trong lúc request đầu đang in-flight → đặt flushAgainRef = true
    await act(async () => {
      void result.current.flush()
    })

    // Request đầu lỗi tạm thời → finally chạy ngay lập tức 1 lần re-flush thành công
    await act(async () => {
      rejectFirst(new ApiError(500, "INTERNAL_ERROR", "Lỗi mạng"))
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(mockSave).toHaveBeenCalledTimes(2)

    // Không có retry timer dư thừa chạy sau đó
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000)
    })
    expect(mockSave).toHaveBeenCalledTimes(2)
  })

  it("gọi onFatal khi nhận EXAM_ALREADY_SUBMITTED (FIX-10)", async () => {
    const onFatal = vi.fn()
    mockSave.mockRejectedValue(new ApiError(400, "EXAM_ALREADY_SUBMITTED", "Đã nộp"))
    useExamSessionStore.getState().init("attempt-1", exam, 100)
    renderHook(() => useAutosave("attempt-1", { onFatal }))

    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "A")
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000)
    })

    expect(onFatal).toHaveBeenCalledTimes(1)
    expect(useExamSessionStore.getState().phase).toBe("submitting")
  })

  it("flush với keepalive khi pagehide (FIX-06)", async () => {
    mockSave.mockResolvedValue({ savedCount: 1, serverRemainingSeconds: 100 })
    useExamSessionStore.getState().init("attempt-1", exam, 100)
    renderHook(() => useAutosave("attempt-1"))

    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "A")
    })

    await act(async () => {
      window.dispatchEvent(new Event("pagehide"))
    })

    expect(mockSave).toHaveBeenCalledWith(
      "attempt-1",
      { answers: [{ questionId: "q1", value: "A" }] },
      { keepalive: true }
    )
  })

  it("429 → lùi 10s rồi thử lại", async () => {
    mockSave.mockRejectedValue(new ApiError(429, "TOO_MANY_REQUESTS", "Quá nhiều yêu cầu"))
    useExamSessionStore.getState().init("attempt-1", exam, 100)
    renderHook(() => useAutosave("attempt-1"))

    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "A")
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000)
    })
    expect(mockSave).toHaveBeenCalledTimes(1)

    // 9s sau vẫn chưa thử lại (chờ đủ 10s do 429).
    await act(async () => {
      await vi.advanceTimersByTimeAsync(9_000)
    })
    expect(mockSave).toHaveBeenCalledTimes(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })
    expect(mockSave).toHaveBeenCalledTimes(2)
    // Câu trả lời vẫn dirty vì lần lưu trước thất bại.
    expect(useExamSessionStore.getState().answers.q1.dirty).toBe(true)
  })

  it("EXAM_EXPIRED → dừng autosave và chuyển phase submitting", async () => {
    mockSave.mockRejectedValue(new ApiError(400, "EXAM_EXPIRED", "Bài thi đã hết giờ"))
    useExamSessionStore.getState().init("attempt-1", exam, 100)
    renderHook(() => useAutosave("attempt-1"))

    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "A")
    })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000)
    })
    expect(mockSave).toHaveBeenCalledTimes(1)
    expect(useExamSessionStore.getState().phase).toBe("submitting")

    // Không còn retry nào được lên lịch.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000)
    })
    expect(mockSave).toHaveBeenCalledTimes(1)
  })

  it("không gọi API khi không có attemptId", async () => {
    renderHook(() => useAutosave(null))
    act(() => {
      useExamSessionStore.getState().setAnswer("q1", "A")
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000)
    })
    expect(mockSave).not.toHaveBeenCalled()
  })
})
