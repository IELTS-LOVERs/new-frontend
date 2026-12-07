import { act, cleanup, render, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { IconBook, IconHeadphones, IconMicrophone, IconPencil } from "@tabler/icons-react"
import { useExamBuilderState } from "./use-exam-builder-state"
import { ExamBuilderSidebar } from "@/features/exams/components/exam-builder-sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { MAX_PARTS } from "@/features/exams/lib/exam-builder-helpers"
import { SKILL_LABEL } from "@/lib/format"
import {
  usePublishExamMutation,
  useTeacherExamDetailQuery,
  useUpdateExamMutation,
} from "@/hooks/use-exams"
import { useCreateQuestionMutation } from "@/hooks/use-questions"
import { ApiError } from "@/lib/api/client"
import { toast } from "sonner"
import type { TeacherExamDetail } from "@/lib/api/exams"
import type { BankQuestionGroup, BuilderExam } from "@/lib/api/types"

const mockUpdateMutateAsync = vi.fn()
const mockPublishMutateAsync = vi.fn()
const mockCreateQuestionMutateAsync = vi.fn()
const mockRefetch = vi.fn()

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}))

vi.mock("@/hooks/use-exams", () => ({
  useTeacherExamDetailQuery: vi.fn(),
  useUpdateExamMutation: vi.fn(),
  usePublishExamMutation: vi.fn(),
}))

vi.mock("@/hooks/use-questions", () => ({
  useCreateQuestionMutation: vi.fn(),
}))

function makeDetail(overrides: Partial<TeacherExamDetail> = {}): TeacherExamDetail {
  return {
    id: "exam-1",
    title: "Practice Test 1",
    durationMinutes: 60,
    status: "draft",
    kind: "practice",
    curriculum: { collectionName: "Cam 18", part: 1 },
    postSubmissionResources: { solutionNotes: "Initial notes" },
    sections: [
      {
        id: "sec-1",
        skill: "reading",
        part: 1,
        title: "Reading Passage 1",
        passageText: "Passage body",
        media: [{ id: "m-1", url: "https://cdn.example/img.png", type: "image", originalName: "img.png" }],
        mediaIds: ["m-1"],
        questionGroups: [
          {
            id: "grp-1",
            groupType: "short_answer",
            instructions: "Answer below",
            config: {},
            questions: [
              {
                id: "q-1",
                questionNumber: 1,
                prompt: "Question 1",
                acceptedAnswers: ["alpha"],
                points: 1,
              },
            ],
          },
        ],
      },
    ],
    ...overrides,
  }
}

function mockQueryData(detail: TeacherExamDetail) {
  vi.mocked(useTeacherExamDetailQuery).mockReturnValue({
    isLoading: false,
    isError: false,
    data: detail,
    refetch: mockRefetch,
  } as unknown as ReturnType<typeof useTeacherExamDetailQuery>)
}

describe("useExamBuilderState", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockUpdateMutateAsync.mockResolvedValue({ id: "exam-1" })
    mockPublishMutateAsync.mockResolvedValue({ id: "exam-1" })
    mockCreateQuestionMutateAsync.mockResolvedValue({ id: "bank-1" })
    mockRefetch.mockResolvedValue({})

    vi.mocked(useUpdateExamMutation).mockReturnValue({
      mutateAsync: mockUpdateMutateAsync,
      isPending: false,
    } as unknown as ReturnType<typeof useUpdateExamMutation>)
    vi.mocked(usePublishExamMutation).mockReturnValue({
      mutateAsync: mockPublishMutateAsync,
      isPending: false,
    } as unknown as ReturnType<typeof usePublishExamMutation>)
    vi.mocked(useCreateQuestionMutation).mockReturnValue({
      mutateAsync: mockCreateQuestionMutateAsync,
      isPending: false,
    } as unknown as ReturnType<typeof useCreateQuestionMutation>)
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("hydrates exam state on mount and re-hydrates when examId changes", () => {
    mockQueryData(
      makeDetail({
        id: "exam-1",
        title: "Exam One",
        openAt: "2026-11-26T08:00:00.000Z",
        closeAt: "2026-11-26T10:00:00.000Z",
      })
    )

    const { result, rerender } = renderHook(
      ({ id }) => useExamBuilderState(id),
      { initialProps: { id: "exam-1" } }
    )

    expect(result.current.exam?.title).toBe("Exam One")
    expect(result.current.status).toBe("draft")
    expect(result.current.openAt).not.toBe("")
    expect(result.current.closeAt).not.toBe("")
    expect(result.current.resources?.solutionNotes).toBe("Initial notes")

    mockQueryData(
      makeDetail({
        id: "exam-2",
        title: "Exam Two",
        status: "published",
      })
    )
    rerender({ id: "exam-2" })

    expect(result.current.exam?.title).toBe("Exam Two")
    expect(result.current.status).toBe("published")
  })

  it("coalesces rapid edits within 1500ms and saves the latest keystroke", async () => {
    mockQueryData(makeDetail())
    const { result } = renderHook(() => useExamBuilderState("exam-1"))

    act(() => {
      result.current.updateExam({ title: "First Edit" })
    })
    expect(result.current.saveStatus).toBe("saving")

    act(() => {
      vi.advanceTimersByTime(700)
      result.current.updateExam({ title: "Final Coalesced Title" })
    })

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(mockUpdateMutateAsync).not.toHaveBeenCalled()

    await act(async () => {
      vi.advanceTimersByTime(500)
      await Promise.resolve()
    })

    expect(mockUpdateMutateAsync).toHaveBeenCalledTimes(1)
    expect(mockUpdateMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Final Coalesced Title" })
    )
    expect(result.current.saveStatus).toBe("saved")
  })

  it("skips autosave when draft pre-flight fails and recovers dirty state on save error", async () => {
    mockQueryData(makeDetail())
    const { result } = renderHook(() => useExamBuilderState("exam-1"))

    act(() => {
      result.current.updateExam({ title: "ab" })
    })
    await act(async () => {
      vi.advanceTimersByTime(1500)
      await Promise.resolve()
    })
    expect(mockUpdateMutateAsync).not.toHaveBeenCalled()
    expect(result.current.saveStatus).toBe("error")

    mockUpdateMutateAsync.mockRejectedValueOnce(new ApiError(500, "SERVER_ERROR", "Network down"))
    act(() => {
      result.current.updateExam({ title: "Valid Draft Title" })
    })
    await act(async () => {
      vi.advanceTimersByTime(1500)
      await Promise.resolve()
    })
    expect(mockUpdateMutateAsync).toHaveBeenCalledTimes(1)
    expect(result.current.saveStatus).toBe("error")
    expect(toast.error).toHaveBeenCalledWith("Máy chủ đang gặp sự cố. Vui lòng thử lại sau.", {
      description: undefined,
    })
  })

  it("holds autosave for live exams with active attempts and requires confirmation", async () => {
    mockQueryData(
      makeDetail({
        status: "published",
        activeAttemptsCount: 3,
      })
    )
    const { result } = renderHook(() => useExamBuilderState("exam-1"))

    act(() => {
      result.current.updateExam({ title: "Updated Live Title" })
    })
    await act(async () => {
      vi.advanceTimersByTime(1500)
      await Promise.resolve()
    })

    expect(mockUpdateMutateAsync).not.toHaveBeenCalled()
    expect(result.current.saveStatus).toBe("pending")

    await act(async () => {
      await result.current.handleExplicitSave()
    })
    expect(result.current.saveConfirmOpen).toBe(true)

    await act(async () => {
      await result.current.confirmSave()
    })
    expect(result.current.saveConfirmOpen).toBe(false)
    expect(mockUpdateMutateAsync).toHaveBeenCalledTimes(1)
    expect(result.current.saveStatus).toBe("saved")
  })

  it("blocks saving invalid live exams and opens errors dialog on explicit save", async () => {
    mockQueryData(makeDetail({ status: "published" }))
    const { result } = renderHook(() => useExamBuilderState("exam-1"))

    act(() => {
      result.current.updateExam({ durationMinutes: 5 })
    })
    await act(async () => {
      vi.advanceTimersByTime(1500)
      await Promise.resolve()
    })
    expect(mockUpdateMutateAsync).not.toHaveBeenCalled()
    expect(result.current.saveStatus).toBe("error")

    await act(async () => {
      await result.current.handleExplicitSave()
    })
    expect(result.current.errorsOpen).toBe(true)
  })

  it("flushes draft pending edits on unmount, but skips flush for live+activeAttempts or invalid live exams", () => {
    // 1. Draft flushes on unmount
    mockQueryData(makeDetail({ status: "draft" }))
    const draftHook = renderHook(() => useExamBuilderState("exam-1"))
    act(() => {
      draftHook.result.current.updateExam({ title: "Draft Unmount Flush" })
    })
    draftHook.unmount()
    expect(mockUpdateMutateAsync).toHaveBeenCalledTimes(1)
    expect(mockUpdateMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Draft Unmount Flush" })
    )

    // 2. Live + activeAttempts skips unmount flush
    mockUpdateMutateAsync.mockClear()
    mockQueryData(makeDetail({ status: "published", activeAttemptsCount: 2 }))
    const liveActiveHook = renderHook(() => useExamBuilderState("exam-1"))
    act(() => {
      liveActiveHook.result.current.updateExam({ title: "Blocked Live Unmount" })
    })
    liveActiveHook.unmount()
    expect(mockUpdateMutateAsync).not.toHaveBeenCalled()

    // 3. Live + invalid skips unmount flush
    mockQueryData(makeDetail({ status: "published", activeAttemptsCount: 0 }))
    const liveInvalidHook = renderHook(() => useExamBuilderState("exam-1"))
    act(() => {
      liveInvalidHook.result.current.updateExam({ durationMinutes: 2 })
    })
    liveInvalidHook.unmount()
    expect(mockUpdateMutateAsync).not.toHaveBeenCalled()
  })

  it("executes F1-09 controlled resync cleanly when clean and preserves edits when dirty", () => {
    mockQueryData(makeDetail())
    const { result, rerender } = renderHook(() => useExamBuilderState("exam-1"))

    act(() => {
      result.current.handleCurriculumSynced({ collectionName: "Cam 19", part: 2 })
    })
    expect(result.current.exam?.curriculum?.collectionName).toBe("Cam 19")
    expect(result.current.exam?.sections[0].part).toBe(2)
    expect(result.current.exam?.sections[0].title).toBe("Reading Passage 2")
    expect(mockRefetch).toHaveBeenCalledTimes(1)

    // Refetch arrives while !dirty -> overwrites cleanly
    mockQueryData(
      makeDetail({
        title: "Synced From Server",
        curriculum: { collectionName: "Cam 19", part: 2 },
      })
    )
    rerender()
    expect(result.current.exam?.title).toBe("Synced From Server")

    // Teacher types locally -> dirtyRef is true -> resync preserves unsaved title
    act(() => {
      result.current.updateExam({ title: "Unsaved Local Edit" })
      result.current.handleResourcesSynced({ solutionNotes: "Updated notes" })
    })

    mockQueryData(
      makeDetail({
        title: "Stale Server Title",
        postSubmissionResources: { solutionNotes: "Server notes" },
      })
    )
    rerender()
    expect(result.current.exam?.title).toBe("Unsaved Local Edit")
    expect(result.current.resources?.solutionNotes).toBe("Server notes")
  })

  it("handles publish flow: errors, warnings, pre-publish flush, abort on save error, and EXAM_EMPTY", async () => {
    // Error blocks publish
    mockQueryData(makeDetail({ title: "ab" }))
    const errorHook = renderHook(() => useExamBuilderState("exam-1"))
    act(() => {
      errorHook.result.current.handlePublish()
    })
    expect(errorHook.result.current.errorsOpen).toBe(true)
    expect(mockPublishMutateAsync).not.toHaveBeenCalled()

    // Warning opens confirm dialog
    mockQueryData(
      makeDetail({
        sections: [
          {
            ...makeDetail().sections[0],
            passageText: "",
            passageDoc: null,
          },
        ],
      })
    )
    const warnHook = renderHook(() => useExamBuilderState("exam-1"))
    act(() => {
      warnHook.result.current.handlePublish()
    })
    expect(warnHook.result.current.publishConfirmOpen).toBe(true)

    // Pre-publish flush aborts if doSave fails
    mockUpdateMutateAsync.mockRejectedValueOnce(new ApiError(500, "ERR", "Save failed"))
    act(() => {
      warnHook.result.current.updateExam({ title: "Edited Before Publish" })
    })
    await act(async () => {
      await warnHook.result.current.doPublish()
    })
    expect(mockPublishMutateAsync).not.toHaveBeenCalled()

    // Clean dirty flush -> publish throws EXAM_EMPTY -> opens errors dialog
    mockUpdateMutateAsync.mockResolvedValueOnce({ id: "exam-1" })
    mockPublishMutateAsync.mockRejectedValueOnce(new ApiError(400, "EXAM_EMPTY", "Empty"))
    await act(async () => {
      await warnHook.result.current.doPublish()
    })
    expect(mockUpdateMutateAsync).toHaveBeenCalledTimes(2)
    expect(warnHook.result.current.publishConfirmOpen).toBe(false)
    expect(warnHook.result.current.errorsOpen).toBe(true)

    // Successful publish without warnings
    mockQueryData(makeDetail())
    const cleanHook = renderHook(() => useExamBuilderState("exam-1"))
    await act(async () => {
      cleanHook.result.current.handlePublish()
      await Promise.resolve()
    })
    expect(mockPublishMutateAsync).toHaveBeenCalledTimes(2)
    expect(cleanHook.result.current.status).toBe("published")
    expect(cleanHook.result.current.successOpen).toBe(true)
  })

  it("manages section CRUD, MAX_PARTS, duplication, removal confirmation, and DnD reordering", () => {
    mockQueryData(
      makeDetail({
        sections: [
          {
            id: "sec-1",
            skill: "reading",
            part: 1,
            title: "Custom Passage Title",
            passageText: "Text",
            questionGroups: [
              {
                id: "grp-1",
                groupType: "short_answer",
                instructions: "",
                config: {},
                questions: [
                  {
                    id: "q-1",
                    questionNumber: 1,
                    prompt: "Q1",
                    acceptedAnswers: ["a"],
                    points: 1,
                  },
                ],
              },
            ],
          },
          {
            id: "sec-2",
            skill: "reading",
            part: 2,
            title: "Reading Passage 2",
            passageText: "Text 2",
            questionGroups: [],
          },
        ],
      })
    )
    const { result } = renderHook(() => useExamBuilderState("exam-1"))

    // Duplicate custom-titled section
    act(() => {
      result.current.duplicateSection(0)
    })
    expect(result.current.exam?.sections).toHaveLength(3)
    expect(result.current.exam?.sections[1].title).toBe("Custom Passage Title (bản sao)")
    expect(result.current.exam?.sections[1].id).toBeUndefined()

    // Enforces MAX_PARTS (reading max 3)
    act(() => {
      result.current.addSection("reading")
    })
    expect(result.current.exam?.sections).toHaveLength(3)
    expect(toast.error).toHaveBeenCalledWith("Reading chỉ có tối đa 3 phần.")

    // Request remove empty section -> deletes immediately; non-empty -> opens deleteTargetIndex
    act(() => {
      result.current.requestRemoveSection(2)
    })
    expect(result.current.exam?.sections).toHaveLength(2)

    act(() => {
      result.current.requestRemoveSection(0)
    })
    expect(result.current.deleteTargetIndex).toBe(0)

    // Reorder within same skill via DnD
    const fakeEvent = (clientY = 80) =>
      ({
        preventDefault: vi.fn(),
        clientY,
        dataTransfer: { effectAllowed: "", dropEffect: "", setData: vi.fn() },
        currentTarget: {
          getBoundingClientRect: () => ({ top: 0, height: 100 }),
          contains: () => false,
        },
      }) as unknown as React.DragEvent<HTMLDivElement>

    act(() => {
      result.current.setDeleteTargetIndex(null)
      result.current.handleDragStart(fakeEvent(), 0)
    })
    act(() => {
      result.current.handleDragOver(fakeEvent(80), 1)
    })
    act(() => {
      result.current.handleDropSection(fakeEvent(80), 1)
    })
    expect(result.current.exam?.sections[0].title).toBe("Custom Passage Title (bản sao)")
    expect(result.current.exam?.sections[1].title).toBe("Custom Passage Title")
  })

  it("handles group mutations, multiple_choice_multiple resize guards, bank templateDoc alignment, and mediaIds removal", async () => {
    mockQueryData(makeDetail())
    const { result } = renderHook(() => useExamBuilderState("exam-1"))

    // Seed multiple_choice_multiple with >= 2 items
    act(() => {
      result.current.addQuestionGroup("multiple_choice_multiple")
    })
    const mcmGroup = result.current.active?.questionGroups?.[1]
    expect(mcmGroup?.questions).toHaveLength(2)

    // Spread legacy multi-letter answers on expand and block shrink when dropped has answer
    act(() => {
      result.current.updateQuestionInGroup(mcmGroup!.id, mcmGroup!.questions[0].id, {
        acceptedAnswers: ["A", "B"],
      })
    })
    act(() => {
      result.current.ensureQuestionCountInGroup(mcmGroup!.id, 3)
    })
    const expanded = result.current.active?.questionGroups?.[1]
    expect(expanded?.questions).toHaveLength(3)
    expect(expanded?.questions.map((q) => q.acceptedAnswers)).toEqual([["A"], ["B"], []])

    // Shrinking to 1 would drop question[1] which has ["B"] -> blocked
    act(() => {
      result.current.ensureQuestionCountInGroup(mcmGroup!.id, 1)
    })
    expect(result.current.active?.questionGroups?.[1].questions).toHaveLength(3)
    expect(toast.error).toHaveBeenCalledWith(
      "Không thể bớt câu: câu bị bỏ vẫn còn đáp án đúng. Hãy xoá đáp án trước."
    )

    // Adding groups from bank aligns both template and templateDoc
    const bankGroup: BankQuestionGroup = {
      id: "bg-1",
      skill: "reading",
      part: 1,
      groupType: "summary_completion",
      instructions: "Complete summary",
      config: {
        template: "Fill [1] and [2]",
        templateDoc: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Fill [1] and [2]" }] }],
        },
      },
      questions: [
        { id: "bq-1", prompt: "", acceptedAnswers: ["one"], points: 1 },
        { id: "bq-2", prompt: "", acceptedAnswers: ["two"], points: 1 },
      ],
    }

    act(() => {
      result.current.addGroupsFromBank([bankGroup])
    })
    const addedGroup = result.current.active?.questionGroups?.[2]
    expect(addedGroup?.questions.map((q) => q.questionNumber)).toEqual([4, 5])
    expect(addedGroup?.config.template).toBe("Fill [4] and [5]")
    expect(
      (addedGroup?.config.templateDoc as { content: Array<{ content: Array<{ text: string }> }> })
        .content[0].content[0].text
    ).toBe("Fill [4] and [5]")

    // Removing last media clears both media and mediaIds so update payload sends mediaIds: []
    act(() => {
      result.current.removeSectionMedia(0, "m-1")
    })
    expect(result.current.active?.media).toEqual([])
    expect(result.current.active?.mediaIds).toEqual([])

    await act(async () => {
      await result.current.handleExplicitSave()
    })
    expect(mockUpdateMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        sections: expect.arrayContaining([
          expect.objectContaining({ mediaIds: [] }),
        ]),
      })
    )
  })

  it("offsets addGroupsFromBank question numbers, template, and templateDoc across preceding sections of the same skill while preserving ObjectIds", () => {
    mockQueryData(
      makeDetail({
        kind: "mock",
        sections: [
          {
            id: "507f1f77bcf86cd799439011",
            skill: "listening",
            part: 1,
            title: "Listening Part 1",
            questionGroups: [
              {
                id: "507f1f77bcf86cd799439012",
                groupType: "short_answer",
                instructions: "",
                config: {},
                questions: [
                  {
                    id: "507f1f77bcf86cd799439013",
                    questionNumber: 1,
                    prompt: "Q1",
                    acceptedAnswers: ["a"],
                    points: 1,
                  },
                  {
                    id: "507f1f77bcf86cd799439014",
                    questionNumber: 2,
                    prompt: "Q2",
                    acceptedAnswers: ["b"],
                    points: 1,
                  },
                ],
              },
            ],
          },
          {
            id: "507f1f77bcf86cd799439015",
            skill: "listening",
            part: 2,
            title: "Listening Part 2",
            questionGroups: [],
          },
        ],
      })
    )

    const { result } = renderHook(() => useExamBuilderState("exam-1"))

    act(() => {
      result.current.setActiveIndex(1)
    })

    const bankGroup: BankQuestionGroup = {
      id: "bg-listening-2",
      skill: "listening",
      part: 2,
      groupType: "note_completion",
      instructions: "Complete notes",
      config: {
        template: "Item [1] and [2]",
        templateDoc: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Item [1] and [2]" }] }],
        },
      },
      questions: [
        { id: "bq-1", prompt: "", acceptedAnswers: ["alpha"], points: 1 },
        { id: "bq-2", prompt: "", acceptedAnswers: ["beta"], points: 1 },
      ],
    }

    act(() => {
      result.current.addGroupsFromBank([bankGroup])
    })

    const part1 = result.current.exam?.sections[0]
    expect(part1?.id).toBe("507f1f77bcf86cd799439011")
    expect(part1?.questionGroups?.[0].id).toBe("507f1f77bcf86cd799439012")
    expect(part1?.questionGroups?.[0].questions.map((q) => q.id)).toEqual([
      "507f1f77bcf86cd799439013",
      "507f1f77bcf86cd799439014",
    ])

    const added = result.current.exam?.sections[1].questionGroups?.[0]
    expect(added?.questions.map((q) => q.questionNumber)).toEqual([3, 4])
    expect(added?.config.template).toBe("Item [3] and [4]")
    expect(
      (added?.config.templateDoc as { content: Array<{ content: Array<{ text: string }> }> })
        .content[0].content[0].text
    ).toBe("Item [3] and [4]")
  })

  it("preserves concurrent updates in the same tick across section-level mutations", () => {
    mockQueryData(
      makeDetail({
        title: "Initial Title",
        sections: [
          {
            id: "sec-1",
            skill: "reading",
            part: 1,
            title: "Reading Passage 1",
            passageText: "Text 1",
            questionGroups: [
              {
                id: "grp-1",
                groupType: "short_answer",
                instructions: "",
                config: {},
                questions: [
                  { id: "q-1", questionNumber: 1, prompt: "Q1", acceptedAnswers: ["a"], points: 1 },
                ],
              },
            ],
          },
          {
            id: "sec-2",
            skill: "reading",
            part: 2,
            title: "Reading Passage 2",
            passageText: "Text 2",
            questionGroups: [],
          },
        ],
      })
    )

    const { result } = renderHook(() => useExamBuilderState("exam-1"))

    act(() => {
      result.current.updateExam({ title: "Edited Title Must Survive" })
      result.current.performRemoveSection(1)
    })

    expect(result.current.exam?.title).toBe("Edited Title Must Survive")
    expect(result.current.exam?.sections).toHaveLength(1)

    act(() => {
      result.current.updateExam({ title: "Survives Add And Renumber" })
      result.current.addSection("reading")
      result.current.handleRenumberAll()
    })

    expect(result.current.exam?.title).toBe("Survives Add And Renumber")
    expect(result.current.exam?.sections).toHaveLength(2)
  })

  it("flushes synchronous latestRef updates when handleExplicitSave is called in the same tick", async () => {
    mockQueryData(makeDetail({ title: "Old Title" }))
    const { result } = renderHook(() => useExamBuilderState("exam-1"))

    await act(async () => {
      result.current.updateExam({ title: "New Immediate Title" })
      result.current.setOpenAtWithDirty("2026-11-26T08:00")
      result.current.setCloseAtWithDirty("2026-11-26T10:00")
      await result.current.handleExplicitSave()
    })

    expect(mockUpdateMutateAsync).toHaveBeenCalledTimes(1)
    expect(mockUpdateMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "New Immediate Title",
        openAt: new Date("2026-11-26T08:00").toISOString(),
        closeAt: new Date("2026-11-26T10:00").toISOString(),
      })
    )
  })
})

describe("ExamBuilderSidebar listening audio warning", () => {
  it("shows warning icon when listening section has only an image and hides it when audio is attached", () => {
    const baseExam: BuilderExam = {
      id: "exam-sidebar",
      title: "Listening Exam",
      durationMinutes: 30,
      status: "draft",
      kind: "mock",
      sections: [
        {
          id: "sec-l1",
          skill: "listening",
          part: 1,
          title: "Listening Part 1",
          mediaIds: ["img-1"],
          media: [{ id: "img-1", url: "https://cdn.example/map.png", type: "image" }],
          questionGroups: [
            {
              id: "grp-1",
              groupType: "short_answer",
              instructions: "",
              config: {},
              questions: [
                { id: "q-1", questionNumber: 1, prompt: "Q1", acceptedAnswers: ["yes"], points: 1 },
              ],
            },
          ],
        },
      ],
    }

    const commonProps = {
      examReadonly: false,
      activeIndex: 0,
      setActiveIndex: vi.fn(),
      onRenumberAll: vi.fn(),
      onAddSection: vi.fn(),
      onDuplicateSection: vi.fn(),
      onRequestRemoveSection: vi.fn(),
      onDragStart: vi.fn(),
      onDragEnd: vi.fn(),
      onDragOver: vi.fn(),
      onDragLeave: vi.fn(),
      onDropSection: vi.fn(),
      dropTarget: null,
      dragIndex: null,
      skillIcon: {
        listening: IconHeadphones,
        reading: IconBook,
        writing: IconPencil,
        speaking: IconMicrophone,
      },
      skillLabel: SKILL_LABEL,
      maxParts: MAX_PARTS,
      skillOrder: ["listening", "reading", "writing", "speaking"] as const,
    }

    const { container, rerender } = render(
      <TooltipProvider>
        <ExamBuilderSidebar
          {...commonProps}
          skillOrder={["listening", "reading", "writing", "speaking"]}
          exam={baseExam}
          grouped={[{ skill: "listening", sections: [{ section: baseExam.sections[0], index: 0 }] }]}
        />
      </TooltipProvider>
    )

    expect(container.querySelectorAll('[class*="text-[var(--warning)]"]')).toHaveLength(1)

    const examWithAudio: BuilderExam = {
      ...baseExam,
      sections: [
        {
          ...baseExam.sections[0],
          mediaIds: ["img-1", "aud-1"],
          media: [
            { id: "img-1", url: "https://cdn.example/map.png", type: "image" },
            { id: "aud-1", url: "https://cdn.example/part1.mp3", type: "audio" },
          ],
        },
      ],
    }

    rerender(
      <TooltipProvider>
        <ExamBuilderSidebar
          {...commonProps}
          skillOrder={["listening", "reading", "writing"]}
          exam={examWithAudio}
          grouped={[
            { skill: "listening", sections: [{ section: examWithAudio.sections[0], index: 0 }] },
          ]}
        />
      </TooltipProvider>
    )

    expect(container.querySelectorAll('[class*="text-[var(--warning)]"]')).toHaveLength(0)
  })
})
