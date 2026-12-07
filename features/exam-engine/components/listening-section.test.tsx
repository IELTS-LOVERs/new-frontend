import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { ListeningSection } from "./listening-section"
import { SharedListeningAudioBar } from "./shared-listening-audio-bar"
import type { CandidateSection } from "@/lib/api/types"

vi.mock("@/features/exam-engine/components/shared-listening-audio-bar", () => ({
  SharedListeningAudioBar: vi.fn(() => (
    <div data-testid="shared-listening-audio-bar" />
  )),
}))

vi.mock("@/features/exam-engine/components/group-renderer", () => ({
  GroupRenderer: () => <div data-testid="group-renderer" />,
}))

vi.mock("@/features/exam-engine/components/exam-media", () => ({
  MediaImages: () => null,
}))

vi.mock("@/features/rich-text/render", () => ({
  RichDocView: () => null,
}))

vi.mock("@/features/exam-engine/components/rich-text", () => ({
  RichText: ({ text }: { text: string }) => <span>{text}</span>,
}))

const sectionWithAudio: CandidateSection = {
  id: "sec-1",
  skill: "listening",
  part: 1,
  title: "Part 1",
  instructions: "Listen carefully.",
  audioIntroEndSeconds: 18,
  media: [
    {
      id: "audio-1",
      type: "audio",
      url: "https://cdn.example.com/part1.mp3",
      originalName: "",
    },
  ],
  questionGroups: [],
}

describe("ListeningSection", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it("không render SharedListeningAudioBar khi hasSharedAudio=true", () => {
    render(
      <ListeningSection
        section={sectionWithAudio}
        answers={{}}
        flagged={{}}
        onAnswer={vi.fn()}
        onToggleFlag={vi.fn()}
        hasSharedAudio
        audioMode="exam"
        audioScope="attempt-1"
      />
    )

    expect(screen.queryByTestId("shared-listening-audio-bar")).toBeNull()
    expect(SharedListeningAudioBar).not.toHaveBeenCalled()
  })

  it("render SharedListeningAudioBar sticky top-0 với scopeSuffix='' và fallbackTitle theo tên section khi hasSharedAudio=false", () => {
    render(
      <ListeningSection
        section={sectionWithAudio}
        answers={{}}
        flagged={{}}
        onAnswer={vi.fn()}
        onToggleFlag={vi.fn()}
        hasSharedAudio={false}
        audioMode="practice"
        audioScope="attempt-1"
      />
    )

    expect(screen.getByTestId("shared-listening-audio-bar")).toBeTruthy()
    expect(SharedListeningAudioBar).toHaveBeenCalledWith(
      expect.objectContaining({
        audioMedia: sectionWithAudio.media?.[0],
        audioMode: "practice",
        audioScope: "attempt-1",
        scopeSuffix: "",
        fallbackTitle: "Part 1 audio",
        introEndSeconds: 18,
        className: "sticky top-0",
      }),
      undefined
    )
  })
})
