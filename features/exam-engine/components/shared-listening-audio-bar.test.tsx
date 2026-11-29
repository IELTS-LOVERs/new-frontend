import * as React from "react"
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { SharedListeningAudioBar } from "./shared-listening-audio-bar"
import {
  PLAYBACK_RATES,
  useExamAudioPlayer,
} from "@/features/exam-engine/hooks/use-audio-player"
import type { MediaItem } from "@/lib/api/types"

vi.mock("@/features/exam-engine/hooks/use-audio-player", () => ({
  PLAYBACK_RATES: [0.8, 0.9, 1, 1.1, 1.2, 1.4] as const,
  useExamAudioPlayer: vi.fn(),
}))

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
    isPractice: true,
    play: vi.fn(),
    togglePlay: vi.fn(),
    seek: vi.fn(),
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

  it("chế độ practice: hiển thị nút Play/Pause, select tốc độ, thanh tua và scopeSuffix mặc định", () => {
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

    fireEvent.click(screen.getByRole("button", { name: "Tua lùi 5 giây" }))
    expect(stub.seek).toHaveBeenCalledWith(7)

    fireEvent.click(screen.getByRole("button", { name: "Tua tới 5 giây" }))
    expect(stub.seek).toHaveBeenCalledWith(17)

    fireEvent.click(screen.getByRole("button", { name: "Skip Intro" }))
    expect(stub.seek).toHaveBeenCalledWith(22)

    const rateSelect = screen.getByRole("combobox", { name: "Tốc độ phát" })
    fireEvent.keyDown(rateSelect, { key: "ArrowDown" })
    expect(screen.getAllByRole("option")).toHaveLength(PLAYBACK_RATES.length)
    fireEvent.click(screen.getByRole("option", { name: "1.4×" }))
    expect(stub.setRate).toHaveBeenCalledWith(1.4)

    const seekInput = screen.getByRole("slider", { name: "Tua audio" })
    fireEvent.change(seekInput, { target: { value: "45" } })
    expect(stub.seek).toHaveBeenCalledWith(45)
  })

  it("chế độ practice: Skip Intro nhảy thẳng tới 10s khi position < 10", () => {
    const stub = createPlayerStub({ position: 3 })
    vi.mocked(useExamAudioPlayer).mockReturnValue(stub)

    render(
      <SharedListeningAudioBar
        audioMedia={audioMedia}
        audioMode="practice"
        audioScope="attempt-1"
      />
    )

    fireEvent.click(screen.getByRole("button", { name: "Skip Intro" }))
    expect(stub.seek).toHaveBeenCalledWith(10)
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
