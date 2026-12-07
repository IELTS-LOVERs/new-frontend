import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import { DictionaryPopup } from "../components/dictionary-popup"

const lookupDictionaryApiMock = vi.fn()
const translateDictionaryApiMock = vi.fn()
const saveVocabularyApiMock = vi.fn()
const checkVocabularyExistsApiMock = vi.fn()
const useIsMobileMock = vi.fn()
const mockSpeechSpeak = vi.fn()
const mockSpeechCancel = vi.fn()

vi.mock("@/lib/api/dictionary", () => ({
  lookupDictionaryApi: (...args: unknown[]) => lookupDictionaryApiMock(...args),
  translateDictionaryApi: (...args: unknown[]) =>
    translateDictionaryApiMock(...args),
}))

vi.mock("@/lib/api/vocabulary", () => ({
  saveVocabularyApi: (...args: unknown[]) => saveVocabularyApiMock(...args),
  checkVocabularyExistsApi: (...args: unknown[]) =>
    checkVocabularyExistsApiMock(...args),
  listVocabularyApi: vi.fn(),
  getVocabularyStatsApi: vi.fn(),
  getVocabularyTagsApi: vi.fn(),
  getVocabularyReviewQueueApi: vi.fn(),
  reviewVocabularyApi: vi.fn(),
  updateVocabularyApi: vi.fn(),
  deleteVocabularyApi: vi.fn(),
  bulkSaveVocabularyApi: vi.fn(),
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => useIsMobileMock(),
}))

vi.mock("@/features/ai-feedback/ai-quota-chip", () => ({
  AiQuotaChip: ({ feature }: { feature: string }) => (
    <span data-testid="ai-quota-chip">{feature}</span>
  ),
}))

const sampleRect = {
  left: 120,
  top: 200,
  right: 220,
  bottom: 224,
  width: 100,
  height: 24,
}

function renderWithQuery(ui: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe("DictionaryPopup", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useIsMobileMock.mockReturnValue(false)
    checkVocabularyExistsApiMock.mockResolvedValue({ saved: [] })
    saveVocabularyApiMock.mockResolvedValue({
      item: { id: "v-1", key: "mitigate" },
      created: true,
    })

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
      rate = 1
      onend: (() => void) | null = null
      onerror: (() => void) | null = null
      constructor(text: string) {
        this.text = text
      }
    } as unknown as typeof SpeechSynthesisUtterance
  })

  afterEach(() => {
    cleanup()
  })

  it("looks up 1-3 word selection, renders Wiktionary attribution, pronounces en-GB, and saves word with dictionary source & contextSentence", async () => {
    lookupDictionaryApiMock.mockResolvedValue({
      found: true,
      query: "mitigate",
      headword: "mitigate",
      dir: "en-vi",
      ipa: { uk: "/ˈmɪt.ɪ.ɡeɪt/" },
      audioUrl: null,
      senses: [
        {
          pos: "verb",
          meaningVi: "làm giảm nhẹ, xoa dịu",
          meaningEn: "make less severe",
          examples: ["Policies mitigate climate risk."],
        },
      ],
      synonyms: ["alleviate"],
      source: "free_dictionary_api",
      attribution: "Nguồn: Wiktionary (Free Dictionary API) · CC BY-SA 3.0",
    })

    const onClose = vi.fn()
    renderWithQuery(
      <DictionaryPopup
        open
        text="mitigate"
        contextSentence="Green roofs mitigate urban heat."
        rect={sampleRect}
        sourceContext={{
          examId: "507f1f77bcf86cd799439011",
          attemptId: "507f1f77bcf86cd799439022",
        }}
        onClose={onClose}
      />
    )

    expect(await screen.findByText("làm giảm nhẹ, xoa dịu")).toBeInTheDocument()
    expect(screen.getByText(/\/ˈmɪt\.ɪ\.ɡeɪt\//)).toBeInTheDocument()
    expect(screen.getByText(/Wiktionary/i)).toBeInTheDocument()

    // Pronunciation uses speechSynthesis en-GB 0.9
    fireEvent.click(screen.getByRole("button", { name: /Phát âm từ mitigate/i }))
    expect(mockSpeechSpeak).toHaveBeenCalledTimes(1)
    const spoken = mockSpeechSpeak.mock.calls[0][0] as { lang: string; rate: number }
    expect(spoken.lang).toBe("en-GB")
    expect(spoken.rate).toBe(0.9)

    // Save word passes dictionary source and contextSentence
    fireEvent.click(screen.getByRole("button", { name: /Lưu từ mitigate/i }))
    await waitFor(() => {
      expect(saveVocabularyApiMock).toHaveBeenCalledWith(
        expect.objectContaining({
          word: "mitigate",
          meaningVi: "làm giảm nhẹ, xoa dịu",
          contextSentence: "Green roofs mitigate urban heat.",
          source: {
            type: "dictionary",
            examId: "507f1f77bcf86cd799439011",
            attemptId: "507f1f77bcf86cd799439022",
          },
        })
      )
    })

    // Esc closes popup
    fireEvent.keyDown(document, { key: "Escape" })
    expect(onClose).toHaveBeenCalled()
  })

  it("shows AI translate button & quota chip for >3 word phrases and omits Wiktionary attribution on AI result", async () => {
    translateDictionaryApiMock.mockResolvedValue({
      found: true,
      query: "mitigate the adverse impact",
      headword: "mitigate the adverse impact",
      dir: "en-vi",
      senses: [
        {
          pos: "phrase",
          meaningVi: "giảm thiểu tác động bất lợi",
        },
      ],
      translation: "giảm thiểu tác động bất lợi",
      notesVi: "Cụm động từ trang trọng hay dùng trong IELTS Writing Task 2.",
      source: "ai",
    })

    renderWithQuery(
      <DictionaryPopup
        open
        text="mitigate the adverse impact"
        contextSentence="We must mitigate the adverse impact of emissions."
        rect={sampleRect}
        onClose={vi.fn()}
      />
    )

    expect(lookupDictionaryApiMock).not.toHaveBeenCalled()
    expect(screen.getByTestId("ai-quota-chip")).toHaveTextContent("dictionary_ai")

    const translateBtn = screen.getByRole("button", {
      name: /Dịch theo ngữ cảnh \(AI\)/i,
    })
    fireEvent.click(translateBtn)

    expect(
      await screen.findByText("giảm thiểu tác động bất lợi")
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Cụm động từ trang trọng/i)
    ).toBeInTheDocument()
    expect(screen.queryByText(/Wiktionary/i)).toBeNull()
  })

  it("handles 403 PREMIUM_REQUIRED and 429 AI_QUOTA_EXCEEDED gracefully", async () => {
    lookupDictionaryApiMock.mockRejectedValue(
      new ApiError(403, "PREMIUM_REQUIRED", "PRO required")
    )

    const { rerender } = renderWithQuery(
      <DictionaryPopup
        open
        text="ubiquitous"
        rect={sampleRect}
        onClose={vi.fn()}
      />
    )

    expect(
      await screen.findByText(/Tính năng dành cho Tài khoản Nâng cao/i)
    ).toBeInTheDocument()

    translateDictionaryApiMock.mockRejectedValue(
      new ApiError(429, "AI_QUOTA_EXCEEDED", "Quota exceeded")
    )

    rerender(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <DictionaryPopup
          open
          text="a very long phrase to translate"
          rect={sampleRect}
          onClose={vi.fn()}
        />
      </QueryClientProvider>
    )

    fireEvent.click(
      screen.getByRole("button", { name: /Dịch theo ngữ cảnh \(AI\)/i })
    )
    expect(
      await screen.findByText("Bạn đã hết lượt sử dụng AI")
    ).toBeInTheDocument()
  })

  it("renders inside a bottom Sheet Drawer on mobile", async () => {
    useIsMobileMock.mockReturnValue(true)
    lookupDictionaryApiMock.mockResolvedValue({
      found: true,
      query: "resilient",
      headword: "resilient",
      dir: "en-vi",
      senses: [{ pos: "adjective", meaningVi: "kiên cường" }],
      source: "lexicon",
      attribution: "Nguồn: Wiktionary · CC BY-SA 3.0",
    })

    renderWithQuery(
      <DictionaryPopup
        open
        text="resilient"
        rect={sampleRect}
        onClose={vi.fn()}
      />
    )

    expect(await screen.findByText("kiên cường")).toBeInTheDocument()
    const sheet = document.querySelector('[data-slot="sheet-content"]')
    expect(sheet).not.toBeNull()
    expect(sheet?.getAttribute("data-side")).toBe("bottom")
  })
})
