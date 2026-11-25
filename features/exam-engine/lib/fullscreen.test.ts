import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { exitFullscreenSafe, requestFullscreenSafe } from "./fullscreen"

describe("fullscreen helpers", () => {
  const originalRequestFullscreen = document.documentElement.requestFullscreen
  const originalExitFullscreen = document.exitFullscreen

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      writable: true,
      value: originalRequestFullscreen,
    })
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      writable: true,
      value: originalExitFullscreen,
    })
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      writable: true,
      value: null,
    })
  })

  it("requestFullscreenSafe resolves true when requestFullscreen succeeds", async () => {
    const req = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      writable: true,
      value: req,
    })

    const ok = await requestFullscreenSafe("exam-start")
    expect(ok).toBe(true)
    expect(req).toHaveBeenCalledTimes(1)
  })

  it("requestFullscreenSafe resolves false and logs console.warn when requestFullscreen rejects", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
    const err = new Error("user gesture required")
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      writable: true,
      value: vi.fn().mockRejectedValue(err),
    })

    const ok = await requestFullscreenSafe("exam-resume")
    expect(ok).toBe(false)
    expect(warnSpy).toHaveBeenCalledWith(
      "[exam-resume] requestFullscreen failed:",
      err
    )
  })

  it("exitFullscreenSafe returns false without calling exitFullscreen when not fullscreen", async () => {
    const exit = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      writable: true,
      value: null,
    })
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      writable: true,
      value: exit,
    })

    const ok = await exitFullscreenSafe("exam-submit")
    expect(ok).toBe(false)
    expect(exit).not.toHaveBeenCalled()
  })

  it("exitFullscreenSafe resolves false and logs console.warn when exitFullscreen rejects", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
    const err = new Error("document not active")
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      writable: true,
      value: document.documentElement,
    })
    Object.defineProperty(document, "exitFullscreen", {
      configurable: true,
      writable: true,
      value: vi.fn().mockRejectedValue(err),
    })

    const ok = await exitFullscreenSafe("exam-terminal")
    expect(ok).toBe(false)
    expect(warnSpy).toHaveBeenCalledWith(
      "[exam-terminal] exitFullscreen failed:",
      err
    )
  })
})
