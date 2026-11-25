import * as React from "react"
import { act, fireEvent, render, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { RichTextEditor } from "@/features/rich-text/editor"
import { richDocToPlainText } from "@/features/rich-text/plain-text"
import type { QuestionItem, RichDoc } from "@/lib/api/types"
import type { GroupConfig } from "./group-config-types"
import { useCompletionTemplateSync } from "./use-completion-template-sync"

vi.mock("sonner", () => ({
  toast: {
    info: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}))

function makeQuestion(num: number, acceptedAnswers: string[] = []): QuestionItem {
  return {
    id: `q-${num}`,
    questionNumber: num,
    prompt: "",
    acceptedAnswers,
    points: 1,
  }
}

const ZERO_RECT = {
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  width: 0,
  height: 0,
  x: 0,
  y: 0,
  toJSON: () => ({}),
} as DOMRect

if (typeof Range !== "undefined") {
  if (!Range.prototype.getClientRects) {
    Range.prototype.getClientRects = () =>
      Object.assign([], { item: () => null }) as unknown as DOMRectList
  }
  if (!Range.prototype.getBoundingClientRect) {
    Range.prototype.getBoundingClientRect = () => ZERO_RECT
  }
}
if (typeof Element !== "undefined" && !Element.prototype.getClientRects) {
  Element.prototype.getClientRects = () =>
    Object.assign([], { item: () => null }) as unknown as DOMRectList
}

describe("useCompletionTemplateSync", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("heals missing blanks on initial open (addOnly) without dropping existing questions", () => {
    const onUpdateGroup = vi.fn()
    const existing = [makeQuestion(1, ["tea"])]

    renderHook(() =>
      useCompletionTemplateSync({
        groupId: "grp-1",
        groupType: "summary_completion",
        config: { template: "First [1] and second [2]" },
        questions: existing,
        useRichTemplateEditor: false,
        onUpdateGroup,
      })
    )

    act(() => {
      vi.advanceTimersByTime(10)
    })

    expect(onUpdateGroup).toHaveBeenCalledTimes(1)
    const patch = onUpdateGroup.mock.calls[0][0] as { questions: QuestionItem[] }
    expect(patch.questions).toHaveLength(2)
    expect(patch.questions[0]).toBe(existing[0])
    expect(patch.questions[1].questionNumber).toBe(2)
  })

  it("rapid double-click handleInsertBlank produces consecutive [1] [2] instead of [1] [1]", () => {
    const onUpdateGroup = vi.fn()

    const { result } = renderHook(() =>
      useCompletionTemplateSync({
        groupId: "grp-dbl",
        groupType: "note_completion",
        config: { template: "" },
        questions: [],
        useRichTemplateEditor: false,
        onUpdateGroup,
      })
    )

    act(() => {
      result.current.handleInsertBlank()
      result.current.handleInsertBlank()
    })

    expect(onUpdateGroup).toHaveBeenCalledTimes(2)
    const firstPatch = onUpdateGroup.mock.calls[0][0] as {
      config: GroupConfig
      questions: QuestionItem[]
    }
    const secondPatch = onUpdateGroup.mock.calls[1][0] as {
      config: GroupConfig
      questions: QuestionItem[]
    }
    expect(firstPatch.config.template).toBe("[1]")
    expect(firstPatch.questions.map((q) => q.questionNumber)).toEqual([1])
    expect(secondPatch.config.template).toBe("[1] [2]")
    expect(secondPatch.questions.map((q) => q.questionNumber)).toEqual([1, 2])
  })

  it("debounced sync skips partial template `[1` and compacts `[1] [3]` to `[1] [2]` on complete edit", () => {
    const onUpdateGroup = vi.fn()
    const initialQuestions = [
      makeQuestion(1, ["alpha"]),
      makeQuestion(2, ["beta"]),
      makeQuestion(3, ["gamma"]),
    ]

    const { rerender } = renderHook(
      ({ template, questions }: { template: string; questions: QuestionItem[] }) =>
        useCompletionTemplateSync({
          groupId: "grp-sync",
          groupType: "summary_completion",
          config: { template },
          questions,
          useRichTemplateEditor: false,
          onUpdateGroup,
        }),
      {
        initialProps: {
          template: "A [1] B [2] C [3]",
          questions: initialQuestions,
        },
      }
    )

    // Partial edit should be skipped completely
    rerender({
      template: "A [1] B [",
      questions: initialQuestions,
    })
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(onUpdateGroup).not.toHaveBeenCalled()

    // Complete edit removing [2] -> [1] [3] should compact to [1] [2]
    rerender({
      template: "A [1] C [3]",
      questions: initialQuestions,
    })
    act(() => {
      vi.advanceTimersByTime(450)
    })

    expect(onUpdateGroup).toHaveBeenCalledTimes(1)
    const patch = onUpdateGroup.mock.calls[0][0] as {
      config: GroupConfig
      questions: QuestionItem[]
    }
    expect(patch.config.template).toBe("A [1] C [2]")
    expect(patch.questions.map((q) => q.questionNumber)).toEqual([1, 2])
    expect(patch.questions.map((q) => q.acceptedAnswers)).toEqual([
      ["alpha"],
      ["gamma"],
    ])
  })

  it("handleRemoveBlankQuestion removes blank from both template and templateDoc and compacts remaining rows", () => {
    const onUpdateGroup = vi.fn()
    const q1 = makeQuestion(1, ["one"])
    const q2 = makeQuestion(2, ["two"])
    const q3 = makeQuestion(3, ["three"])
    const templateDoc: RichDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Start [1] mid [2] end [3]" }],
        },
      ],
    }

    const { result } = renderHook(() =>
      useCompletionTemplateSync({
        groupId: "grp-rm",
        groupType: "summary_completion",
        config: {
          template: "Start [1] mid [2] end [3]",
          templateDoc,
        },
        questions: [q1, q2, q3],
        useRichTemplateEditor: false,
        onUpdateGroup,
      })
    )

    act(() => {
      result.current.handleRemoveBlankQuestion(q2)
    })

    expect(onUpdateGroup).toHaveBeenCalledTimes(1)
    const patch = onUpdateGroup.mock.calls[0][0] as {
      config: GroupConfig
      questions: QuestionItem[]
    }
    expect(patch.config.template).toBe("Start [1] mid  end [2]")
    expect(patch.config.templateDoc?.content?.[0].content?.[0].text).toBe(
      "Start [1] mid  end [2]"
    )
    expect(patch.questions.map((q) => q.questionNumber)).toEqual([1, 2])
    expect(patch.questions.map((q) => q.acceptedAnswers)).toEqual([
      ["one"],
      ["three"],
    ])
  })

  it("reconciles deleted blank and compacts numbering when handleInsertBlank runs before 400ms debounce", () => {
    const q1 = makeQuestion(1, ["a"])
    const q2 = makeQuestion(2, ["b"])
    const q3 = makeQuestion(3, ["c"])

    const { result } = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2] C [3]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
        q3,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-del-insert",
        groupType: "summary_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    // Teacher deletes [2] manually
    act(() => {
      result.current.setConfig({ template: "A [1] C [3]" })
    })

    // Before 400ms debounce fires (at 100ms), teacher clicks "+ Chèn ô trống"
    act(() => {
      vi.advanceTimersByTime(100)
      result.current.sync.handleInsertBlank()
    })

    // Advance past 400ms debounce
    act(() => {
      vi.advanceTimersByTime(600)
    })

    expect(result.current.config.template).toBe("A [1] C [2] [3]")
    expect(result.current.questions.map((q) => q.questionNumber)).toEqual([
      1, 2, 3,
    ])
    expect(result.current.questions.map((q) => q.acceptedAnswers)).toEqual([
      ["a"],
      ["c"],
      [],
    ])
  })

  it("preserves pasted Word template text when handleInsertBlank runs immediately before commit", () => {
    const onUpdateGroup = vi.fn()

    const { result } = renderHook(() =>
      useCompletionTemplateSync({
        groupId: "grp-paste-insert",
        groupType: "note_completion",
        config: { template: "Intro " },
        questions: [],
        useRichTemplateEditor: false,
        onUpdateGroup,
      })
    )

    const mockTextarea = {
      selectionStart: 6,
      selectionEnd: 6,
    } as unknown as HTMLTextAreaElement

    const pasteEvent = {
      currentTarget: mockTextarea,
      preventDefault: vi.fn(),
      clipboardData: {
        items: [],
        getData: (type: string) =>
          type === "text/html" ? "<p><strong>Key fact</strong></p>" : "",
      },
    } as unknown as React.ClipboardEvent<HTMLTextAreaElement>

    act(() => {
      result.current.handleTemplatePaste(pasteEvent)
      result.current.handleInsertBlank()
    })

    expect(pasteEvent.preventDefault).toHaveBeenCalled()
    expect(onUpdateGroup).toHaveBeenCalledTimes(2)
    const lastPatch = onUpdateGroup.mock.calls[1][0] as {
      config: GroupConfig
      questions: QuestionItem[]
    }
    expect(lastPatch.config.template).toBe("Intro **Key fact** [1]")
    expect(lastPatch.questions.map((q) => q.questionNumber)).toEqual([1])
  })

  it("retains pendingUpdateRef across unrelated prop rerenders before parent commits group changes", () => {
    const onUpdateGroup1 = vi.fn()
    const onUpdateGroup2 = vi.fn()
    const initialConfig: GroupConfig = { template: "" }
    const initialQuestions: QuestionItem[] = []

    const { result, rerender } = renderHook(
      ({ onUpdateGroup }: { onUpdateGroup: (p: Record<string, unknown>) => void }) =>
        useCompletionTemplateSync({
          groupId: "grp-pending-rerender",
          groupType: "note_completion",
          config: initialConfig,
          questions: initialQuestions,
          useRichTemplateEditor: false,
          onUpdateGroup,
        }),
      { initialProps: { onUpdateGroup: onUpdateGroup1 } }
    )

    act(() => {
      result.current.handleInsertBlank()
    })

    // Unrelated rerender (only callback identity changed; template & questions unchanged)
    rerender({ onUpdateGroup: onUpdateGroup2 })

    act(() => {
      result.current.handleInsertBlank()
    })

    expect(onUpdateGroup1).toHaveBeenCalledTimes(1)
    expect(onUpdateGroup2).toHaveBeenCalledTimes(1)
    const secondPatch = onUpdateGroup2.mock.calls[0][0] as {
      config: GroupConfig
      questions: QuestionItem[]
    }
    expect(secondPatch.config.template).toBe("[1] [2]")
    expect(secondPatch.questions.map((q) => q.questionNumber)).toEqual([1, 2])
  })

  it("TipTap RichTextEditor: deleting [2] + rapid double-click handleInsertBlank preserves mid-doc caret, q3 answers, and stays stable past debounce/blur", () => {
    const q1 = makeQuestion(1, ["a"])
    const q2 = makeQuestion(2, ["b"])
    const q3 = makeQuestion(3, ["c"])
    const onExternalUpdate = vi.fn()

    let latestState: {
      config: GroupConfig
      questions: QuestionItem[]
      sync: ReturnType<typeof useCompletionTemplateSync>
    } | null = null

    function RichTextHarness() {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2] C [3]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
        q3,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-tiptap-dbl",
        groupType: "summary_completion",
        config,
        questions,
        useRichTemplateEditor: true,
        onUpdateGroup: (patch) => {
          onExternalUpdate(patch)
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      latestState = { config, questions, sync }

      return (
        <RichTextEditor
          value={sync.templateDocValue}
          legacyText={sync.templateValue}
          onEditorReady={(editor) => {
            sync.templateEditorRef.current = editor
          }}
          onChange={(doc, plainText) =>
            setConfig((prev) => ({
              ...prev,
              templateDoc: doc,
              template: plainText,
            }))
          }
        />
      )
    }

    const { container } = render(<RichTextHarness />)
    const editor = latestState!.sync.templateEditorRef.current
    expect(editor).not.toBeNull()

    // Delete [2] directly inside TipTap and place caret mid-doc right after "A [1] "
    act(() => {
      editor!.commands.setContent("<p>A [1] C [3]</p>")
      editor!.commands.setTextSelection(7)
    })

    onExternalUpdate.mockClear()

    // Rapid double-click handleInsertBlank synchronously before parent commit
    act(() => {
      latestState!.sync.handleInsertBlank()
      latestState!.sync.handleInsertBlank()
    })

    expect(latestState!.config.template).toBe("A [1] [3][4]C [2]")
    expect(richDocToPlainText(editor!.getJSON() as RichDoc)).toBe(
      "A [1] [3][4]C [2]"
    )
    // Mid-doc caret preserved right after [4], before "C [2]" (7 + 3 + 3 = 13)
    expect(editor!.state.selection.from).toBe(13)
    expect(latestState!.questions.map((q) => q.questionNumber)).toEqual([
      1, 2, 3, 4,
    ])
    expect(latestState!.questions.map((q) => q.acceptedAnswers)).toEqual([
      ["a"],
      ["c"],
      [],
      [],
    ])

    const callsBeforeTimers = onExternalUpdate.mock.calls.length

    // Advance past RichTextEditor 300ms debounce + hook 400ms debounce + blur
    act(() => {
      vi.advanceTimersByTime(800)
      const proseMirror = container.querySelector(".ProseMirror")
      if (proseMirror) fireEvent.blur(proseMirror)
      vi.advanceTimersByTime(500)
    })

    expect(onExternalUpdate.mock.calls.length).toBe(callsBeforeTimers)
    expect(latestState!.config.template).toBe("A [1] [3][4]C [2]")
    expect(latestState!.questions.map((q) => q.questionNumber)).toEqual([
      1, 2, 3, 4,
    ])
    expect(latestState!.questions.map((q) => q.acceptedAnswers)).toEqual([
      ["a"],
      ["c"],
      [],
      [],
    ])
  })

  it("TipTap RichTextEditor: handleRemoveBlankQuestion(q2) followed immediately by handleInsertBlank() before commit does not resurrect [2]", () => {
    const q1 = makeQuestion(1, ["a"])
    const q2 = makeQuestion(2, ["b"])
    const q3 = makeQuestion(3, ["c"])

    let latestState: {
      config: GroupConfig
      questions: QuestionItem[]
      sync: ReturnType<typeof useCompletionTemplateSync>
    } | null = null

    function RichTextRemoveHarness() {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2] C [3]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
        q3,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-tiptap-rm",
        groupType: "summary_completion",
        config,
        questions,
        useRichTemplateEditor: true,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      latestState = { config, questions, sync }

      return (
        <RichTextEditor
          value={sync.templateDocValue}
          legacyText={sync.templateValue}
          onEditorReady={(editor) => {
            sync.templateEditorRef.current = editor
          }}
          onChange={(doc, plainText) =>
            setConfig((prev) => ({
              ...prev,
              templateDoc: doc,
              template: plainText,
            }))
          }
        />
      )
    }

    render(<RichTextRemoveHarness />)
    const editor = latestState!.sync.templateEditorRef.current
    expect(editor).not.toBeNull()

    // Put cursor at end of doc, remove q2, and immediately insert blank before parent commit
    act(() => {
      editor!.commands.setTextSelection(editor!.state.doc.content.size)
      latestState!.sync.handleRemoveBlankQuestion(q2)
      latestState!.sync.handleInsertBlank()
    })

    act(() => {
      vi.advanceTimersByTime(800)
    })

    expect(latestState!.config.template).toBe("A [1] B  C [2][3]")
    expect(richDocToPlainText(editor!.getJSON() as RichDoc)).toBe(
      "A [1] B  C [2][3]"
    )
    expect(latestState!.questions.map((q) => q.questionNumber)).toEqual([
      1, 2, 3,
    ])
    expect(latestState!.questions.map((q) => q.acceptedAnswers)).toEqual([
      ["a"],
      ["c"],
      [],
    ])
  })

  it("clearing template to empty string then calling handleInsertBlank produces [3] with questions=[3] (no [5] / [3,4,5])", () => {
    const q1 = makeQuestion(1, ["a"])
    const q2 = makeQuestion(2, ["b"])

    const { result } = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-empty-insert",
        groupType: "note_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    act(() => {
      result.current.setConfig({ template: "" })
    })

    act(() => {
      vi.advanceTimersByTime(100)
      result.current.sync.handleInsertBlank()
    })

    act(() => {
      vi.advanceTimersByTime(600)
    })

    expect(result.current.config.template).toBe("[3]")
    expect(result.current.questions.map((q) => q.questionNumber)).toEqual([3])
  })

  it("blankless template 'A B' after 500ms (>400ms) + handleInsertBlank produces 'A B [3]' with questions=[3]", () => {
    const q1 = makeQuestion(1, ["a"])
    const q2 = makeQuestion(2, ["b"])

    const { result } = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-blankless-500ms",
        groupType: "note_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    act(() => {
      result.current.setConfig({ template: "A B" })
    })

    act(() => {
      vi.advanceTimersByTime(500)
    })

    act(() => {
      result.current.sync.handleInsertBlank()
    })

    act(() => {
      vi.advanceTimersByTime(600)
    })

    expect(result.current.config.template).toBe("A B [3]")
    expect(result.current.questions.map((q) => q.questionNumber)).toEqual([3])
  })

  it("partial template 'A [1' + handleInsertBlank (single & double-click) keeps [3] unshifted and preserves answers, then closing ']' compacts cleanly", () => {
    const q1 = makeQuestion(1, ["a"])
    const q2 = makeQuestion(2, ["b"])

    const { result } = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-partial-insert",
        groupType: "summary_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    act(() => {
      result.current.setConfig({ template: "A [1" })
    })

    act(() => {
      vi.advanceTimersByTime(100)
      result.current.sync.handleInsertBlank()
      result.current.sync.handleInsertBlank()
    })

    expect(result.current.config.template).toBe("A [1 [3] [4]")
    expect(result.current.questions.map((q) => q.questionNumber)).toEqual([
      1, 2, 3, 4,
    ])
    expect(result.current.questions.map((q) => q.acceptedAnswers)).toEqual([
      ["a"],
      ["b"],
      [],
      [],
    ])

    // Closing the unclosed bracket and letting 400ms debounce fire compacts cleanly
    act(() => {
      result.current.setConfig({ template: "A [1] [3] [4]" })
    })

    act(() => {
      vi.advanceTimersByTime(450)
    })

    expect(result.current.config.template).toBe("A [1] [2] [3]")
    expect(result.current.questions.map((q) => q.questionNumber)).toEqual([
      1, 2, 3,
    ])
    expect(result.current.questions.map((q) => q.acceptedAnswers)).toEqual([
      ["a"],
      [],
      [],
    ])
  })

  it("partial template 'A [1' + handleInsertBlank -> handleRemoveBlankQuestion(q1) does not shift [3] to [4]", () => {
    const q1 = makeQuestion(1, ["a"])
    const q2 = makeQuestion(2, ["b"])

    const { result } = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-partial-rm",
        groupType: "note_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    act(() => {
      result.current.setConfig({ template: "A [1" })
    })

    act(() => {
      result.current.sync.handleInsertBlank()
    })

    expect(result.current.config.template).toBe("A [1 [3]")

    act(() => {
      result.current.sync.handleRemoveBlankQuestion(q1)
    })

    expect(result.current.config.template).toBe("A [1 [3]")
    expect(result.current.questions.map((q) => q.questionNumber)).toEqual([
      2, 3,
    ])
  })

  it("handleInsertTableTemplate handles deleted [2] (100ms), empty '', and partial 'A [1' cleanly", () => {
    // 7a. Deleted [2] at 100ms -> compacts q3->2 and table blanks [3..8]
    const deletedCase = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2] C [3]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        makeQuestion(1, ["a"]),
        makeQuestion(2, ["b"]),
        makeQuestion(3, ["c"]),
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-tbl-del",
        groupType: "table_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    act(() => {
      deletedCase.result.current.setConfig({ template: "A [1] C [3]" })
    })
    act(() => {
      vi.advanceTimersByTime(100)
      deletedCase.result.current.sync.handleInsertTableTemplate()
    })
    act(() => {
      vi.advanceTimersByTime(600)
    })

    expect(deletedCase.result.current.config.template).toContain("A [1] C [2]")
    expect(deletedCase.result.current.config.template).toContain("[8]")
    expect(deletedCase.result.current.config.template).not.toContain("[9]")
    expect(
      deletedCase.result.current.questions.map((q) => q.questionNumber)
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(deletedCase.result.current.questions[1].acceptedAnswers).toEqual([
      "c",
    ])

    // 7b. Empty '' -> table blanks [3..8], questions=[3..8]
    const emptyCase = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        makeQuestion(1, ["a"]),
        makeQuestion(2, ["b"]),
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-tbl-empty",
        groupType: "table_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    act(() => {
      emptyCase.result.current.setConfig({ template: "" })
    })
    act(() => {
      vi.advanceTimersByTime(100)
      emptyCase.result.current.sync.handleInsertTableTemplate()
    })
    act(() => {
      vi.advanceTimersByTime(600)
    })

    expect(emptyCase.result.current.config.template).toContain("[3]")
    expect(emptyCase.result.current.config.template).toContain("[8]")
    expect(emptyCase.result.current.config.template).not.toContain("[9]")
    expect(
      emptyCase.result.current.questions.map((q) => q.questionNumber)
    ).toEqual([3, 4, 5, 6, 7, 8])

    // 7c. Partial 'A [1' -> table blanks stay [3..8] (not [5..10]), q1/q2 preserved
    const partialCase = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        makeQuestion(1, ["a"]),
        makeQuestion(2, ["b"]),
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-tbl-partial",
        groupType: "table_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    act(() => {
      partialCase.result.current.setConfig({ template: "A [1" })
    })
    act(() => {
      partialCase.result.current.sync.handleInsertTableTemplate()
    })

    expect(partialCase.result.current.config.template).toContain("[3]")
    expect(partialCase.result.current.config.template).toContain("[8]")
    expect(partialCase.result.current.config.template).not.toContain("[9]")
    expect(
      partialCase.result.current.questions.map((q) => q.questionNumber)
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(partialCase.result.current.questions[0].acceptedAnswers).toEqual([
      "a",
    ])
    expect(partialCase.result.current.questions[1].acceptedAnswers).toEqual([
      "b",
    ])
  })

  it("heal-on-open setTimeout(0) does not overwrite a synchronous handleInsertBlank", () => {
    const onUpdateGroup = vi.fn()
    const existing = [makeQuestion(1, ["tea"])]

    const { result } = renderHook(() =>
      useCompletionTemplateSync({
        groupId: "grp-heal-race",
        groupType: "summary_completion",
        config: { template: "First [1] and second [2]" },
        questions: existing,
        useRichTemplateEditor: false,
        onUpdateGroup,
      })
    )

    // Synchronous insert before setTimeout(0) fires
    act(() => {
      result.current.handleInsertBlank()
      vi.advanceTimersByTime(10)
    })

    expect(onUpdateGroup).toHaveBeenCalledTimes(1)
    const patch = onUpdateGroup.mock.calls[0][0] as {
      config: GroupConfig
      questions: QuestionItem[]
    }
    expect(patch.config.template).toBe("First [1] and second [2] [3]")
    expect(patch.questions.map((q) => q.questionNumber)).toEqual([1, 2, 3])
  })

  it("D3 (Textarea): manual delete [2] + handleRemoveBlankQuestion(q1) within 400ms leaves zero ghost q2 past 1000ms and on subsequent handleInsertBlank", () => {
    const q1 = makeQuestion(1, ["a"])
    const q2 = makeQuestion(2, ["b"])
    const q3 = makeQuestion(3, ["c"])

    const waitCase = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2] C [3]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
        q3,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-d3-wait",
        groupType: "summary_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    act(() => {
      waitCase.result.current.setConfig({ template: "A [1] C [3]" })
    })
    act(() => {
      vi.advanceTimersByTime(100)
      waitCase.result.current.sync.handleRemoveBlankQuestion(q1)
    })
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(waitCase.result.current.config.template).toBe("A  C [3]")
    expect(
      waitCase.result.current.questions.map((q) => q.questionNumber)
    ).toEqual([3])
    expect(
      waitCase.result.current.questions.map((q) => q.acceptedAnswers)
    ).toEqual([["c"]])

    const insertCase = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2] C [3]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
        q3,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-d3-insert",
        groupType: "summary_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    act(() => {
      insertCase.result.current.setConfig({ template: "A [1] C [3]" })
    })
    act(() => {
      vi.advanceTimersByTime(100)
      insertCase.result.current.sync.handleRemoveBlankQuestion(q1)
      insertCase.result.current.sync.handleInsertBlank()
    })
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(insertCase.result.current.config.template).toBe("A  C [3] [4]")
    expect(
      insertCase.result.current.questions.map((q) => q.questionNumber)
    ).toEqual([3, 4])
    expect(
      insertCase.result.current.questions.map((q) => q.acceptedAnswers)
    ).toEqual([["c"], []])
  })

  it("5B (TipTap RichTextEditor): manual delete [2] + handleRemoveBlankQuestion(q1) within 400ms leaves zero ghost q2 past 1000ms and after handleInsertBlank", () => {
    const q1 = makeQuestion(1, ["a"])
    const q2 = makeQuestion(2, ["b"])
    const q3 = makeQuestion(3, ["c"])

    let latestWaitState: {
      config: GroupConfig
      questions: QuestionItem[]
      sync: ReturnType<typeof useCompletionTemplateSync>
    } | null = null

    function RichTextWaitHarness() {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2] C [3]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
        q3,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-5b-wait",
        groupType: "summary_completion",
        config,
        questions,
        useRichTemplateEditor: true,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      latestWaitState = { config, questions, sync }

      return (
        <RichTextEditor
          value={sync.templateDocValue}
          legacyText={sync.templateValue}
          onEditorReady={(editor) => {
            sync.templateEditorRef.current = editor
          }}
          onChange={(doc, plainText) =>
            setConfig((prev) => ({
              ...prev,
              templateDoc: doc,
              template: plainText,
            }))
          }
        />
      )
    }

    render(<RichTextWaitHarness />)
    const waitEditor = latestWaitState!.sync.templateEditorRef.current
    expect(waitEditor).not.toBeNull()

    act(() => {
      waitEditor!.commands.setContent("<p>A [1] C [3]</p>")
      vi.advanceTimersByTime(100)
      latestWaitState!.sync.handleRemoveBlankQuestion(q1)
    })
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(latestWaitState!.config.template).toBe("A  C [3]")
    expect(richDocToPlainText(waitEditor!.getJSON() as RichDoc)).toBe("A  C [3]")
    expect(latestWaitState!.questions.map((q) => q.questionNumber)).toEqual([3])
    expect(latestWaitState!.questions.map((q) => q.acceptedAnswers)).toEqual([
      ["c"],
    ])

    let latestInsertState: {
      config: GroupConfig
      questions: QuestionItem[]
      sync: ReturnType<typeof useCompletionTemplateSync>
    } | null = null

    function RichTextInsertHarness() {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2] C [3]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
        q3,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-5b-insert",
        groupType: "summary_completion",
        config,
        questions,
        useRichTemplateEditor: true,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      latestInsertState = { config, questions, sync }

      return (
        <RichTextEditor
          value={sync.templateDocValue}
          legacyText={sync.templateValue}
          onEditorReady={(editor) => {
            sync.templateEditorRef.current = editor
          }}
          onChange={(doc, plainText) =>
            setConfig((prev) => ({
              ...prev,
              templateDoc: doc,
              template: plainText,
            }))
          }
        />
      )
    }

    render(<RichTextInsertHarness />)
    const insertEditor = latestInsertState!.sync.templateEditorRef.current
    expect(insertEditor).not.toBeNull()

    act(() => {
      insertEditor!.commands.setContent("<p>A [1] C [3]</p>")
      insertEditor!.commands.setTextSelection(insertEditor!.state.doc.content.size)
      vi.advanceTimersByTime(100)
      latestInsertState!.sync.handleRemoveBlankQuestion(q1)
      latestInsertState!.sync.handleInsertBlank()
    })
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(latestInsertState!.config.template).toBe("A  C [3][4]")
    expect(richDocToPlainText(insertEditor!.getJSON() as RichDoc)).toBe(
      "A  C [3][4]"
    )
    expect(latestInsertState!.questions.map((q) => q.questionNumber)).toEqual([
      3, 4,
    ])
    expect(latestInsertState!.questions.map((q) => q.acceptedAnswers)).toEqual([
      ["c"],
      [],
    ])
  })

  it("4B: typing 'A [1 [3] text' after handleInsertBlank on partial 'A [1' does not wipe q1/q2 before closing ']'", () => {
    const q1 = makeQuestion(1, ["a"])
    const q2 = makeQuestion(2, ["b"])

    const bracketCase = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-4b-bracket",
        groupType: "summary_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    act(() => {
      bracketCase.result.current.setConfig({ template: "A [1" })
    })
    act(() => {
      bracketCase.result.current.sync.handleInsertBlank()
    })
    expect(bracketCase.result.current.config.template).toBe("A [1 [3]")

    act(() => {
      bracketCase.result.current.setConfig({ template: "A [1 [3] text" })
    })
    act(() => {
      vi.advanceTimersByTime(450)
    })

    // Must NOT wipe q1/q2 while [1 is still unclosed
    expect(
      bracketCase.result.current.questions.map((q) => q.questionNumber)
    ).toEqual([1, 2, 3])
    expect(
      bracketCase.result.current.questions.map((q) => q.acceptedAnswers)
    ).toEqual([["a"], ["b"], []])

    // Closing [1] runs 400ms reconcile + compaction cleanly
    act(() => {
      bracketCase.result.current.setConfig({ template: "A [1] [3] text" })
    })
    act(() => {
      vi.advanceTimersByTime(450)
    })

    expect(bracketCase.result.current.config.template).toBe("A [1] [2] text")
    expect(
      bracketCase.result.current.questions.map((q) => q.questionNumber)
    ).toEqual([1, 2])
    expect(
      bracketCase.result.current.questions.map((q) => q.acceptedAnswers)
    ).toEqual([["a"], []])

    // Verify unclosed {{q1 followed by [3] text behaves identically
    const braceCase = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A {{q1}} B [2]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-4b-brace",
        groupType: "summary_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    act(() => {
      braceCase.result.current.setConfig({ template: "A {{q1" })
    })
    act(() => {
      braceCase.result.current.sync.handleInsertBlank()
    })
    act(() => {
      braceCase.result.current.setConfig({ template: "A {{q1 [3] text" })
    })
    act(() => {
      vi.advanceTimersByTime(450)
    })

    expect(
      braceCase.result.current.questions.map((q) => q.acceptedAnswers)
    ).toEqual([["a"], ["b"], []])

    act(() => {
      braceCase.result.current.setConfig({ template: "A {{q1}} [3] text" })
    })
    act(() => {
      vi.advanceTimersByTime(450)
    })

    expect(braceCase.result.current.config.template).toBe("A {{q1}} [2] text")
    expect(
      braceCase.result.current.questions.map((q) => q.questionNumber)
    ).toEqual([1, 2])
    expect(
      braceCase.result.current.questions.map((q) => q.acceptedAnswers)
    ).toEqual([["a"], []])
  })

  it("D4: heal-on-open setTimeout(0) reads latest questions prop so synchronous question updates are not overwritten", () => {
    const onUpdateGroup = vi.fn()
    const initialQuestions = [makeQuestion(1, ["tea"])]
    const updatedQuestions = [makeQuestion(1, ["coffee"])]

    const { rerender } = renderHook(
      ({ questions }: { questions: QuestionItem[] }) =>
        useCompletionTemplateSync({
          groupId: "grp-d4-stale",
          groupType: "summary_completion",
          config: { template: "First [1] and second [2]" },
          questions,
          useRichTemplateEditor: false,
          onUpdateGroup,
        }),
      { initialProps: { questions: initialQuestions } }
    )

    // Synchronous questions update before setTimeout(0) fires
    rerender({ questions: updatedQuestions })

    act(() => {
      vi.advanceTimersByTime(10)
    })

    expect(onUpdateGroup).toHaveBeenCalledTimes(1)
    const patch = onUpdateGroup.mock.calls[0][0] as {
      questions: QuestionItem[]
    }
    expect(patch.questions.map((q) => q.questionNumber)).toEqual([1, 2])
    expect(patch.questions[0].acceptedAnswers).toEqual(["coffee"])
    expect(patch.questions[1].acceptedAnswers).toEqual([])
  })

  it("0-remaining-blank (Textarea): manual delete [2] + handleRemoveBlankQuestion(q1) within 400ms clears questions=[] past 1000ms and resets next handleInsertBlank to [1]", () => {
    const q1 = makeQuestion(1, ["a"])
    const q2 = makeQuestion(2, ["b"])

    const { result } = renderHook(() => {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-zero-textarea",
        groupType: "summary_completion",
        config,
        questions,
        useRichTemplateEditor: false,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      return { sync, config, questions, setConfig }
    })

    act(() => {
      result.current.setConfig({ template: "A [1] " })
    })
    act(() => {
      vi.advanceTimersByTime(100)
      result.current.sync.handleRemoveBlankQuestion(q1)
    })
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(result.current.config.template).toBe("A  ")
    expect(result.current.questions).toEqual([])

    act(() => {
      result.current.sync.handleInsertBlank()
    })

    expect(result.current.config.template).toBe("A  [1]")
    expect(result.current.questions.map((q) => q.questionNumber)).toEqual([1])
  })

  it("0-remaining-blank (TipTap RichTextEditor): manual delete [2] + handleRemoveBlankQuestion(q1) within 400ms clears questions=[] past 1000ms and resets next handleInsertBlank to [1]", () => {
    const q1 = makeQuestion(1, ["a"])
    const q2 = makeQuestion(2, ["b"])

    let latestState: {
      config: GroupConfig
      questions: QuestionItem[]
      sync: ReturnType<typeof useCompletionTemplateSync>
    } | null = null

    function RichTextZeroBlankHarness() {
      const [config, setConfig] = React.useState<GroupConfig>({
        template: "A [1] B [2]",
      })
      const [questions, setQuestions] = React.useState<QuestionItem[]>([
        q1,
        q2,
      ])
      const sync = useCompletionTemplateSync({
        groupId: "grp-zero-tiptap",
        groupType: "summary_completion",
        config,
        questions,
        useRichTemplateEditor: true,
        onUpdateGroup: (patch) => {
          if (patch.config) setConfig(patch.config as GroupConfig)
          if (patch.questions) setQuestions(patch.questions as QuestionItem[])
        },
      })
      latestState = { config, questions, sync }

      return (
        <RichTextEditor
          value={sync.templateDocValue}
          legacyText={sync.templateValue}
          onEditorReady={(editor) => {
            sync.templateEditorRef.current = editor
          }}
          onChange={(doc, plainText) =>
            setConfig((prev) => ({
              ...prev,
              templateDoc: doc,
              template: plainText,
            }))
          }
        />
      )
    }

    render(<RichTextZeroBlankHarness />)
    const editor = latestState!.sync.templateEditorRef.current
    expect(editor).not.toBeNull()

    act(() => {
      editor!.commands.setContent("<p>A [1]</p>")
      vi.advanceTimersByTime(100)
      latestState!.sync.handleRemoveBlankQuestion(q1)
    })
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(latestState!.questions).toEqual([])

    act(() => {
      latestState!.sync.handleInsertBlank()
    })

    expect(latestState!.questions.map((q) => q.questionNumber)).toEqual([1])
    expect(richDocToPlainText(editor!.getJSON() as RichDoc)).toContain("[1]")
  })
})
