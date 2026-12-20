import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import type { BuilderExam } from "@/lib/api/types"
import { updateExamLessonApi } from "@/lib/api/exams"
import { LessonContentPanel } from "./lesson-content-panel"

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}))

vi.mock("@/lib/api/exams", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/exams")>()
  return {
    ...actual,
    updateExamLessonApi: vi.fn(),
  }
})

vi.mock("@/features/rich-text/lazy-editor", () => ({
  RichTextEditor: ({
    legacyText,
    ariaLabel,
    onChange,
  }: {
    legacyText?: string
    ariaLabel?: string
    onChange: (doc: { type: string; content: unknown[] }, plain: string) => void
  }) => (
    <textarea
      aria-label={ariaLabel ?? "Rich editor"}
      value={legacyText ?? ""}
      onChange={(e) =>
        onChange(
          {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: e.target.value ? [{ type: "text", text: e.target.value }] : [],
              },
            ],
          },
          e.target.value
        )
      }
    />
  ),
}))

vi.mock("@/features/exam-engine/hooks/use-audio-player", () => ({
  PRACTICE_PLAYBACK_RATES: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
  PLAYBACK_RATES: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
  useExamAudioPlayer: () => ({
    position: 16.4,
    duration: 180,
    volume: 0.8,
    isMuted: false,
    isPlaying: false,
    volumeControlSupported: true,
    rate: 1,
    supportedRates: [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
    unsupportedRates: [],
    error: null,
    ended: false,
    started: false,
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
  }),
}))

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

function makeListeningPracticeExam(): BuilderExam {
  return {
    id: "507f1f77bcf86cd799439011",
    title: "Listening Practice 1",
    durationMinutes: 30,
    status: "published",
    kind: "practice",
    listeningAudioMediaId: "507f1f77bcf86cd799439020",
    listeningAudio: {
      id: "507f1f77bcf86cd799439020",
      type: "audio",
      url: "https://cdn.example.com/shared.mp3",
      originalName: "shared.mp3",
    },
    postSubmissionResources: {
      vocabularyItems: [
        {
          _id: "507f1f77bcf86cd799439031",
          word: "sustainable",
          phonetic: "/səˈsteɪnəbl/",
          meaning: "bền vững",
        },
      ],
    },
    sections: [
      {
        id: "507f1f77bcf86cd799439012",
        skill: "listening",
        part: 1,
        title: "Listening Part 1",
        transcript: "Receptionist: Good morning, how can I help?\nStudent: I want to join the gym.",
        mediaIds: [],
        media: [],
        questionGroups: [],
      },
    ],
  }
}

describe("LessonContentPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(updateExamLessonApi).mockResolvedValue({
      lessonContent: null,
      practiceFlow: { swapStep3And4: true, listeningIntroEndSeconds: 16.4 },
      audioIntroBySection: [],
      steps: ["pre_vocabulary", "attempt", "resources", "dictation"],
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("không hiển thị khi exam.kind === 'mock'", () => {
    const mockExam: BuilderExam = {
      ...makeListeningPracticeExam(),
      kind: "mock",
    }
    const { container } = renderWithQuery(
      <LessonContentPanel exam={mockExam} onLessonSynced={vi.fn()} />
    )
    expect(container.firstChild).toBeNull()
  })

  it("nhập nhanh từ bảng từ vựng sau nộp, đặt mốc Intro, tách transcript thành đoạn dictation và lưu qua updateExamLessonApi", async () => {
    const onLessonSynced = vi.fn()
    renderWithQuery(
      <LessonContentPanel
        exam={makeListeningPracticeExam()}
        resources={{
          vocabularyItems: [
            {
              _id: "507f1f77bcf86cd799439031",
              word: "sustainable",
              phonetic: "/səˈsteɪnəbl/",
              meaning: "bền vững",
            },
          ],
        }}
        onLessonSynced={onLessonSynced}
      />
    )

    // 1. Nhập nhanh từ bảng từ vựng sau nộp
    fireEvent.click(
      screen.getByRole("button", { name: /Nhập nhanh từ bảng từ vựng sau nộp/i })
    )
    expect(screen.getByText("sustainable")).toBeTruthy()
    expect(screen.getByText("bền vững")).toBeTruthy()

    // 2. Đặt mốc kết thúc Intro = vị trí hiện tại (16.4s từ mock player)
    fireEvent.click(
      screen.getByRole("button", { name: /Đặt mốc kết thúc Intro = vị trí hiện tại/i })
    )

    // 3. Bật switch đảo bước 3 <-> 4
    fireEvent.click(
      screen.getByRole("switch", { name: /Cho học viên xem học liệu/i })
    )

    // 4. Tạo đoạn từ Transcript và tạo chỗ trống từ bôi đen text
    fireEvent.click(screen.getByRole("button", { name: /Tạo đoạn từ Transcript/i }))
    expect(screen.getByDisplayValue("Receptionist")).toBeTruthy()
    const clozeInput = screen.getByDisplayValue("Good morning, how can I help?") as HTMLTextAreaElement
    clozeInput.setSelectionRange(5, 12) // "morning"
    fireEvent.click(screen.getAllByRole("button", { name: /Tạo chỗ trống/i })[0])
    expect((screen.getByDisplayValue("Good {{b1}}, how can I help?") as HTMLTextAreaElement).value).toBe(
      "Good {{b1}}, how can I help?"
    )

    // 5. Lưu học liệu luyện tập
    fireEvent.click(screen.getByRole("button", { name: /Lưu học liệu luyện tập/i }))

    await waitFor(() => {
      expect(updateExamLessonApi).toHaveBeenCalledTimes(1)
    })

    const [examIdArg, payloadArg] = vi.mocked(updateExamLessonApi).mock.calls[0]
    expect(examIdArg).toBe("507f1f77bcf86cd799439011")
    expect(payloadArg.practiceFlow).toEqual({
      swapStep3And4: true,
      listeningIntroEndSeconds: 16.4,
    })
    expect(payloadArg.lessonContent?.preVocabulary?.cards).toHaveLength(1)
    expect(payloadArg.lessonContent?.dictation?.segments).toHaveLength(2)
    expect(payloadArg.lessonContent?.dictation?.segments[0].blanks).toEqual([
      { key: "b1", acceptedAnswers: ["morning"] },
    ])
    await waitFor(() => expect(onLessonSynced).toHaveBeenCalledTimes(1))
  }, 15_000)

  it("đồng bộ _id do server cấp sau khi lưu để thẻ mới hiện ngay trong targetCardIds/imageMatching và giữ nguyên _id ở lần lưu kế tiếp", async () => {
    const readingExam: BuilderExam = {
      id: "507f1f77bcf86cd799439099",
      title: "Reading Practice 1",
      durationMinutes: 20,
      status: "draft",
      kind: "practice",
      sections: [
        {
          id: "507f1f77bcf86cd799439088",
          skill: "reading",
          part: 1,
          title: "Reading Passage 1",
          passageText: "Sample passage.",
          mediaIds: [],
          media: [],
          questionGroups: [],
        },
      ],
    }

    const assignedCardId = "507f1f77bcf86cd799439077"
    vi.mocked(updateExamLessonApi)
      .mockResolvedValueOnce({
        lessonContent: {
          preVocabulary: {
            cards: [
              {
                _id: assignedCardId,
                word: "resilient",
                meaning: "kiên cường",
              },
            ],
          },
          postVocabulary: {
            summaryWriting: {
              promptText: "Summarize the passage.",
              minWords: 100,
              maxWords: 120,
              outlineHints: [],
              targetCardIds: [],
            },
          },
        },
        practiceFlow: { swapStep3And4: false },
        audioIntroBySection: [],
        steps: ["pre_vocabulary", "attempt", "post_vocabulary"],
      })
      .mockResolvedValueOnce({
        lessonContent: {
          preVocabulary: {
            cards: [
              {
                _id: assignedCardId,
                word: "resilient",
                meaning: "kiên cường",
              },
            ],
          },
          postVocabulary: {
            summaryWriting: {
              promptText: "Summarize the passage.",
              minWords: 100,
              maxWords: 120,
              outlineHints: [],
              targetCardIds: [assignedCardId],
            },
          },
        },
        practiceFlow: { swapStep3And4: false },
        audioIntroBySection: [],
        steps: ["pre_vocabulary", "attempt", "post_vocabulary"],
      })

    renderWithQuery(
      <LessonContentPanel exam={readingExam} onLessonSynced={vi.fn()} />
    )

    // Thêm thẻ từ mới (chưa có _id)
    fireEvent.click(screen.getByRole("button", { name: /Thêm thẻ từ/i }))
    fireEvent.change(screen.getByLabelText(/Từ vựng/i), {
      target: { value: "resilient" },
    })
    fireEvent.change(screen.getByLabelText(/Nghĩa tiếng Việt/i), {
      target: { value: "kiên cường" },
    })
    fireEvent.click(screen.getByRole("button", { name: /Lưu thẻ từ vựng/i }))

    // Bật bài viết tóm tắt — trước khi lưu, thẻ mới chưa có _id nên chưa hiện trong checklist targetCardIds
    fireEvent.click(screen.getByRole("button", { name: /Thêm bài viết tóm tắt/i }))
    expect(screen.queryByRole("checkbox")).toBeNull()

    // Lưu lần 1: gửi card chưa có _id
    fireEvent.click(screen.getByRole("button", { name: /Lưu học liệu luyện tập/i }))
    await waitFor(() => {
      expect(updateExamLessonApi).toHaveBeenCalledTimes(1)
    })
    expect(
      vi.mocked(updateExamLessonApi).mock.calls[0][1].lessonContent?.preVocabulary?.cards[0]._id
    ).toBeUndefined()

    // Ngay sau khi lưu (không unmount), thẻ mới hiện trong targetCardIds checklist với _id server cấp
    const targetCheckbox = await screen.findByRole("checkbox")
    fireEvent.click(targetCheckbox)

    // Lưu lần 2: card gửi lên phải giữ nguyên _id đã cấp và targetCardIds chứa assignedCardId
    fireEvent.click(screen.getByRole("button", { name: /Lưu học liệu luyện tập/i }))
    await waitFor(() => {
      expect(updateExamLessonApi).toHaveBeenCalledTimes(2)
    })
    await act(async () => {
      await Promise.resolve()
    })

    const secondPayload = vi.mocked(updateExamLessonApi).mock.calls[1][1]
    expect(secondPayload.lessonContent?.preVocabulary?.cards[0]._id).toBe(assignedCardId)
    expect(secondPayload.lessonContent?.postVocabulary?.summaryWriting?.targetCardIds).toEqual([
      assignedCardId,
    ])
  }, 15_000)
})
