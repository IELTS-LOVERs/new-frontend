import { Extension } from "@tiptap/core"
import StarterKit from "@tiptap/starter-kit"
import type { Mark, Node as PmNode } from "@tiptap/pm/model"
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state"
import { Mapping, ReplaceStep } from "@tiptap/pm/transform"
import { Decoration, DecorationSet } from "@tiptap/pm/view"
import type { WritingSuggestion } from "@/lib/api/types"
import { SuggestionDelete, SuggestionInsert } from "./suggestion-marks"

export const SUGGEST_MODE_PLUGIN_KEY = new PluginKey("suggestMode")
export const SUGGEST_BYPASS_META = "suggestModeBypass"
export const SUGGEST_DECORATION_REFRESH_META = "suggestModeRefreshDecorations"

export type SuggestEditorMode = "suggest" | "edit"

export interface SuggestAuthorInfo {
  id: string
  role: "teacher" | "admin"
  name: string
}

export interface SuggestModeExtensionOptions {
  getMode: () => SuggestEditorMode
  getAuthor: () => SuggestAuthorInfo
  getSuggestions: () => WritingSuggestion[]
  getFocusedSid?: () => string | null
  onSuggestionsChange: (
    updater: (prev: WritingSuggestion[]) => WritingSuggestion[]
  ) => void
  sidFactory?: () => string
  nowFactory?: () => number
}

interface StructureSignature {
  paragraphs: number
  hardBreaks: number
  hasDisallowedNode: boolean
}

function getStructureSignature(doc: PmNode): StructureSignature {
  let paragraphs = 0
  let hardBreaks = 0
  let hasDisallowedNode = false

  doc.descendants((node) => {
    if (node.type.name === "paragraph") {
      paragraphs += 1
    } else if (node.type.name === "hardBreak") {
      hardBreaks += 1
    } else if (node.type.name !== "text") {
      hasDisallowedNode = true
    }
  })

  return { paragraphs, hardBreaks, hasDisallowedNode }
}

function defaultSidFactory(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `sg-${crypto.randomUUID().slice(0, 8)}`
  }
  return `sg-${Math.random().toString(36).slice(2, 10)}`
}

interface DeletedChunk {
  kind: "pendingInsert" | "alreadyDeleted" | "protected" | "baseText"
  text: string
  marks: readonly Mark[]
  sid?: string
}

function collectDeletedChunks(
  doc: PmNode,
  from: number,
  to: number,
  suggestionsBySid: Map<string, WritingSuggestion>
): DeletedChunk[] {
  const chunks: DeletedChunk[] = []

  doc.nodesBetween(from, to, (node, pos) => {
    if (!node.isText) return true
    const text = node.text ?? ""
    const start = Math.max(from, pos)
    const end = Math.min(to, pos + text.length)
    if (start >= end) return false

    const sliceText = text.slice(start - pos, end - pos)
    const insertMark = node.marks.find((m) => m.type.name === "suggestionInsert")
    const deleteMark = node.marks.find((m) => m.type.name === "suggestionDelete")

    if (insertMark) {
      const sid = typeof insertMark.attrs?.sid === "string" ? insertMark.attrs.sid : undefined
      const meta = sid ? suggestionsBySid.get(sid) : undefined
      if (!meta || meta.status === "pending") {
        chunks.push({ kind: "pendingInsert", text: sliceText, marks: node.marks, sid })
      } else {
        chunks.push({ kind: "protected", text: sliceText, marks: node.marks, sid })
      }
    } else if (deleteMark) {
      const sid = typeof deleteMark.attrs?.sid === "string" ? deleteMark.attrs.sid : undefined
      chunks.push({ kind: "alreadyDeleted", text: sliceText, marks: node.marks, sid })
    } else {
      chunks.push({ kind: "baseText", text: sliceText, marks: node.marks })
    }

    return false
  })

  return chunks
}

function collectDocMarkSummary(doc: PmNode): {
  allSids: Set<string>
  insertSids: Set<string>
  deleteSids: Set<string>
} {
  const allSids = new Set<string>()
  const insertSids = new Set<string>()
  const deleteSids = new Set<string>()

  doc.descendants((node) => {
    if (!node.isText) return
    for (const mark of node.marks) {
      const sid = typeof mark.attrs?.sid === "string" ? mark.attrs.sid : ""
      if (!sid) continue
      if (mark.type.name === "suggestionInsert") {
        allSids.add(sid)
        insertSids.add(sid)
      } else if (mark.type.name === "suggestionDelete") {
        allSids.add(sid)
        deleteSids.add(sid)
      }
    }
  })

  return { allSids, insertSids, deleteSids }
}

export interface SuggestModeStorage {
  mode?: SuggestEditorMode
  author?: SuggestAuthorInfo
  suggestions?: WritingSuggestion[]
  focusedSid?: string | null
  onSuggestionsChange?: (
    updater: (prev: WritingSuggestion[]) => WritingSuggestion[]
  ) => void
}

export function createSuggestModeExtension(options: SuggestModeExtensionOptions) {
  return Extension.create<Record<string, never>, SuggestModeStorage>({
    name: "suggestModePlugin",

    addStorage() {
      return {}
    },

    addProseMirrorPlugins() {
      const sidFactory = options.sidFactory ?? defaultSidFactory
      const nowFactory = options.nowFactory ?? Date.now
      const storage = this.storage
      let lastInsert: {
        sid: string
        endPos: number
        timestamp: number
        mode: SuggestEditorMode
      } | null = null

      return [
        new Plugin({
          key: SUGGEST_MODE_PLUGIN_KEY,

          filterTransaction(tr, state) {
            if (tr.getMeta(SUGGEST_BYPASS_META)) {
              return true
            }
            if (!tr.docChanged) {
              return true
            }
            const beforeSig = getStructureSignature(state.doc)
            const afterSig = getStructureSignature(tr.doc)
            if (afterSig.hasDisallowedNode) {
              return false
            }
            if (
              beforeSig.paragraphs !== afterSig.paragraphs ||
              beforeSig.hardBreaks !== afterSig.hardBreaks
            ) {
              return false
            }
            return true
          },

          appendTransaction(transactions, oldState, newState) {
            const userTxs = transactions.filter(
              (tr) => tr.docChanged && !tr.getMeta(SUGGEST_BYPASS_META)
            )
            if (userTxs.length === 0) {
              return null
            }

            const insertMarkType = newState.schema.marks.suggestionInsert
            const deleteMarkType = newState.schema.marks.suggestionDelete
            if (!insertMarkType || !deleteMarkType) {
              return null
            }

            const mode = storage.mode ?? options.getMode()
            const author = storage.author ?? options.getAuthor()
            const now = nowFactory()
            const nowIso = new Date(now).toISOString()

            const currentSuggestions = [
              ...(storage.suggestions ?? options.getSuggestions()),
            ]
            const suggestionsBySid = new Map(currentSuggestions.map((s) => [s.sid, s]))
            let suggestionsChanged = false

            const nextTr = newState.tr.setMeta(SUGGEST_BYPASS_META, true)

            // Flatten all steps across user transactions with their pre-step doc and post-step mapping to nextTr.doc
            interface StepRecord {
              step: ReplaceStep
              docBefore: PmNode
              afterMapping: Mapping
            }
            const records: StepRecord[] = []
            const allStepMaps: Array<ReturnType<ReplaceStep["getMap"]>> = []

            for (const tr of userTxs) {
              for (let sIdx = 0; sIdx < tr.steps.length; sIdx += 1) {
                const step = tr.steps[sIdx]
                if (step instanceof ReplaceStep) {
                  const map = step.getMap()
                  allStepMaps.push(map)
                  records.push({
                    step,
                    docBefore: tr.docs[sIdx],
                    afterMapping: new Mapping(),
                  })
                } else {
                  allStepMaps.push(step.getMap())
                }
              }
            }

            if (records.length === 0) {
              return null
            }

            // Build afterMapping for each record from subsequent step maps
            let mapCursor = 0
            for (const tr of userTxs) {
              for (let sIdx = 0; sIdx < tr.steps.length; sIdx += 1) {
                const step = tr.steps[sIdx]
                if (step instanceof ReplaceStep) {
                  const rec = records.find((r) => r.step === step)
                  if (rec) {
                    for (let m = mapCursor + 1; m < allStepMaps.length; m += 1) {
                      rec.afterMapping.appendMap(allStepMaps[m])
                    }
                  }
                }
                mapCursor += 1
              }
            }

            let touchedDoc = false

            for (const rec of records) {
              const { step, docBefore } = rec
              const stepMap = step.getMap()
              const stepAfterFrom = stepMap.map(step.from, -1)
              const stepAfterTo = stepMap.map(step.to, 1)

              const mappedFrom = nextTr.mapping.map(
                rec.afterMapping.map(stepAfterFrom, -1),
                -1
              )
              const mappedTo = nextTr.mapping.map(
                rec.afterMapping.map(stepAfterTo, 1),
                1
              )

              const insertedText = nextTr.doc.textBetween(mappedFrom, mappedTo, "\n")

              if (step.from === step.to && insertedText.length > 0) {
                // Pure insert
                const expectedStatus = mode === "edit" ? "accepted" : "pending"
                const prevSuggestion = lastInsert
                  ? suggestionsBySid.get(lastInsert.sid)
                  : undefined
                const canMerge =
                  lastInsert !== null &&
                  now - lastInsert.timestamp <= 3000 &&
                  lastInsert.mode === mode &&
                  step.from === lastInsert.endPos &&
                  prevSuggestion !== undefined &&
                  prevSuggestion.status === expectedStatus

                let sid: string
                if (canMerge && lastInsert) {
                  sid = lastInsert.sid
                  lastInsert = {
                    sid,
                    endPos: step.from + insertedText.length,
                    timestamp: now,
                    mode,
                  }
                } else {
                  sid = sidFactory()
                  const created: WritingSuggestion = {
                    sid,
                    kind: "insert",
                    authorId: author.id,
                    authorRole: author.role,
                    authorName: author.name,
                    status: mode === "edit" ? "accepted" : "pending",
                    createdAt: nowIso,
                  }
                  currentSuggestions.push(created)
                  suggestionsBySid.set(sid, created)
                  suggestionsChanged = true
                  lastInsert = {
                    sid,
                    endPos: step.from + insertedText.length,
                    timestamp: now,
                    mode,
                  }
                }

                nextTr.removeMark(mappedFrom, mappedTo, deleteMarkType)
                nextTr.addMark(mappedFrom, mappedTo, insertMarkType.create({ sid }))
                touchedDoc = true
                continue
              }

              if (step.from < step.to) {
                lastInsert = null
                const chunks = collectDeletedChunks(
                  docBefore,
                  step.from,
                  step.to,
                  suggestionsBySid
                )
                const hasBaseDelete = chunks.some((c) => c.kind === "baseText")
                const hasProtected = chunks.some(
                  (c) => c.kind === "alreadyDeleted" || c.kind === "protected"
                )

                if (hasBaseDelete) {
                  const sid = sidFactory()
                  const kind = insertedText.length > 0 ? "replace" : "delete"
                  const created: WritingSuggestion = {
                    sid,
                    kind,
                    authorId: author.id,
                    authorRole: author.role,
                    authorName: author.name,
                    status: mode === "edit" ? "accepted" : "pending",
                    createdAt: nowIso,
                  }
                  currentSuggestions.push(created)
                  suggestionsBySid.set(sid, created)
                  suggestionsChanged = true

                  const nodes: PmNode[] = []
                  let restoredLen = 0
                  for (const chunk of chunks) {
                    if (chunk.kind === "pendingInsert") continue
                    if (chunk.kind === "baseText") {
                      nodes.push(
                        newState.schema.text(chunk.text, [deleteMarkType.create({ sid })])
                      )
                      restoredLen += chunk.text.length
                    } else {
                      nodes.push(newState.schema.text(chunk.text, chunk.marks))
                      restoredLen += chunk.text.length
                    }
                  }

                  if (insertedText.length > 0) {
                    nodes.push(
                      newState.schema.text(insertedText, [insertMarkType.create({ sid })])
                    )
                  }

                  nextTr.replaceWith(mappedFrom, mappedTo, nodes)
                  const isForwardDelete =
                    insertedText.length === 0 &&
                    oldState.selection.empty &&
                    oldState.selection.from === step.from
                  const nextCaret =
                    insertedText.length > 0
                      ? mappedFrom + restoredLen + insertedText.length
                      : isForwardDelete
                        ? mappedFrom + restoredLen
                        : mappedFrom
                  nextTr.setSelection(TextSelection.create(nextTr.doc, nextCaret))
                  lastInsert =
                    insertedText.length > 0
                      ? { sid, endPos: nextCaret, timestamp: now, mode }
                      : null
                  touchedDoc = true
                } else if (hasProtected) {
                  const nodes: PmNode[] = []
                  let restoredLen = 0
                  for (const chunk of chunks) {
                    if (chunk.kind === "pendingInsert") continue
                    nodes.push(newState.schema.text(chunk.text, chunk.marks))
                    restoredLen += chunk.text.length
                  }
                  let insertedSid: string | null = null
                  if (insertedText.length > 0) {
                    const sid = sidFactory()
                    insertedSid = sid
                    const created: WritingSuggestion = {
                      sid,
                      kind: "insert",
                      authorId: author.id,
                      authorRole: author.role,
                      authorName: author.name,
                      status: mode === "edit" ? "accepted" : "pending",
                      createdAt: nowIso,
                    }
                    currentSuggestions.push(created)
                    suggestionsBySid.set(sid, created)
                    suggestionsChanged = true
                    nodes.push(
                      newState.schema.text(insertedText, [insertMarkType.create({ sid })])
                    )
                  }
                  nextTr.replaceWith(mappedFrom, mappedTo, nodes)
                  const nextCaret =
                    insertedText.length > 0
                      ? mappedFrom + restoredLen + insertedText.length
                      : oldState.selection.empty && oldState.selection.from === step.from
                        ? mappedFrom + restoredLen
                        : mappedFrom
                  nextTr.setSelection(TextSelection.create(nextTr.doc, nextCaret))
                  lastInsert =
                    insertedSid !== null
                      ? { sid: insertedSid, endPos: nextCaret, timestamp: now, mode }
                      : null
                  touchedDoc = true
                } else if (insertedText.length > 0) {
                  // Only pendingInsert was replaced with new text
                  const pendingSids = [
                    ...new Set(chunks.map((c) => c.sid).filter((s): s is string => Boolean(s))),
                  ]
                  let sid: string
                  if (pendingSids.length === 1 && suggestionsBySid.has(pendingSids[0])) {
                    sid = pendingSids[0]
                  } else {
                    sid = sidFactory()
                    const created: WritingSuggestion = {
                      sid,
                      kind: "insert",
                      authorId: author.id,
                      authorRole: author.role,
                      authorName: author.name,
                      status: mode === "edit" ? "accepted" : "pending",
                      createdAt: nowIso,
                    }
                    currentSuggestions.push(created)
                    suggestionsBySid.set(sid, created)
                    suggestionsChanged = true
                  }
                  nextTr.removeMark(mappedFrom, mappedTo, deleteMarkType)
                  nextTr.addMark(mappedFrom, mappedTo, insertMarkType.create({ sid }))
                  lastInsert = { sid, endPos: mappedTo, timestamp: now, mode }
                  touchedDoc = true
                } else {
                  // Pure deletion of pendingInsert — let deletion stand; check orphan metadata below
                  touchedDoc = true
                }
              }
            }

            // Reconcile suggestions[] with remaining marks in nextTr.doc
            const { allSids, insertSids, deleteSids } = collectDocMarkSummary(nextTr.doc)
            const reconciled: WritingSuggestion[] = []
            for (const s of currentSuggestions) {
              if (!allSids.has(s.sid)) {
                suggestionsChanged = true
                continue
              }
              if (s.kind === "replace" && !insertSids.has(s.sid) && deleteSids.has(s.sid)) {
                reconciled.push({ ...s, kind: "delete" })
                suggestionsChanged = true
              } else if (s.kind === "replace" && insertSids.has(s.sid) && !deleteSids.has(s.sid)) {
                reconciled.push({ ...s, kind: "insert" })
                suggestionsChanged = true
              } else {
                reconciled.push(s)
              }
            }

            if (suggestionsChanged) {
              if (storage.suggestions !== undefined) {
                storage.suggestions = reconciled
              }
              ;(storage.onSuggestionsChange ?? options.onSuggestionsChange)(
                () => reconciled
              )
            }

            return touchedDoc ? nextTr : null
          },

          props: {
            decorations(state) {
              const suggestions = storage.suggestions ?? options.getSuggestions()
              const focusedSid =
                storage.focusedSid !== undefined
                  ? storage.focusedSid
                  : (options.getFocusedSid?.() ?? null)
              const statusBySid = new Map(suggestions.map((s) => [s.sid, s.status]))
              const decorations: Decoration[] = []

              state.doc.descendants((node, pos) => {
                if (!node.isText) return
                for (const mark of node.marks) {
                  if (
                    mark.type.name !== "suggestionInsert" &&
                    mark.type.name !== "suggestionDelete"
                  ) {
                    continue
                  }
                  const sid =
                    typeof mark.attrs?.sid === "string" ? mark.attrs.sid : ""
                  if (!sid) continue
                  const status = statusBySid.get(sid) ?? "pending"
                  const isFocused = focusedSid === sid
                  const classes = [
                    `sg-status-${status}`,
                    isFocused ? "sg-focused" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")

                  decorations.push(
                    Decoration.inline(pos, pos + node.nodeSize, {
                      class: classes,
                      "data-status": status,
                      ...(isFocused ? { "data-focused": "true" } : {}),
                    })
                  )
                }
              })

              return DecorationSet.create(state.doc, decorations)
            },
          },
        }),
      ]
    },
  })
}

export function createSuggestEditorExtensions(options: SuggestModeExtensionOptions) {
  return [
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
    createSuggestModeExtension(options),
  ]
}
