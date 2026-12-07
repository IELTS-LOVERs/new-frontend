import * as React from "react"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { SharedListeningAudioBar } from "./shared-listening-audio-bar"
import {
  PRACTICE_PLAYBACK_RATES,
  useExamAudioPlayer,
} from "@/features/exam-engine/hooks/use-audio-player"
import type { MediaItem } from "@/lib/api/types"

vi.mock("@/features/exam-engine/hooks/use-audio-player", () => {
  const rates = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const
  return {
    PLAYBACK_RATES: rates,
    PRACTICE_PLAYBACK_RATES: rates,
    useExamAudioPlayer: vi.fn(),
  }
})

function createPlayerStub(
  overrides: Partial<ReturnType<typeof useExamAudioPlayer>> = {}
): ReturnType<typeof useExamAudioPlayer> {
  return {
    position: 12,
    duration: 120,
    volume: 0.8,
    isMuted: false,
    isPlaying: false,
    error: null,
    ended: false,
    started: false,
    volumeControlSupported: true,
    rate: 1,
    supportedRates: [...PRACTICE_PLAYBACK_RATES],
    unsupportedRates: [],
    isPractice: true,
    play: vi.fn(),
    togglePlay: vi.fn(),
    seek: vi.fn(),
    playRange: vi.fn(),
    stopRange: vi.fn(),
    setVolume: vi.fn(),
    toggleMute: vi.fn(),
    setRate: vi.fn(),
    retry: vi.fn(),
    ...overrides,
  }
}

const audioMedia: MediaItem = {
  id: "media-1",
  type: "audio",
  url: "https://cdn.example.com/audio.mp3",
  originalName: "",
}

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

describe("SharedListeningAudioBar", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it("chế độ practice: hiển thị nút -5s/+5s trên mobile (không ẩn), Play/Pause, select tốc độ 0.5–2.0× và thanh tua", () => {
    const stub = createPlayerStub()
    vi.mocked(useExamAudioPlayer).mockReturnValue(stub)

    render(
      <SharedListeningAudioBar
        audioMedia={audioMedia}
        audioMode="practice"
        audioScope="attempt-1"
      />
    )

    expect(useExamAudioPlayer).toHaveBeenCalledWith(audioMedia.url, {
      mode: "practice",
      autoplay: false,
      scope: "attempt-1:shared-listening",
      mediaId: "media-1",
    })

    expect(screen.getByText("Audio chung toàn bài Listening")).toBeTruthy()
    expect(screen.getByText("00:12 / 02:00")).toBeTruthy()

    const playBtn = screen.getByRole("button", { name: "Phát" })
    fireEvent.click(playBtn)
    expect(stub.togglePlay).toHaveBeenCalledTimes(1)

    const backBtn = screen.getByRole("button", { name: "Tua lùi 5 giây" })
    const fwdBtn = screen.getByRole("button", { name: "Tua tới 5 giây" })
    expect(backBtn.className).not.toContain("hidden")
    expect(fwdBtn.className).not.toContain("hidden")

    fireEvent.click(backBtn)
    expect(stub.seek).toHaveBeenCalledWith(7)

    fireEvent.click(fwdBtn)
    expect(stub.seek).toHaveBeenCalledWith(17)

    // Không cấu hình introEndSeconds => ẩn Skip Intro
    expect(screen.queryByRole("button", { name: "Skip Intro" })).toBeNull()

    const rateSelect = screen.getByRole("combobox", { name: "Tốc độ phát" })
    fireEvent.keyDown(rateSelect, { key: "ArrowDown" })
    expect(screen.getAllByRole("option")).toHaveLength(PRACTICE_PLAYBACK_RATES.length)
    fireEvent.click(screen.getByRole("option", { name: "2×" }))
    expect(stub.setRate).toHaveBeenCalledWith(2)

    const seekInput = screen.getByRole("slider", { name: "Tua audio" })
    fireEvent.change(seekInput, { target: { value: "45" } })
    expect(stub.seek).toHaveBeenCalledWith(45)
  })

  it("chế độ practice: Skip Intro chỉ hiện khi introEndSeconds > 0 và position < introEndSeconds, bấm vào nhảy tới introEndSeconds", () => {
    const stub = createPlayerStub({ position: 5 })
    vi.mocked(useExamAudioPlayer).mockReturnValue(stub)

    const { rerender } = render(
      <SharedListeningAudioBar
        audioMedia={audioMedia}
        audioMode="practice"
        audioScope="attempt-1"
        introEndSeconds={24}
      />
    )

    const skipBtn = screen.getByRole("button", { name: "Skip Intro" })
    fireEvent.click(skipBtn)
    expect(stub.seek).toHaveBeenCalledWith(24)

    // Khi position >= introEndSeconds thì ẩn nút Skip Intro
    vi.mocked(useExamAudioPlayer).mockReturnValue(createPlayerStub({ position: 24 }))
    rerender(
      <SharedListeningAudioBar
        audioMedia={audioMedia}
        audioMode="practice"
        audioScope="attempt-1"
        introEndSeconds={24}
      />
    )
    expect(screen.queryByRole("button", { name: "Skip Intro" })).toBeNull()

    // Khi introEndSeconds = 0 hoặc null thì ẩn nút Skip Intro
    vi.mocked(useExamAudioPlayer).mockReturnValue(createPlayerStub({ position: 0 }))
    rerender(
      <SharedListeningAudioBar
        audioMedia={audioMedia}
        audioMode="practice"
        audioScope="attempt-1"
        introEndSeconds={0}
      />
    )
    expect(screen.queryByRole("button", { name: "Skip Intro" })).toBeNull()
  })

  it("chế độ practice: ẩn các mức tốc độ không được trình duyệt hỗ trợ (ví dụ Safari iOS 2×)", () => {
    const stub = createPlayerStub({
      supportedRates: [0.5, 0.75, 1, 1.25, 1.5, 1.75],
      unsupportedRates: [2],
    })
    vi.mocked(useExamAudioPlayer).mockReturnValue(stub)

    render(
      <SharedListeningAudioBar
        audioMedia={audioMedia}
        audioMode="practice"
        audioScope="attempt-1"
      />
    )

    const rateSelect = screen.getByRole("combobox", { name: "Tốc độ phát" })
    fireEvent.keyDown(rateSelect, { key: "ArrowDown" })
    expect(screen.queryByRole("option", { name: "2×" })).toBeNull()
    expect(screen.getAllByRole("option")).toHaveLength(6)
  })

  it("chế độ exam: ẩn nút điều khiển practice, dùng autoplay, tôn trọng scopeSuffix='' và fallbackTitle tùy chỉnh", () => {
    const stub = createPlayerStub({ isPlaying: true, position: 60, duration: 120 })
    vi.mocked(useExamAudioPlayer).mockReturnValue(stub)

    const { container } = render(
      <SharedListeningAudioBar
        audioMedia={audioMedia}
        audioMode="exam"
        audioScope="attempt-2"
        scopeSuffix=""
        fallbackTitle="Part 1 audio"
        introEndSeconds={20}
      />
    )

    expect(useExamAudioPlayer).toHaveBeenCalledWith(audioMedia.url, {
      mode: "exam",
      autoplay: true,
      scope: "attempt-2",
      mediaId: "media-1",
    })

    expect(screen.getByText("Part 1 audio")).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Phát" })).toBeNull()
    expect(screen.queryByRole("button", { name: "Tua lùi 5 giây" })).toBeNull()
    expect(screen.queryByRole("button", { name: "Tua tới 5 giây" })).toBeNull()
    expect(screen.queryByRole("button", { name: "Skip Intro" })).toBeNull()
    expect(screen.queryByRole("combobox", { name: "Tốc độ phát" })).toBeNull()
    expect(screen.queryByRole("slider", { name: "Tua audio" })).toBeNull()
    expect(container.querySelector(".bg-\\[var\\(--success\\)\\]")).toBeTruthy()
    expect(container.querySelector(".animate-pulse")).toBeNull()
    expect(container.querySelector(".bg-emerald-500")).toBeNull()
  })

  it("hiển thị nút 'Thử lại' khi có lỗi phát audio và gọi retry khi bấm", () => {
    const stub = createPlayerStub({ error: "Không tải được audio" })
    vi.mocked(useExamAudioPlayer).mockReturnValue(stub)

    render(
      <SharedListeningAudioBar
        audioMedia={{ ...audioMedia, originalName: "track.mp3" }}
        audioMode="exam"
      />
    )

    expect(screen.getByText("track.mp3")).toBeTruthy()
    const retryBtn = screen.getByRole("button", { name: "Thử lại" })
    fireEvent.click(retryBtn)
    expect(stub.retry).toHaveBeenCalledTimes(1)
  })

  it("trả về null khi audioMedia thiếu url", () => {
    vi.mocked(useExamAudioPlayer).mockReturnValue(createPlayerStub())

    const { container } = render(<SharedListeningAudioBar audioMedia={null} />)
    expect(container.firstChild).toBeNull()
  })
})
