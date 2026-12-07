import * as React from "react"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { IExamPostSubmissionResources, RichDoc } from "@/lib/api/types"
import { PostSubmissionResources } from "./post-submission-resources"

vi.mock("@/features/exam-engine/components/exam-media", () => ({
  ExamImage: ({
    src,
    alt,
    className,
  }: {
    src: string
    alt: string
    className?: string
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} />
  ),
}))

const mockSpeechSpeak = vi.fn()
const mockSpeechCancel = vi.fn()
const mockAudioPlay = vi.fn().mockResolvedValue(undefined)
const mockAudioPause = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  Object.defineProperty(window, "speechSynthesis", {
    writable: true,
    configurable: true,
    value: {
      speak: mockSpeechSpeak,
      cancel: mockSpeechCancel,
    },
  })
  globalThis.SpeechSynthesisUtterance = class MockUtterance {
    text: string
    lang = "en-US"
    constructor(text: string) {
      this.text = text
    }
  } as unknown as typeof SpeechSynthesisUtterance

  globalThis.Audio = vi.fn().mockImplementation(() => ({
    play: mockAudioPlay,
    pause: mockAudioPause,
    currentTime: 0,
    onended: null,
    onerror: null,
  })) as unknown as typeof Audio
})

afterEach(() => {
  cleanup()
})

describe("PostSubmissionResources", () => {
  it("renders solutionNotesDoc via RichDocView with richMedia and without dangerouslySetInnerHTML", () => {
    const solutionNotesDoc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 3 },
          content: [{ type: "text", text: "Chiến lược đọc hiểu" }],
        },
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "Chú ý từ khóa paraphrase.",
              marks: [{ type: "bold" }],
            },
          ],
        },
        {
          type: "image",
          attrs: {
            mediaId: "507f1f77bcf86cd799439011",
            alt: "Sơ đồ tư duy bài đọc",
          },
        },
      ],
    }

    const resources: IExamPostSubmissionResources = {
      solutionNotes: "Fallback text should not appear when solutionNotesDoc exists",
      solutionNotesDoc,
    }

    const { container } = render(
      <PostSubmissionResources
        resources={resources}
        richMedia={{
          "507f1f77bcf86cd799439011": "https://cdn.example.com/mindmap.png",
        }}
      />
    )

    expect(screen.getByText("Chiến lược đọc hiểu")).toBeTruthy()
    expect(screen.getByText("Chú ý từ khóa paraphrase.").tagName).toBe("STRONG")
    const img = screen.getByAltText("Sơ đồ tư duy bài đọc") as HTMLImageElement
    expect(img.getAttribute("src")).toBe("https://cdn.example.com/mindmap.png")
    expect(
      screen.queryByText("Fallback text should not appear when solutionNotesDoc exists")
    ).toBeNull()
    expect(container.querySelector("[dangerouslySetInnerHTML]")).toBeNull()
  })

  it("falls back to solutionNotes with whitespace-pre-line when solutionNotesDoc is absent", () => {
    const resources: IExamPostSubmissionResources = {
      solutionNotes: "Dòng 1: Đọc tiêu đề.\nDòng 2: Gạch chân từ khóa.",
    }

    render(<PostSubmissionResources resources={resources} />)

    const noteEl = screen.getByText(/Dòng 1: Đọc tiêu đề\./)
    expect(noteEl.className).toContain("whitespace-pre-line")
  })

  it("displays uploaded solutionDocumentMeta filename and size alongside solutionDocumentUrl", () => {
    const resources: IExamPostSubmissionResources = {
      solutionDocumentUrl: "https://cdn.example.com/giai-chi-tiet.pdf",
      solutionDocumentMeta: {
        id: "doc-1",
        url: "https://cdn.example.com/giai-chi-tiet.pdf",
        type: "document",
        originalName: "Cambridge-19-Test-1-Giai-chi-tiet.pdf",
        mimeType: "application/pdf",
        size: 1572864,
      },
    }

    render(<PostSubmissionResources resources={resources} />)

    expect(screen.getByText("Cambridge-19-Test-1-Giai-chi-tiet.pdf")).toBeTruthy()
    expect(screen.getByText(/1\.5\s*MB/i)).toBeTruthy()
    const link = screen.getByRole("link", { name: /Xem tài liệu/i })
    expect(link.getAttribute("href")).toBe("https://cdn.example.com/giai-chi-tiet.pdf")
  })

  it("renders enriched VocabularyCard fields (POS badge, meaningEn, examples, synonyms, antonyms, imageUrl, audioUrl & speechSynthesis fallback)", () => {
    const resources: IExamPostSubmissionResources = {
      vocabularyItems: [
        {
          _id: "v1",
          word: "mitigate",
          phonetic: "/ˈmɪt.ɪ.ɡeɪt/",
          partOfSpeech: "verb",
          meaning: "làm giảm nhẹ, xoa dịu",
          meaningEn: "make something less severe, harmful, or painful",
          contextSentence: "Policies can mitigate urban heat island effects.",
          examples: [
            "Trees help mitigate summer temperatures.",
            "Early action mitigates financial risk.",
          ],
          synonyms: ["alleviate", "ease"],
          antonyms: ["aggravate"],
          audioUrl: "https://cdn.example.com/mitigate.mp3",
          imageUrl: "https://cdn.example.com/mitigate.jpg",
        },
        {
          _id: "v2",
          word: "ubiquitous",
          phonetic: "/juːˈbɪk.wɪ.təs/",
          partOfSpeech: "adjective",
          meaning: "có mặt ở khắp mọi nơi",
        },
      ],
    }

    render(<PostSubmissionResources resources={resources} />)

    // POS badges
    expect(screen.getByText("Động từ")).toBeTruthy()
    expect(screen.getByText("Tính từ")).toBeTruthy()

    // Enriched fields
    expect(screen.getByText("make something less severe, harmful, or painful")).toBeTruthy()
    expect(screen.getByText("Trees help mitigate summer temperatures.")).toBeTruthy()
    expect(screen.getByText("Early action mitigates financial risk.")).toBeTruthy()
    expect(screen.getByText("alleviate")).toBeTruthy()
    expect(screen.getByText("ease")).toBeTruthy()
    expect(screen.getByText("aggravate")).toBeTruthy()

    const vocabImg = screen.getByAltText("mitigate") as HTMLImageElement
    expect(vocabImg.getAttribute("src")).toBe("https://cdn.example.com/mitigate.jpg")

    // Audio playback via audioUrl
    const playMitigateBtn = screen.getByRole("button", { name: /Phát âm từ mitigate/i })
    fireEvent.click(playMitigateBtn)
    expect(globalThis.Audio).toHaveBeenCalledWith("https://cdn.example.com/mitigate.mp3")
    expect(mockAudioPlay).toHaveBeenCalledTimes(1)

    // Fallback to speechSynthesis when audioUrl is absent
    const playUbiquitousBtn = screen.getByRole("button", { name: /Phát âm từ ubiquitous/i })
    fireEvent.click(playUbiquitousBtn)
    expect(mockSpeechSpeak).toHaveBeenCalledTimes(1)
  })
})
