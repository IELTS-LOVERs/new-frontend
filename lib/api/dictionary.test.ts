import { beforeEach, describe, expect, it, vi } from "vitest"
import { apiClient } from "./client"
import { lookupDictionaryApi, translateDictionaryApi } from "./dictionary"

vi.mock("./client", () => ({
  apiClient: vi.fn(),
}))

const mockClient = vi.mocked(apiClient)

describe("dictionary API client", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("lookupDictionaryApi gọi GET /api/dictionary/lookup với q và dir", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        found: true,
        query: "resilient",
        headword: "resilient",
        dir: "en-vi",
        senses: [{ pos: "adjective", meaningVi: "kiên cường" }],
        source: "lexicon",
      },
    })

    const res = await lookupDictionaryApi({ q: "resilient", dir: "en-vi" })
    expect(mockClient).toHaveBeenCalledWith(
      "/api/dictionary/lookup?q=resilient&dir=en-vi"
    )
    expect(res.found).toBe(true)
  })

  it("translateDictionaryApi gọi POST /api/dictionary/translate với body JSON", async () => {
    mockClient.mockResolvedValueOnce({
      data: {
        found: true,
        query: "take a toll on",
        headword: "take a toll on",
        dir: "en-vi",
        senses: [{ meaningVi: "gây tổn hại cho" }],
        translation: "gây tổn hại cho",
        source: "ai",
      },
    })

    await translateDictionaryApi({
      text: "take a toll on",
      context: "Pollution can take a toll on public health.",
      dir: "en-vi",
    })

    expect(mockClient).toHaveBeenCalledWith("/api/dictionary/translate", {
      method: "POST",
      body: JSON.stringify({
        text: "take a toll on",
        context: "Pollution can take a toll on public health.",
        dir: "en-vi",
      }),
    })
  })
})
