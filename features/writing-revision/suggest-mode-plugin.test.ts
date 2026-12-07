import { Editor } from "@tiptap/core"
import StarterKit from "@tiptap/starter-kit"
import { TextSelection } from "@tiptap/pm/state"
import { afterEach, describe, expect, it } from "vitest"
import type { SuggestDoc, WritingSuggestion } from "@/lib/api/types"
import { createSuggestModeExtension } from "./extensions/suggest-mode-plugin"
import { SuggestionDelete, SuggestionInsert } from "./extensions/suggestion-marks"
import { acceptSuggestion, reopenSuggestion, rejectSuggestion } from "./lib/revision-commands"
import {
  createInitialSuggestDoc,
  extractDocSuggestionIds,
  stripInserted,
} from "./lib/strip-inserted"

function createTestEditor(initialText: string, initialMode: "suggest" | "edit" = "suggest") {
  let mode: "suggest" | "edit" = initialMode
  let suggestions: WritingSuggestion[] = []
  let now = 1_000_000
  let seq = 0

  const editor = new Editor({
    extensions: [
      StarterKit.configure({
        blockquote: false,
        bold: false,
        bulletList: false,
        code: false,
        codeBlock: false,
        dropcursor: false,
        gapcursor: false,
        heading: false,
        horizontalRule: false,
        italic: false,
        link: false,
        listItem: false,
        orderedList: false,
        strike: false,
        underline: false,
        undoRedo: false,
      }),
      SuggestionInsert,
      SuggestionDelete,
      createSuggestModeExtension({
        getMode: () => mode,
        getAuthor: () => ({ id: "teacher-1", role: "teacher", name: "Cô Lan" }),
        getSuggestions: () => suggestions,
        onSuggestionsChange: (updater) => {
          suggestions = updater(suggestions)
        },
        sidFactory: () => {
          seq += 1
          return `sg-${seq}`
        },
        nowFactory: () => now,
      }),
    ],
    content: createInitialSuggestDoc(initialText),
  })

  return {
    editor,
    setMode: (next: "suggest" | "edit") => {
      mode = next
    },
    advanceTime: (ms: number) => {
      now += ms
    },
    getSuggestions: () => suggestions,
    setSuggestions: (next: WritingSuggestion[]) => {
      suggestions = next
    },
  }
}

function collectMarks(docJson: SuggestDoc) {
  const inserts: Array<{ text: string; sid: string }> = []
  const deletes: Array<{ text: string; sid: string }> = []
  for (const p of docJson.content ?? []) {
    for (const child of p.content ?? []) {
      if (child.type !== "text") continue
      for (const mark of child.marks ?? []) {
        if (mark.type === "suggestionInsert") {
          inserts.push({ text: child.text, sid: mark.attrs.sid })
        } else if (mark.type === "suggestionDelete") {
          deletes.push({ text: child.text, sid: mark.attrs.sid })
        }
      }
    }
  }
  return { inserts, deletes }
}

describe("suggest-mode-plugin with real TipTap Editor", () => {
  const editors: Editor[] = []

  afterEach(() => {
    while (editors.length > 0) {
      editors.pop()?.destroy()
    }
  })

  it("marks typed text with suggestionInsert and merges consecutive typing within 3s under one sid", () => {
    const baseText = "She goes home."
    const ctx = createTestEditor(baseText, "suggest")
    editors.push(ctx.editor)

    // Place caret after "She " (pos = 5)
    ctx.editor.commands.insertContentAt(5, "often ")
    ctx.advanceTime(500)
    // Typing immediately after "often " (pos = 11) within 3s should reuse sg-1
    ctx.editor.commands.insertContentAt(11, "usually ")
    // Typing after > 3s creates a new sid
    ctx.advanceTime(4000)
    ctx.editor.commands.insertContentAt(19, "always ")

    const json = ctx.editor.getJSON() as SuggestDoc
    expect(stripInserted(json)).toBe(baseText)

    const { inserts } = collectMarks(json)
    expect(inserts).toEqual([
      { text: "often usually ", sid: "sg-1" },
      { text: "always ", sid: "sg-2" },
    ])
    expect(ctx.getSuggestions().map((s) => ({ sid: s.sid, kind: s.kind, status: s.status }))).toEqual([
      { sid: "sg-1", kind: "insert", status: "pending" },
      { sid: "sg-2", kind: "insert", status: "pending" },
    ])
    expect(extractDocSuggestionIds(json)).toEqual(["sg-1", "sg-2"])
  })

  it("does not merge typing within 3s into an already accepted or rejected suggestion", () => {
    const baseText = "She goes home."
    const ctx = createTestEditor(baseText, "suggest")
    editors.push(ctx.editor)

    ctx.editor.commands.insertContentAt(5, "often ")
    expect(ctx.getSuggestions()).toHaveLength(1)
    expect(ctx.getSuggestions()[0]).toMatchObject({ sid: "sg-1", status: "pending" })

    // Accept sg-1 before 3s elapses
    ctx.setSuggestions(
      acceptSuggestion(ctx.getSuggestions(), "sg-1", { id: "teacher-1", role: "teacher" })
    )
    ctx.advanceTime(500)
    // Typing right at endPos (pos 11) within 3s must start a new pending suggestion sg-2
    ctx.editor.commands.insertContentAt(11, "usually ")

    const json = ctx.editor.getJSON() as SuggestDoc
    expect(stripInserted(json)).toBe(baseText)
    expect(collectMarks(json).inserts).toEqual([
      { text: "often ", sid: "sg-1" },
      { text: "usually ", sid: "sg-2" },
    ])
    expect(ctx.getSuggestions().map((s) => ({ sid: s.sid, status: s.status }))).toEqual([
      { sid: "sg-1", status: "accepted" },
      { sid: "sg-2", status: "pending" },
    ])
  })

  it("converts base-text deletion into suggestionDelete without removing base characters", () => {
    const baseText = "She go to school."
    const ctx = createTestEditor(baseText, "suggest")
    editors.push(ctx.editor)

    // Delete "go" at [5, 7) (inside paragraph starting at 1 -> "She " is 1..5, "go" is 5..7)
    ctx.editor.view.dispatch(ctx.editor.state.tr.delete(5, 7))

    const json = ctx.editor.getJSON() as SuggestDoc
    expect(stripInserted(json)).toBe(baseText)

    const { deletes, inserts } = collectMarks(json)
    expect(inserts).toEqual([])
    expect(deletes).toEqual([{ text: "go", sid: "sg-1" }])
    expect(ctx.getSuggestions()[0]).toMatchObject({
      sid: "sg-1",
      kind: "delete",
      status: "pending",
    })
  })

  it("turns selection replacement into a single replace sid with suggestionDelete + suggestionInsert", () => {
    const baseText = "She go to school."
    const ctx = createTestEditor(baseText, "suggest")
    editors.push(ctx.editor)

    // Replace "go" [5, 7) with "goes"
    ctx.editor.view.dispatch(ctx.editor.state.tr.insertText("goes", 5, 7))

    const json = ctx.editor.getJSON() as SuggestDoc
    expect(stripInserted(json)).toBe(baseText)

    const { deletes, inserts } = collectMarks(json)
    expect(deletes).toEqual([{ text: "go", sid: "sg-1" }])
    expect(inserts).toEqual([{ text: "goes", sid: "sg-1" }])
    expect(ctx.getSuggestions()).toHaveLength(1)
    expect(ctx.getSuggestions()[0]).toMatchObject({
      sid: "sg-1",
      kind: "replace",
      status: "pending",
    })
  })

  it("does not merge post-replace typing if > 3s elapses or the replace suggestion was already accepted", () => {
    const baseText = "Education play a vital role."
    const ctx = createTestEditor(baseText, "suggest")
    editors.push(ctx.editor)

    // Replace "play" [11, 15) with "p"
    ctx.editor.view.dispatch(
      ctx.editor.state.tr.setSelection(TextSelection.create(ctx.editor.state.doc, 11, 15))
    )
    ctx.editor.view.dispatch(ctx.editor.state.tr.insertText("p", 11, 15))
    expect(ctx.getSuggestions()).toHaveLength(1)

    // Accept sg-1 immediately, then type "l" within 3s -> must start sg-2
    ctx.setSuggestions(
      acceptSuggestion(ctx.getSuggestions(), "sg-1", { id: "teacher-1", role: "teacher" })
    )
    ctx.advanceTime(100)
    const { from, to } = ctx.editor.state.selection
    ctx.editor.view.dispatch(ctx.editor.state.tr.insertText("l", from, to))

    // Wait > 3s, then type "a" -> must start sg-3
    ctx.advanceTime(4000)
    const sel2 = ctx.editor.state.selection
    ctx.editor.view.dispatch(ctx.editor.state.tr.insertText("a", sel2.from, sel2.to))

    const json = ctx.editor.getJSON() as SuggestDoc
    expect(stripInserted(json)).toBe(baseText)
    expect(collectMarks(json).inserts).toEqual([
      { text: "p", sid: "sg-1" },
      { text: "l", sid: "sg-2" },
      { text: "a", sid: "sg-3" },
    ])
    expect(ctx.getSuggestions().map((s) => ({ sid: s.sid, kind: s.kind, status: s.status }))).toEqual([
      { sid: "sg-1", kind: "replace", status: "accepted" },
      { sid: "sg-2", kind: "insert", status: "pending" },
      { sid: "sg-3", kind: "insert", status: "pending" },
    ])
  })

  it("merges consecutive keystrokes after replacing a base-text selection within 3s into a single replace suggestion", () => {
    const baseText = "Education play a vital role."
    const ctx = createTestEditor(baseText, "suggest")
    editors.push(ctx.editor)

    // Select "play" at [11, 15) and type "plays" one character at a time (like Playwright keyboard.type)
    ctx.editor.view.dispatch(
      ctx.editor.state.tr.setSelection(TextSelection.create(ctx.editor.state.doc, 11, 15))
    )
    for (const ch of ["p", "l", "a", "y", "s"]) {
      const { from, to } = ctx.editor.state.selection
      ctx.editor.view.dispatch(ctx.editor.state.tr.insertText(ch, from, to))
      ctx.advanceTime(50)
    }

    const json = ctx.editor.getJSON() as SuggestDoc
    expect(stripInserted(json)).toBe(baseText)

    const { deletes, inserts } = collectMarks(json)
    expect(deletes).toEqual([{ text: "play", sid: "sg-1" }])
    expect(inserts).toEqual([{ text: "plays", sid: "sg-1" }])
    expect(ctx.getSuggestions()).toHaveLength(1)
    expect(ctx.getSuggestions()[0]).toMatchObject({
      sid: "sg-1",
      kind: "replace",
      status: "pending",
    })
  })

  it("does not merge post-replace typing if > 3s elapses or the replace suggestion was already accepted", () => {
    const baseText = "Education play a vital role."
    const ctx = createTestEditor(baseText, "suggest")
    editors.push(ctx.editor)

    // Replace "play" [11, 15) with "p"
    ctx.editor.view.dispatch(
      ctx.editor.state.tr.setSelection(TextSelection.create(ctx.editor.state.doc, 11, 15))
    )
    ctx.editor.view.dispatch(ctx.editor.state.tr.insertText("p", 11, 15))
    expect(ctx.getSuggestions()).toHaveLength(1)

    // Accept sg-1 immediately, then type "l" within 3s -> must start sg-2
    ctx.setSuggestions(
      acceptSuggestion(ctx.getSuggestions(), "sg-1", { id: "teacher-1", role: "teacher" })
    )
    ctx.advanceTime(100)
    const { from, to } = ctx.editor.state.selection
    ctx.editor.view.dispatch(ctx.editor.state.tr.insertText("l", from, to))

    // Wait > 3s, then type "a" -> must start sg-3
    ctx.advanceTime(4000)
    const sel2 = ctx.editor.state.selection
    ctx.editor.view.dispatch(ctx.editor.state.tr.insertText("a", sel2.from, sel2.to))

    const json = ctx.editor.getJSON() as SuggestDoc
    expect(stripInserted(json)).toBe(baseText)
    expect(collectMarks(json).inserts).toEqual([
      { text: "p", sid: "sg-1" },
      { text: "l", sid: "sg-2" },
      { text: "a", sid: "sg-3" },
    ])
    expect(ctx.getSuggestions().map((s) => ({ sid: s.sid, kind: s.kind, status: s.status }))).toEqual([
      { sid: "sg-1", kind: "replace", status: "accepted" },
      { sid: "sg-2", kind: "insert", status: "pending" },
      { sid: "sg-3", kind: "insert", status: "pending" },
    ])
  })

  it("truly deletes pending suggestionInsert text and cleans up orphaned suggestion metadata", () => {
    const baseText = "She goes home."
    const ctx = createTestEditor(baseText, "suggest")
    editors.push(ctx.editor)

    ctx.editor.commands.insertContentAt(5, "quickly ")
    expect(ctx.getSuggestions()).toHaveLength(1)

    // Delete "quickly " [5, 13)
    ctx.editor.view.dispatch(ctx.editor.state.tr.delete(5, 13))

    const json = ctx.editor.getJSON() as SuggestDoc
    expect(stripInserted(json)).toBe(baseText)
    expect(collectMarks(json).inserts).toEqual([])
    expect(ctx.getSuggestions()).toEqual([])
    expect(extractDocSuggestionIds(json)).toEqual([])
  })

  it("creates immediately accepted suggestions in edit mode while preserving baseText invariant", () => {
    const baseText = "She go home."
    const ctx = createTestEditor(baseText, "edit")
    editors.push(ctx.editor)

    ctx.editor.view.dispatch(ctx.editor.state.tr.insertText("goes", 5, 7))

    const json = ctx.editor.getJSON() as SuggestDoc
    expect(stripInserted(json)).toBe(baseText)
    expect(ctx.getSuggestions()[0]).toMatchObject({
      sid: "sg-1",
      kind: "replace",
      status: "accepted",
    })
  })

  it("blocks structural paragraph split so stripInserted === baseText cannot be broken", () => {
    const baseText = "Paragraph one."
    const ctx = createTestEditor(baseText, "suggest")
    editors.push(ctx.editor)

    const tr = ctx.editor.state.tr.split(5)
    ctx.editor.view.dispatch(tr)

    expect(stripInserted(ctx.editor.getJSON())).toBe(baseText)
  })

  it("supports acceptSuggestion, rejectSuggestion, reopenSuggestion commands cleanly", () => {
    const suggestions: WritingSuggestion[] = [
      {
        sid: "sg-1",
        kind: "insert",
        authorId: "t1",
        authorRole: "teacher",
        authorName: "Cô Lan",
        status: "pending",
        createdAt: "2026-12-07T00:00:00.000Z",
      },
    ]

    const accepted = acceptSuggestion(suggestions, "sg-1", {
      id: "t1",
      role: "teacher",
    })
    expect(accepted[0].status).toBe("accepted")
    expect(accepted[0].resolvedRole).toBe("teacher")

    const reopened = reopenSuggestion(accepted, "sg-1")
    expect(reopened[0].status).toBe("pending")
    expect(reopened[0].resolvedBy).toBeUndefined()

    const rejected = rejectSuggestion(reopened, "sg-1", {
      id: "stu-1",
      role: "student",
    })
    expect(rejected[0].status).toBe("rejected")
    expect(rejected[0].resolvedRole).toBe("student")

    // Verify TextSelection import doesn't go unused if needed
    expect(TextSelection).toBeDefined()
  })
})
