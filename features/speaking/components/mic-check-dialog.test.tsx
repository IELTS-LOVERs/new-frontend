import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MicCheckDialog } from "./mic-check-dialog"
import type { UseMicCheckReturn } from "../hooks/use-mic-check"

function makeMicState(overrides: Partial<UseMicCheckReturn> = {}): UseMicCheckReturn {
  return {
    status: "idle",
    errorType: null,
    errorMessage: null,
    devices: [{ deviceId: "mic-1", label: "Built-in Mic", kind: "audioinput", groupId: "g1" } as MediaDeviceInfo],
    selectedDeviceId: "mic-1",
    setSelectedDeviceId: vi.fn(),
    analyser: null,
    peakDbFS: -60,
    currentDbFS: -60,
    passed: false,
    isTesting5s: false,
    testSecondsLeft: 0,
    testAudioUrl: null,
    requestMic: vi.fn().mockResolvedValue(true),
    start5sTest: vi.fn().mockResolvedValue(undefined),
    stopStream: vi.fn(),
    ...overrides,
  }
}

describe("MicCheckDialog", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders Vietnamese browser permission guide on NotAllowedError and blocks mock entry", () => {
    const onContinue = vi.fn()
    render(
      <MicCheckDialog
        open
        mode="mock"
        micState={makeMicState({
          status: "error",
          errorType: "NotAllowedError",
          errorMessage: "Trình duyệt đang chặn quyền truy cập micro.",
        })}
        onContinue={onContinue}
      />
    )

    expect(screen.getByText(/Trình duyệt đang chặn quyền truy cập micro/i)).toBeTruthy()
    expect(screen.getByText(/Chrome \/ Edge/i)).toBeTruthy()
    expect(screen.getByText(/Safari iOS/i)).toBeTruthy()
    expect(screen.queryByRole("button", { name: /Vẫn tiếp tục/i })).toBeNull()
    const enterBtn = screen.getByRole("button", { name: /Micro hoạt động tốt, vào bài/i })
    expect((enterBtn as HTMLButtonElement).disabled).toBe(true)
  })

  it("renders NotFoundError message and allows practice 'Vẫn tiếp tục' bypass with warning", () => {
    const onBypassPractice = vi.fn()
    render(
      <MicCheckDialog
        open
        mode="practice"
        micState={makeMicState({
          status: "error",
          errorType: "NotFoundError",
          errorMessage: "Không tìm thấy micro trên thiết bị.",
        })}
        onContinue={vi.fn()}
        onBypassPractice={onBypassPractice}
      />
    )

    expect(screen.getByText(/Không tìm thấy micro trên thiết bị/i)).toBeTruthy()
    const bypassBtn = screen.getByRole("button", { name: /Vẫn tiếp tục/i })
    fireEvent.click(bypassBtn)
    expect(onBypassPractice).toHaveBeenCalledTimes(1)
  })

  it("enables enter button once mic check passes", () => {
    const onContinue = vi.fn()
    render(
      <MicCheckDialog
        open
        mode="mock"
        micState={makeMicState({
          status: "ready",
          passed: true,
          peakDbFS: -18,
        })}
        onContinue={onContinue}
      />
    )

    const enterBtn = screen.getByRole("button", { name: /Micro hoạt động tốt, vào bài/i })
    expect((enterBtn as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(enterBtn)
    expect(onContinue).toHaveBeenCalledTimes(1)
  })
})
