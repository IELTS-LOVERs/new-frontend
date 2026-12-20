import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CourseVideoPlayer } from "./course-video-player"

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string
    children: React.ReactNode
    [key: string]: unknown
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

describe("CourseVideoPlayer", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("keeps iframe.src stable when initialWatchedSec updates after mount for the same lessonId + sourceUrl", () => {
    const onSaveProgress = vi.fn()
    const video = {
      provider: "youtube" as const,
      sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      videoId: "dQw4w9WgXcQ",
      durationSec: 600,
      completionThresholdPct: 80,
    }

    const { rerender } = render(
      <CourseVideoPlayer
        slug="ielts-foundation"
        lessonId="les-1"
        lessonTitle="Bài 1: Giới thiệu"
        video={video}
        initialWatchedSec={15}
        prevLessonId={null}
        nextLessonId="les-2"
        onSaveProgress={onSaveProgress}
      />
    )

    const iframe = screen.getByTitle("Bài 1: Giới thiệu") as HTMLIFrameElement
    const initialSrc = iframe.getAttribute("src")
    expect(initialSrc).toContain("start=15")

    // Simulate background 10s progress saves/refetches updating initialWatchedSec
    rerender(
      <CourseVideoPlayer
        slug="ielts-foundation"
        lessonId="les-1"
        lessonTitle="Bài 1: Giới thiệu"
        video={video}
        initialWatchedSec={25}
        prevLessonId={null}
        nextLessonId="les-2"
        onSaveProgress={onSaveProgress}
      />
    )

    expect(iframe.getAttribute("src")).toBe(initialSrc)

    rerender(
      <CourseVideoPlayer
        slug="ielts-foundation"
        lessonId="les-1"
        lessonTitle="Bài 1: Giới thiệu"
        video={video}
        initialWatchedSec={35}
        prevLessonId={null}
        nextLessonId="les-2"
        onSaveProgress={onSaveProgress}
      />
    )

    expect(iframe.getAttribute("src")).toBe(initialSrc)

    // Switching to another lesson DOES update embedSrc with the new lesson's initialWatchedSec
    rerender(
      <CourseVideoPlayer
        slug="ielts-foundation"
        lessonId="les-2"
        lessonTitle="Bài 2: Chiến lược"
        video={video}
        initialWatchedSec={45}
        prevLessonId="les-1"
        nextLessonId={null}
        onSaveProgress={onSaveProgress}
      />
    )

    const updatedIframe = screen.getByTitle("Bài 2: Chiến lược") as HTMLIFrameElement
    expect(updatedIframe.getAttribute("src")).toContain("start=45")
  })

  it("calls sendSubscribe and applyPlaybackRate inside iframe onLoad with strict embedOrigin", () => {
    const postMessageSpy = vi.fn()
    render(
      <CourseVideoPlayer
        slug="ielts-foundation"
        lessonId="les-1"
        lessonTitle="Bài 1: YouTube Subscribe"
        video={{
          provider: "youtube",
          sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          videoId: "dQw4w9WgXcQ",
          durationSec: 600,
          completionThresholdPct: 80,
        }}
        initialWatchedSec={0}
        prevLessonId={null}
        nextLessonId={null}
        onSaveProgress={vi.fn()}
      />
    )

    const iframe = screen.getByTitle("Bài 1: YouTube Subscribe") as HTMLIFrameElement
    Object.defineProperty(iframe, "contentWindow", {
      value: { postMessage: postMessageSpy },
      configurable: true,
    })

    fireEvent.load(iframe)

    expect(postMessageSpy).toHaveBeenCalledWith(
      JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
      "https://www.youtube-nocookie.com"
    )
    expect(postMessageSpy).toHaveBeenCalledWith(
      JSON.stringify({ event: "command", func: "setPlaybackRate", args: [1] }),
      "https://www.youtube-nocookie.com"
    )
  })

  it("only renders fallback external link when video.sourceUrl has http: or https: protocol", () => {
    const { rerender } = render(
      <CourseVideoPlayer
        slug="ielts-foundation"
        lessonId="les-1"
        lessonTitle="Bài học không hợp lệ"
        video={{
          provider: "youtube",
          sourceUrl: "javascript:alert(1)",
          videoId: "bad",
          durationSec: null,
          completionThresholdPct: 80,
        }}
        initialWatchedSec={0}
        prevLessonId={null}
        nextLessonId={null}
        onSaveProgress={vi.fn()}
      />
    )

    expect(
      screen.queryByRole("link", { name: /Mở video bài giảng/i })
    ).not.toBeInTheDocument()

    rerender(
      <CourseVideoPlayer
        slug="ielts-foundation"
        lessonId="les-1"
        lessonTitle="Bài học link ngoài"
        video={{
          provider: "youtube",
          sourceUrl: "https://cdn.example.com/lecture.mp4",
          videoId: "ext",
          durationSec: null,
          completionThresholdPct: 80,
        }}
        initialWatchedSec={0}
        prevLessonId={null}
        nextLessonId={null}
        onSaveProgress={vi.fn()}
      />
    )

    const link = screen.getByRole("link", { name: /Mở video bài giảng/i })
    expect(link).toHaveAttribute("href", "https://cdn.example.com/lecture.mp4")
  })
})
