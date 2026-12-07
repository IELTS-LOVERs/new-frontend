import * as React from "react"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { AiSpeakingFeedback } from "@/lib/api/types"
import { SpeakingFeedbackCard } from "./speaking-feedback-card"

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("./ai-quota-chip", () => ({
  AiQuotaChip: () => <span data-testid="ai-quota-chip">Quota</span>,
}))

vi.mock("./ai-request-button", () => ({
  AiRequestButton: ({ onRequest }: { onRequest: () => void }) => (
    <button type="button" onClick={onRequest}>
      Chấm bằng AI
    </button>
  ),
}))

vi.mock("@/features/vocabulary/components/save-word-button", () => ({
  SaveWordButton: ({
    word,
    payload,
  }: {
    word: string
    payload: { source: { type: string } }
  }) => (
    <button type="button" data-source-type={payload.source.type}>
      + Lưu {word}
    </button>
  ),
}))

const succeededFeedback: AiSpeakingFeedback = {
  id: "fb-1",
  attemptId: "att-1",
  studentId: "stu-1",
  examId: "exam-1",
  requestedBy: "stu-1",
  status: "succeeded",
  promptVersion: "speaking.feedback.v2",
  runCount: 1,
  createdAt: "2026-12-07T00:00:00Z",
  updatedAt: "2026-12-07T00:00:00Z",
  overallBand: 6.5,
  criteria: { fc: 6.5, lr: 6.5, gra: 6.0, p: 6.5 },
  criteriaComments: {
    fc: "Trôi chảy khá tốt.",
    lr: "Từ vựng phù hợp chủ đề.",
    gra: "Có vài lỗi chia thì nhỏ.",
    p: "Phát âm rõ ràng.",
  },
  overallCommentVi: "Bài nói mạch lạc, nên đa dạng từ vựng hơn.",
  perQuestion: [
    {
      questionId: "q-1",
      recordingId: "rec-1",
      part: 1,
      transcript: {
        text: "I like coffee.",
        segments: [{ start: 0, end: 2.0, text: "I like coffee." }],
        hasNativeTimestamps: true,
      },
      metrics: {
        wpm: 132,
        speakingSec: 2,
        wordCount: 3,
        longPauses: [],
        fillers: { total: 0, byWord: {} },
        fillersPerMinute: 0,
      },
      prosody: {
        pronunciationBand: 6.5,
        intonationVi: "Tự nhiên",
        stressVi: "Ổn định",
        endingSoundsVi: "Đầy đủ",
        rhythmVi: "Đều",
        audioIssues: [],
      },
      strengths: ["Trực tiếp"],
      issues: [],
      improvedAnswer: "I am quite keen on drinking specialty coffee.",
      improvedVocab: "I am particularly fond of freshly brewed coffee.",
      improvedIdea: "Coffee helps me stay focused during morning study.",
      upgradedVocabulary: [
        { word: "freshly brewed", ipa: "/ˈfreʃli bruːd/", meaningVi: "pha mới" },
      ],
    },
  ],
}

describe("SpeakingFeedbackCard", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders < 3 Part warning, 4 criteria pills, Nâng cấp từ vựng/idea, and SaveWordButton on Từ vựng mới", () => {
    render(
      <SpeakingFeedbackCard
        feedback={succeededFeedback}
        role="student"
        examKind="practice"
        examId="exam-1"
      />
    )

    // < 3 Part warning
    expect(
      screen.getByText(/Kết quả chỉ dựa trên một phần bài thi — luyện đủ 3 Part/i)
    ).toBeTruthy()

    // 4 criteria pills + Overall
    expect(screen.getByText("Trôi chảy")).toBeTruthy()
    expect(screen.getByText("Phát âm & Ngữ điệu")).toBeTruthy()
    expect(screen.getByText("Từ vựng")).toBeTruthy()
    expect(screen.getByText("Ngữ pháp")).toBeTruthy()

    // Nâng cấp 2 tầng
    expect(screen.getByText(/Nâng cấp từ vựng/i)).toBeTruthy()
    expect(screen.getByText(/I am particularly fond of freshly brewed coffee/i)).toBeTruthy()
    expect(screen.getByText(/Nâng cấp idea/i)).toBeTruthy()
    expect(screen.getByText(/Coffee helps me stay focused/i)).toBeTruthy()

    // Từ vựng mới + SaveWordButton with source.type = "speaking_builder"
    expect(screen.getByText("freshly brewed")).toBeTruthy()
    expect(screen.getByText("/ˈfreʃli bruːd/")).toBeTruthy()
    const saveBtn = screen.getByRole("button", { name: /\+ Lưu freshly brewed/i })
    expect(saveBtn.getAttribute("data-source-type")).toBe("speaking_builder")
  })
})
