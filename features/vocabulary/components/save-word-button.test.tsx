import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api/client"
import { SaveWordButton } from "./save-word-button"

const saveVocabularyApiMock = vi.fn()
const checkVocabularyExistsApiMock = vi.fn()
const toastSuccessMock = vi.fn()
const toastErrorMock = vi.fn()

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

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
  },
}))

function deferred<T>() {
  let resolve!: (val: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe("SaveWordButton", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    checkVocabularyExistsApiMock.mockResolvedValue({ saved: [] })
  })

  afterEach(() => {
    cleanup()
  })

  it("optimistically renders 'Đã lưu' immediately on click and stays saved when API resolves", async () => {
    const def = deferred<{ item: { key: string }; created: boolean }>()
    saveVocabularyApiMock.mockReturnValue(def.promise)

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={qc}>
        <SaveWordButton
          word="ubiquitous"
          payload={{
            source: {
              type: "exam_card",
              examId: "507f1f77bcf86cd799439011",
              cardId: "507f1f77bcf86cd799439012",
            },
          }}
        />
      </QueryClientProvider>
    )

    const btn = screen.getByRole("button", { name: /Lưu từ/i })
    fireEvent.click(btn)

    // Optimistic state before promise settles
    expect(screen.getByRole("button", { name: /Đã lưu/i })).toBeInTheDocument()
    expect(saveVocabularyApiMock).toHaveBeenCalledWith({
      source: {
        type: "exam_card",
        examId: "507f1f77bcf86cd799439011",
        cardId: "507f1f77bcf86cd799439012",
      },
    })

    def.resolve({ item: { key: "ubiquitous" }, created: true })
    await waitFor(() => {
      expect(toastSuccessMock).toHaveBeenCalled()
    })
    expect(screen.getByRole("button", { name: /Đã lưu/i })).toBeInTheDocument()
  })

  it("rolls back optimistic state and shows Vietnamese error toast on 403 SCORE_HIDDEN", async () => {
    const def = deferred<never>()
    saveVocabularyApiMock.mockReturnValue(def.promise)

    render(
      <SaveWordButton
        word="mitigate"
        payload={{
          source: {
            type: "post_resources",
            examId: "507f1f77bcf86cd799439011",
            cardId: "507f1f77bcf86cd799439012",
            attemptId: "507f1f77bcf86cd799439013",
          },
        }}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: /Lưu từ/i }))
    expect(screen.getByRole("button", { name: /Đã lưu/i })).toBeInTheDocument()

    def.reject(new ApiError(403, "SCORE_HIDDEN", "Score hidden"))

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Lưu từ/i })).toBeInTheDocument()
    })
    expect(toastErrorMock).toHaveBeenCalledWith(
      expect.stringContaining("ẩn bởi giáo viên")
    )
  })

  it("handles 403 PREMIUM_REQUIRED gracefully by rolling back and showing PRO notice", async () => {
    saveVocabularyApiMock.mockRejectedValue(
      new ApiError(403, "PREMIUM_REQUIRED", "Pro required")
    )

    render(
      <SaveWordButton
        word="paradigm"
        payload={{
          word: "paradigm",
          meaningVi: "mô hình",
          source: { type: "dictionary" },
        }}
      />
    )

    fireEvent.click(screen.getByRole("button", { name: /Lưu từ/i }))

    await waitFor(() => {
      expect(
        screen.getByText(/Tính năng dành cho Tài khoản Nâng cao/i)
      ).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole("button", { name: "Đã hiểu" }))
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Lưu từ/i })).toBeInTheDocument()
    })
  })

  it("reflects initialSaved=true without firing duplicate save calls", () => {
    render(
      <SaveWordButton
        word="resilient"
        initialSaved
        payload={{
          word: "resilient",
          meaningVi: "kiên cường",
          source: { type: "manual" },
        }}
      />
    )

    const btn = screen.getByRole("button", { name: /Đã lưu/i })
    expect(btn).toBeDisabled()
    fireEvent.click(btn)
    expect(saveVocabularyApiMock).not.toHaveBeenCalled()
  })
})
