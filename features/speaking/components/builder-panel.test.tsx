import * as React from "react"
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { BuilderPanel } from "./builder-panel"

const draftStore = new Map<string, unknown>()

vi.mock("@/features/exam-engine/lib/idb", () => ({
  loadSpeakingBuilderDraft: vi.fn(async (attemptId: string, qid: string) => {
    return (draftStore.get(`${attemptId}:${qid}`) as Record<string, string>) ?? null
  }),
  saveSpeakingBuilderDraft: vi.fn(async (attemptId: string, qid: string, draft: unknown) => {
    draftStore.set(`${attemptId}:${qid}`, draft)
  }),
}))

vi.mock("@/features/vocabulary/components/save-word-button", () => ({
  SaveWordButton: ({ word, payload }: { word: string; payload: { source: { type: string } } }) => (
    <button type="button" data-source-type={payload.source.type}>
      + Lưu {word}
    </button>
  ),
}))

describe("BuilderPanel", () => {
  beforeEach(() => {
    draftStore.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it("tracks x/4 bước progress, saves draft to IDB, shows completion banner at 4/4, and resets via '↻ Chọn lại'", async () => {
    render(
      <BuilderPanel
        attemptId="att-1"
        examId="exam-1"
        questionId="q-1"
        speakingSupport={{
          builder: {
            directAnswer: "I live in a coastal city.",
            reason: "Because the air is fresh.",
            example: "For example, I walk by the beach daily.",
            conclusion: "So I really enjoy living there.",
          },
          suggestedVocabulary: ["coastal city", "fresh air"],
        }}
      />
    )

    expect(screen.getByText("0/4 bước")).toBeTruthy()
    expect(screen.getByText(/I live in a coastal city\./)).toBeTruthy()

    const directInput = screen.getByLabelText(/Trả lời/i)
    const reasonInput = screen.getByLabelText(/Lý do/i)
    const exampleInput = screen.getByLabelText(/Ví dụ/i)
    const conclusionInput = screen.getByLabelText(/Kết luận/i)

    await act(async () => {
      fireEvent.change(directInput, { target: { value: "I live in Da Nang." } })
      fireEvent.change(reasonInput, { target: { value: "It is peaceful and clean." } })
    })

    expect(screen.getByText("2/4 bước")).toBeTruthy()

    await act(async () => {
      fireEvent.change(exampleInput, { target: { value: "Every morning I jog along My Khe beach." } })
      fireEvent.change(conclusionInput, { target: { value: "That is why I love my city." } })
    })

    expect(screen.getByText("4/4 bước")).toBeTruthy()
    expect(
      screen.getByText(/Câu trả lời đã hoàn chỉnh — đọc thử 1 lần rồi bấm Bắt đầu ghi âm/i)
    ).toBeTruthy()
    expect(screen.getByText(/I live in Da Nang\. It is peaceful and clean\./)).toBeTruthy()

    await waitFor(() => {
      expect(draftStore.get("att-1:q-1")).toMatchObject({
        directAnswer: "I live in Da Nang.",
        reason: "It is peaceful and clean.",
      })
    })

    // Suggested vocabulary SaveWordButton uses source.type = "speaking_builder"
    const saveBtn = screen.getByRole("button", { name: /\+ Lưu coastal city/i })
    expect(saveBtn.getAttribute("data-source-type")).toBe("speaking_builder")

    // Reset with "↻ Chọn lại"
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Chọn lại/i }))
    })
    expect(screen.getByText("0/4 bước")).toBeTruthy()
    expect((directInput as HTMLTextAreaElement).value).toBe("")
  })
})
