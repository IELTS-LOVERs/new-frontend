"use client"

import * as React from "react"
import { toast } from "sonner"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  SuggestDoc,
  WritingRevision,
  WritingSuggestion,
} from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"
import type {
  SuggestAuthorInfo,
  SuggestEditorMode,
} from "../extensions/suggest-mode-plugin"
import {
  acceptAllPendingSuggestions,
  acceptSuggestion,
  rejectAllPendingSuggestions,
  rejectSuggestion,
  reopenSuggestion,
  updateSuggestionComment,
} from "../lib/revision-commands"
import {
  createInitialSuggestDoc,
  type RevisionViewMode,
} from "../lib/strip-inserted"
import {
  useResolveWritingSuggestionMutation,
  useUpdateWritingRevisionMutation,
  useWritingRevisionsQuery,
} from "./use-revision"

const AUTOSAVE_DELAY_MS = 2000

export interface UseWritingRevisionControllerOptions {
  attemptId: string
  task: 1 | 2
  role: "teacher" | "student"
  initialRevision?: WritingRevision | null
  fallbackStudentContent?: string
  readOnly?: boolean
  enabled?: boolean
  onRevisionUpdated?: (revision: WritingRevision) => void
}

export interface WritingRevisionController {
  attemptId: string
  task: 1 | 2
  role: "teacher" | "student"
  readOnly: boolean
  author: SuggestAuthorInfo
  mode: SuggestEditorMode
  setMode: (mode: SuggestEditorMode) => void
  viewMode: RevisionViewMode
  setViewMode: (viewMode: RevisionViewMode) => void
  focusedSid: string | null
  setFocusedSid: (sid: string | null) => void
  resolvingSid: string | null
  conflictOpen: boolean
  setConflictOpen: (open: boolean) => void
  docJson: SuggestDoc
  suggestions: WritingSuggestion[]
  version: number
  publishedToStudent: boolean
  isDirty: boolean
  isSaving: boolean
  fallbackText: string
  saveRevision: (override?: {
    docJson?: SuggestDoc
    suggestions?: WritingSuggestion[]
    publishedToStudent?: boolean
  }) => Promise<WritingRevision | null>
  flushRevision: () => Promise<boolean>
  handleDocChange: (nextDoc: SuggestDoc, nextSuggestions: WritingSuggestion[]) => void
  handleResolve: (sid: string, action: "accept" | "reject" | "reopen") => Promise<void>
  handleBulkResolve: (action: "accept" | "reject") => Promise<void>
  handleUpdateComment: (sid: string, comment: string) => void
  handleTogglePublish: () => Promise<void>
  handleReloadAfterConflict: () => Promise<void>
}

export function useWritingRevisionController({
  attemptId,
  task,
  role,
  initialRevision = null,
  fallbackStudentContent = "",
  readOnly = false,
  enabled = true,
  onRevisionUpdated,
}: UseWritingRevisionControllerOptions): WritingRevisionController {
  const user = useAuthStore((s) => s.user)
  const revisionsQuery = useWritingRevisionsQuery(
    attemptId,
    enabled && Boolean(attemptId)
  )
  const updateMutation = useUpdateWritingRevisionMutation(attemptId)
  const resolveMutation = useResolveWritingSuggestionMutation(attemptId)

  const serverRevision = React.useMemo(() => {
    const fromQuery =
      task === 1 ? revisionsQuery.data?.task1 : revisionsQuery.data?.task2
    return fromQuery ?? initialRevision ?? null
  }, [revisionsQuery.data, initialRevision, task])

  const [mode, setMode] = React.useState<SuggestEditorMode>("suggest")
  const [viewMode, setViewMode] = React.useState<RevisionViewMode>("markup")
  const [focusedSid, setFocusedSid] = React.useState<string | null>(null)
  const [resolvingSid, setResolvingSid] = React.useState<string | null>(null)
  const [conflictOpen, setConflictOpen] = React.useState(false)

  const [docJson, setDocJson] = React.useState<SuggestDoc>(
    () => serverRevision?.docJson ?? createInitialSuggestDoc(fallbackStudentContent)
  )
  const [suggestions, setSuggestions] = React.useState<WritingSuggestion[]>(
    () => serverRevision?.suggestions ?? []
  )
  const [version, setVersion] = React.useState<number>(
    () => serverRevision?.version ?? 0
  )
  const [publishedToStudent, setPublishedToStudent] = React.useState<boolean>(
    () => Boolean(serverRevision?.publishedToStudent)
  )
  const [isDirty, setIsDirty] = React.useState(false)

  const inFlight = React.useRef<Promise<WritingRevision | null> | null>(null)
  const dirtyRef = React.useRef(isDirty)
  const docJsonRef = React.useRef(docJson)
  const suggestionsRef = React.useRef(suggestions)
  React.useEffect(() => {
    dirtyRef.current = isDirty
  }, [isDirty])
  React.useEffect(() => {
    docJsonRef.current = docJson
  }, [docJson])
  React.useEffect(() => {
    suggestionsRef.current = suggestions
  }, [suggestions])

  const lastServerVersionRef = React.useRef<number>(serverRevision?.version ?? 0)
  const lastServerUpdatedRef = React.useRef<string>(serverRevision?.updatedAt ?? "")
  const autosaveTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    if (!serverRevision) return
    const nextUpdated = serverRevision.updatedAt ?? ""
    const versionChanged = serverRevision.version !== lastServerVersionRef.current
    const updatedChanged = nextUpdated !== lastServerUpdatedRef.current
    if (serverRevision.version < lastServerVersionRef.current || inFlight.current) return
    if (dirtyRef.current) {
      if (versionChanged || updatedChanged) setConflictOpen(true)
      return
    }
    if (versionChanged || updatedChanged || docJsonRef.current !== serverRevision.docJson) {
      const nextSuggestions = serverRevision.suggestions ?? []
      docJsonRef.current = serverRevision.docJson
      suggestionsRef.current = nextSuggestions
      dirtyRef.current = false
      setDocJson(serverRevision.docJson)
      setSuggestions(nextSuggestions)
      setVersion(serverRevision.version)
      setPublishedToStudent(Boolean(serverRevision.publishedToStudent))
      setIsDirty(false)
      lastServerVersionRef.current = serverRevision.version
      lastServerUpdatedRef.current = nextUpdated
    }
  }, [serverRevision, version, updateMutation.isPending])

  const author = React.useMemo<SuggestAuthorInfo>(
    () => ({
      id: user?.id ?? "teacher-local",
      role: user?.role === "admin" ? "admin" : "teacher",
      name: user?.fullName?.trim() || "Giáo viên",
    }),
    [user]
  )

  const persistRevision = React.useCallback(
    async (override?: {
      docJson?: SuggestDoc
      suggestions?: WritingSuggestion[]
      publishedToStudent?: boolean
    }): Promise<WritingRevision | null> => {
      if (role !== "teacher" || readOnly) return null
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current)
        autosaveTimerRef.current = null
      }
      const nextDoc = override?.docJson ?? docJsonRef.current
      const nextSuggestions = override?.suggestions ?? suggestionsRef.current
      const nextPublished =
        override?.publishedToStudent !== undefined
          ? override.publishedToStudent
          : publishedToStudent

      try {
        const saved = await updateMutation.mutateAsync({
          task,
          payload: {
            docJson: nextDoc,
            suggestions: nextSuggestions,
            baseVersion: lastServerVersionRef.current,
            publishedToStudent: nextPublished,
          },
        })
        lastServerVersionRef.current = saved.version
        lastServerUpdatedRef.current = saved.updatedAt ?? ""
        const savedSuggestions = saved.suggestions ?? []
        setVersion(saved.version)
        if (docJsonRef.current === nextDoc && suggestionsRef.current === nextSuggestions) {
          docJsonRef.current = saved.docJson
          suggestionsRef.current = savedSuggestions
          dirtyRef.current = false
          setDocJson(saved.docJson)
          setSuggestions(savedSuggestions)
          setIsDirty(false)
        }
        setPublishedToStudent(Boolean(saved.publishedToStudent))
        onRevisionUpdated?.(saved)
        return saved
      } catch (err) {
        if (err instanceof ApiError && err.code === "REVISION_CONFLICT") {
          setConflictOpen(true)
          return null
        }
        toast.error(formatApiError(err, "Không thể lưu bài sửa."))
        return null
      }
    },
    [
      role,
      readOnly,
      publishedToStudent,
      updateMutation,
      task,
      onRevisionUpdated,
    ]
  )

  const saveRevision = React.useCallback<WritingRevisionController["saveRevision"]>(async (override) => {
    if (conflictOpen) return null
    while (inFlight.current) {
      const saved = await inFlight.current
      if (!saved || (!dirtyRef.current && !override)) return saved
    }
    const saving = persistRevision(override).finally(() => { inFlight.current = null })
    inFlight.current = saving
    return saving
  }, [conflictOpen, persistRevision])

  const flushRevision = React.useCallback(async () => {
    if (inFlight.current && !(await inFlight.current)) return false
    while (dirtyRef.current) {
      if (!(await saveRevision())) return false
    }
    return true
  }, [saveRevision])

  const saveRef = React.useRef(saveRevision)
  React.useLayoutEffect(() => { saveRef.current = saveRevision }, [saveRevision])
  React.useEffect(() => {
    if (!enabled || role !== "teacher" || readOnly || !isDirty || conflictOpen) return
    autosaveTimerRef.current = setTimeout(() => {
      autosaveTimerRef.current = null
      void saveRef.current()
    }, AUTOSAVE_DELAY_MS)
    return () => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current)
        autosaveTimerRef.current = null
      }
    }
  }, [enabled, role, readOnly, isDirty, docJson, suggestions, conflictOpen])

  const handleDocChange = React.useCallback(
    (nextDoc: SuggestDoc, nextSuggestions: WritingSuggestion[]) => {
      docJsonRef.current = nextDoc
      suggestionsRef.current = nextSuggestions
      dirtyRef.current = true
      setDocJson(nextDoc)
      setSuggestions(nextSuggestions)
      setIsDirty(true)
    },
    []
  )

  const handleResolve = React.useCallback(
    async (sid: string, action: "accept" | "reject" | "reopen") => {
      if (readOnly) return

      if (role === "teacher" && (dirtyRef.current || version === 0)) {
        const actor = { id: author.id, role: author.role }
        const nextSuggestions =
          action === "accept"
            ? acceptSuggestion(suggestionsRef.current, sid, actor)
            : action === "reject"
              ? rejectSuggestion(suggestionsRef.current, sid, actor)
              : reopenSuggestion(suggestionsRef.current, sid)
        suggestionsRef.current = nextSuggestions
        dirtyRef.current = true
        setSuggestions(nextSuggestions)
        setIsDirty(true)
        await saveRevision({ suggestions: nextSuggestions })
        return
      }

      setResolvingSid(sid)
      try {
        const res = await resolveMutation.mutateAsync({
          task,
          payload: { sid, action },
        })
        lastServerVersionRef.current = res.version
        docJsonRef.current = res.docJson
        suggestionsRef.current = res.suggestions
        dirtyRef.current = false
        setVersion(res.version)
        setDocJson(res.docJson)
        setSuggestions(res.suggestions)
        setIsDirty(false)
      } catch (err) {
        if (err instanceof ApiError && err.code === "REVISION_CONFLICT") {
          setConflictOpen(true)
        } else {
          toast.error(formatApiError(err, "Không thể cập nhật trạng thái đề xuất."))
        }
      } finally {
        setResolvingSid(null)
      }
    },
    [
      readOnly,
      role,
      version,
      author.id,
      author.role,
      saveRevision,
      resolveMutation,
      task,
    ]
  )

  const handleBulkResolve = React.useCallback(
    async (action: "accept" | "reject") => {
      if (role !== "teacher" || readOnly) return
      const actor = { id: author.id, role: author.role }
      const nextSuggestions =
        action === "accept"
          ? acceptAllPendingSuggestions(suggestionsRef.current, actor)
          : rejectAllPendingSuggestions(suggestionsRef.current, actor)
      suggestionsRef.current = nextSuggestions
      dirtyRef.current = true
      setSuggestions(nextSuggestions)
      setIsDirty(true)
      await saveRevision({ suggestions: nextSuggestions })
    },
    [role, readOnly, author.id, author.role, saveRevision]
  )

  const handleUpdateComment = React.useCallback(
    (sid: string, comment: string) => {
      if (role !== "teacher" || readOnly) return
      const nextSuggestions = updateSuggestionComment(
        suggestionsRef.current,
        sid,
        comment
      )
      suggestionsRef.current = nextSuggestions
      dirtyRef.current = true
      setSuggestions(nextSuggestions)
      setIsDirty(true)
    },
    [role, readOnly]
  )

  const handleTogglePublish = React.useCallback(async () => {
    if (role !== "teacher" || readOnly) return
    const nextPublished = !publishedToStudent
    setPublishedToStudent(nextPublished)
    const saved = await saveRevision({ publishedToStudent: nextPublished })
    if (!saved) {
      setPublishedToStudent(!nextPublished)
    } else {
      toast.success(
        nextPublished
          ? "Đã gửi bài sửa cho học viên."
          : "Đã ẩn bài sửa khỏi học viên."
      )
    }
  }, [role, readOnly, publishedToStudent, saveRevision])

  const handleReloadAfterConflict = React.useCallback(async () => {
    const result = await revisionsQuery.refetch()
    const fresh = task === 1 ? result.data?.task1 : result.data?.task2
    if (fresh) {
      dirtyRef.current = false
      docJsonRef.current = fresh.docJson
      suggestionsRef.current = fresh.suggestions ?? []
      setConflictOpen(false)
      setIsDirty(false)
      lastServerVersionRef.current = fresh.version
      lastServerUpdatedRef.current = fresh.updatedAt ?? ""
      setDocJson(fresh.docJson)
      setSuggestions(fresh.suggestions ?? [])
      setVersion(fresh.version)
      setPublishedToStudent(Boolean(fresh.publishedToStudent))
    }
  }, [revisionsQuery, task])

  return {
    attemptId,
    task,
    role,
    readOnly,
    author,
    mode,
    setMode,
    viewMode,
    setViewMode,
    focusedSid,
    setFocusedSid,
    resolvingSid,
    conflictOpen,
    setConflictOpen,
    docJson,
    suggestions,
    version,
    publishedToStudent,
    isDirty,
    isSaving: updateMutation.isPending,
    flushRevision,
    fallbackText: serverRevision?.baseText ?? fallbackStudentContent,
    saveRevision,
    handleDocChange,
    handleResolve,
    handleBulkResolve,
    handleUpdateComment,
    handleTogglePublish,
    handleReloadAfterConflict,
  }
}
