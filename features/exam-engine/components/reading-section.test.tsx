import "@testing-library/jest-dom/vitest"
import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ReadingSection } from "@/features/exam-engine/components/reading-section"
import { useExamSessionStore } from "@/stores/exam-session.store"
import type { CandidateSection } from "@/lib/api/types"

const getPreLessonApiMock = vi.fn()

vi.mock("@/lib/api/lesson", () => ({
  getPreLessonApi: (...args: unknown[]) => getPreLessonApiMock(...args),
}))

const sampleSection: CandidateSection = {
  id: "sec-1",
  skill: "reading",
  part: 1,
  title: "Reading Passage 1",
  instructions: "Read and answer.",
  passageDoc: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Urban microforests help cool cities." },
        ],
      },
    ],
  },
  questionGroups: [],
}

const origResizeObserver = globalThis.ResizeObserver

describe("ReadingSection vocab integration", () => {
  beforeEach(() => {
    globalThis.ResizeObserver = class ResizeObserverStub {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    getPreLessonApiMock.mockReset()
    useExamSessionStore.setState({
      highlights: [],
      notesDrawerOpen: false,
      exam: {
        id: "exam-practice-1",
        title: "Practice Reading",
        durationMinutes: 20,
        kind: "practice",
        sections: [sampleSection],
      },
    })
  })

  afterEach(() => {
    cleanup()
    globalThis.ResizeObserver = origResizeObserver
  })

  it("uses usePreLessonQuery inside QueryClientProvider and opens VocabularyCardPopover on click", async () => {
    getPreLessonApiMock.mockResolvedValue({
      steps: ["pre_vocabulary", "attempt"],
      practiceFlow: {},
      preVocabulary: {
        introDoc: null,
        introText: null,
        introImageUrl: null,
        richMedia: {},
        cards: [
          {
            id: "card-1",
            _id: "card-1",
            word: "microforests",
            phonetic: "/ˈmaɪkrəʊˌfɒrɪsts/",
            meaning: "rừng thu nhỏ",
          },
        ],
        warmupGroups: [],
      },
    })

    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    const { container } = render(
      <QueryClientProvider client={qc}>
        <ReadingSection
          section={sampleSection}
          answers={{}}
          flagged={{}}
          onAnswer={() => {}}
          onToggleFlag={() => {}}
        />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(
        container.querySelector('[data-vocab-card-id="card-1"]')
      ).not.toBeNull()
    })

    expect(getPreLessonApiMock).toHaveBeenCalledWith("exam-practice-1")
    fireEvent.click(container.querySelector('[data-vocab-card-id="card-1"]')!)
    expect(await screen.findByText("rừng thu nhỏ")).toBeInTheDocument()
  })

  it("works standalone without QueryClientProvider using bounded cache fallback", async () => {
    useExamSessionStore.setState({
      exam: {
        id: "exam-practice-standalone",
        title: "Standalone Practice",
        durationMinutes: 20,
        kind: "practice",
        sections: [sampleSection],
      },
    })

    getPreLessonApiMock.mockResolvedValue({
      steps: ["pre_vocabulary", "attempt"],
      practiceFlow: {},
      preVocabulary: {
        introDoc: null,
        introText: null,
        introImageUrl: null,
        richMedia: {},
        cards: [
          {
            id: "card-2",
            _id: "card-2",
            word: "microforests",
            meaning: "rừng đô thị",
          },
        ],
        warmupGroups: [],
      },
    })

    const { container } = render(
      <ReadingSection
        section={sampleSection}
        answers={{}}
        flagged={{}}
        onAnswer={() => {}}
        onToggleFlag={() => {}}
      />
    )

    await waitFor(() => {
      expect(
        container.querySelector('[data-vocab-card-id="card-2"]')
      ).not.toBeNull()
    })
    expect(getPreLessonApiMock).toHaveBeenCalledWith("exam-practice-standalone")
  })
})
