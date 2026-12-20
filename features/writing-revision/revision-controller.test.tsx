import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, render, renderHook, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { SuggestDoc, WritingRevision, WritingSuggestion } from "@/lib/api/types"
import * as writingRevisionApi from "@/lib/api/writing-revisions"
import { useAuthStore } from "@/stores/auth.store"
import { SuggestionSidebar } from "./components/suggestion-sidebar"
import { useWritingRevisionController } from "./hooks/use-revision-controller"
import { createInitialSuggestDoc } from "./lib/strip-inserted"

vi.mock("@/lib/api/writing-revisions", () => ({
  getWritingRevisionsApi: vi.fn(),
  updateWritingRevisionApi: vi.fn(),
  resolveWritingSuggestionApi: vi.fn(),
  importAiSuggestionsApi: vi.fn(),
}))

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

describe("useWritingRevisionController (single source of truth)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({
      user: {
        id: "teacher-1",
        email: "lan@example.com",
        fullName: "Cô Lan",
        role: "teacher",
        status: "active",
      },
    })
    vi.mocked(writingRevisionApi.getWritingRevisionsApi).mockResolvedValue({
      task1: null,
      task2: null,
      items: [],
    })
  })

  afterEach(() => {
    useAuthStore.setState({ user: null, accessToken: null, isAuthenticated: false })
    cleanup()
  })

  it("keeps edits entered while a prior save is awaiting the server", async () => {
    const first = createInitialSuggestDoc("First edit")
    const second = createInitialSuggestDoc("Second edit")
    let complete!: (saved: WritingRevision) => void
    vi.mocked(writingRevisionApi.updateWritingRevisionApi).mockImplementationOnce(
      () => new Promise(resolve => { complete = resolve })
    )
    const { result } = renderHook(() => useWritingRevisionController({
      attemptId: "a", role: "teacher", task: 1,
    }), { wrapper: createWrapper() })
    act(() => result.current.handleDocChange(first, []))
    let saving!: Promise<WritingRevision | null>
    await act(async () => { saving = result.current.saveRevision() })
    act(() => result.current.handleDocChange(second, []))
    await act(async () => {
      complete({ docJson: first, suggestions: [], version: 1 } as unknown as WritingRevision)
      await saving
    })
    expect(result.current.docJson).toEqual(second)
    expect(result.current.isDirty).toBe(true)
  })

  it("flushes dirty/unsaved suggestions via PUT instead of calling POST /resolve (prevents 404)", async () => {
    const baseText = "She go home."
    const initialDoc = createInitialSuggestDoc(baseText)
    const unsavedDoc: SuggestDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "She " },
            {
              type: "text",
              text: "go",
              marks: [{ type: "suggestionDelete", attrs: { sid: "sg-unsaved" } }],
            },
            {
              type: "text",
              text: "goes",
              marks: [{ type: "suggestionInsert", attrs: { sid: "sg-unsaved" } }],
            },
            { type: "text", text: " home." },
          ],
        },
      ],
    }
    const unsavedSuggestion: WritingSuggestion = {
      sid: "sg-unsaved",
      kind: "replace",
      authorId: "teacher-1",
      authorRole: "teacher",
      authorName: "Cô Lan",
      status: "pending",
      createdAt: "2026-12-07T00:00:00.000Z",
    }

    const savedRevision: WritingRevision = {
      id: "rev-1",
      attemptId: "att-1",
      questionId: "q-2",
      task: 2,
      studentId: "stu-1",
      baseText,
      baseHash: "hash",
      docJson: unsavedDoc,
      suggestions: [{ ...unsavedSuggestion, status: "accepted" }],
      version: 1,
      publishedToStudent: false,
      updatedAt: "2026-12-07T00:01:00.000Z",
    }
    vi.mocked(writingRevisionApi.updateWritingRevisionApi).mockResolvedValue(savedRevision)

    const { result } = renderHook(
      () =>
        useWritingRevisionController({
          attemptId: "att-1",
          task: 2,
          role: "teacher",
          fallbackStudentContent: baseText,
        }),
      { wrapper: createWrapper() }
    )

    expect(result.current.docJson).toEqual(initialDoc)

    act(() => {
      result.current.handleDocChange(unsavedDoc, [unsavedSuggestion])
      result.current.handleUpdateComment("sg-unsaved", "Sửa chia động từ")
    })

    expect(result.current.isDirty).toBe(true)
    expect(result.current.suggestions[0].comment).toBe("Sửa chia động từ")

    await act(async () => {
      await result.current.handleResolve("sg-unsaved", "accept")
    })

    expect(writingRevisionApi.resolveWritingSuggestionApi).not.toHaveBeenCalled()
    expect(writingRevisionApi.updateWritingRevisionApi).toHaveBeenCalledTimes(1)
    expect(writingRevisionApi.updateWritingRevisionApi).toHaveBeenCalledWith(
      "att-1",
      2,
      expect.objectContaining({
        baseVersion: 0,
        suggestions: [
          expect.objectContaining({
            sid: "sg-unsaved",
            status: "accepted",
            comment: "Sửa chia động từ",
          }),
        ],
      })
    )
    expect(result.current.version).toBe(1)
    expect(result.current.isDirty).toBe(false)
  })
})

describe("SuggestionSidebar Vietnamese aiErrorCategory labels", () => {
  afterEach(() => {
    cleanup()
  })

  it("maps raw aiErrorCategory keys to Vietnamese labels", () => {
    const doc = createInitialSuggestDoc("She go home.")
    render(
      <SuggestionSidebar
        docJson={doc}
        suggestions={[
          {
            sid: "ai-1",
            kind: "replace",
            authorId: "teacher-1",
            authorRole: "ai",
            authorName: "AI Gợi ý",
            status: "pending",
            createdAt: "2026-12-07T00:00:00.000Z",
            aiErrorCategory: "grammar",
          },
          {
            sid: "ai-2",
            kind: "insert",
            authorId: "teacher-1",
            authorRole: "ai",
            authorName: "AI Gợi ý",
            status: "pending",
            createdAt: "2026-12-07T00:00:00.000Z",
            aiErrorCategory: "task_response",
          },
        ]}
        role="teacher"
        focusedSid={null}
        onFocusSid={vi.fn()}
        onAccept={vi.fn()}
        onReject={vi.fn()}
      />
    )

    expect(screen.getByText(/Ngữ pháp/)).toBeTruthy()
    expect(screen.getByText(/Đáp ứng đề/)).toBeTruthy()
    expect(screen.queryByText(/· grammar/)).toBeNull()
    expect(screen.queryByText(/· task_response/)).toBeNull()
  })
})
