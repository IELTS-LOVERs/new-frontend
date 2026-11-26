"use client"

import * as React from "react"
import { toast } from "sonner"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import {
  usePublishExamMutation,
  useTeacherExamDetailQuery,
  useUpdateExamMutation,
} from "@/hooks/use-exams"
import { useCreateQuestionMutation } from "@/hooks/use-questions"
import type { CreateBankGroupPayload } from "@/lib/api/questions"
import {
  QUESTION_GROUP_TYPE_LABEL,
  SKILL_LABEL,
  defaultGroupConfig,
  defaultGroupInstructions,
} from "@/lib/format"
import type {
  BankQuestionGroup,
  BuilderExam,
  BuilderQuestionGroup,
  BuilderQuestionItem,
  BuilderSection,
  IExamCurriculum,
  IExamPostSubmissionResources,
  MediaItem,
  QuestionGroupConfig,
  QuestionGroupType,
  SkillType,
} from "@/lib/api/types"
import {
  alignRichDocPlaceholders,
  alignTemplatePlaceholders,
} from "@/features/questions/lib/completion-template"
import { createClientId } from "@/lib/utils"
import {
  MAX_PARTS,
  cloneSection,
  countSectionQuestions,
  deepCloneValue,
  defaultSectionTitle,
  firstDraftValidationIssue,
  isDefaultSectionTitle,
  renumberAllQuestions,
  renumberEverything,
  toLocalExam,
  toLocalInputValue,
  toUpdatePayload,
} from "@/features/exams/lib/exam-builder-helpers"
import { computeExamIssues, type Issue } from "@/features/exams/lib/exam-issues"

export const SKILL_ORDER: SkillType[] = ["listening", "reading", "writing"]

export type ExamSaveStatus = "saved" | "saving" | "error" | "pending"

export function useExamBuilderState(examId: string) {
  const examQuery = useTeacherExamDetailQuery(examId)
  const updateMutation = useUpdateExamMutation(examId)
  const publishMutation = usePublishExamMutation(examId)
  const createQuestionMutation = useCreateQuestionMutation()

  // ----- Local builder state (source of truth khi đang soạn) -----
  const [exam, setExam] = React.useState<BuilderExam | null>(null)
  const [status, setStatus] = React.useState<"draft" | "published" | "closed">("draft")
  const [openAt, setOpenAt] = React.useState<string>("")
  const [closeAt, setCloseAt] = React.useState<string>("")
  const [activeIndex, setActiveIndex] = React.useState(0)
  const [saveStatus, setSaveStatus] = React.useState<ExamSaveStatus>("saved")
  const [lastSavedAt, setLastSavedAt] = React.useState<Date | null>(null)
  const [saveConfirmOpen, setSaveConfirmOpen] = React.useState(false)

  const [bankOpen, setBankOpen] = React.useState(false)
  const [mediaPickerOpen, setMediaPickerOpen] = React.useState(false)
  const [sharedAudioPickerOpen, setSharedAudioPickerOpen] = React.useState(false)
  const [imagePickerOpen, setImagePickerOpen] = React.useState(false)
  const [bannerPickerOpen, setBannerPickerOpen] = React.useState(false)
  const [publishConfirmOpen, setPublishConfirmOpen] = React.useState(false)
  const [errorsOpen, setErrorsOpen] = React.useState(false)
  const [successOpen, setSuccessOpen] = React.useState(false)
  const [assignOpen, setAssignOpen] = React.useState(false)
  const [passagePreview, setPassagePreview] = React.useState(false)
  const [dragIndex, setDragIndex] = React.useState<number | null>(null)
  const [dropTarget, setDropTarget] = React.useState<{
    index: number
    position: "top" | "bottom"
  } | null>(null)
  const [deleteTargetIndex, setDeleteTargetIndex] = React.useState<number | null>(null)
  const [groupTypePickerOpen, setGroupTypePickerOpen] = React.useState(false)
  const [curriculumOpen, setCurriculumOpen] = React.useState(false)
  const [resourcesOpen, setResourcesOpen] = React.useState(false)
  const [bandDialogOpen, setBandDialogOpen] = React.useState(false)
  const [resources, setResources] = React.useState<IExamPostSubmissionResources | undefined>(
    undefined
  )
  const [savingBankId, setSavingBankId] = React.useState<string | null>(null)

  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const isMountedRef = React.useRef(true)
  const dirtyRef = React.useRef(false)
  const resyncPendingRef = React.useRef(false)
  // Always points at the most recent builder snapshot. `doSave` reads from here
  // instead of closing over `exam`, which otherwise makes the debounced autosave
  // persist data that is one edit behind (the last keystroke is dropped).
  const latestRef = React.useRef({ exam, openAt, closeAt, status })
  // Latest validation issues; `doSave` reads this so published/closed exams are
  // never saved in a broken state (the old content keeps serving students).
  const issuesRef = React.useRef<Issue[]>([])

  // Hydrate local state khi query về (lần đầu / khi id đổi / hoặc sau resync có kiểm soát)
  const hydratedFor = React.useRef<string | null>(null)
  React.useEffect(() => {
    if (!examQuery.data) return
    if (hydratedFor.current !== examId) {
      hydratedFor.current = examId
      resyncPendingRef.current = false
      dirtyRef.current = false
      const nextExam = toLocalExam(examQuery.data)
      const nextOpenAt = toLocalInputValue(examQuery.data.openAt)
      const nextCloseAt = toLocalInputValue(examQuery.data.closeAt)
      setExam(nextExam)
      setResources(examQuery.data.postSubmissionResources)
      setStatus(examQuery.data.status)
      setOpenAt(nextOpenAt)
      setCloseAt(nextCloseAt)
      latestRef.current = {
        exam: nextExam,
        openAt: nextOpenAt,
        closeAt: nextCloseAt,
        status: examQuery.data.status,
      }
      return
    }
    if (resyncPendingRef.current) {
      resyncPendingRef.current = false
      setResources(examQuery.data.postSubmissionResources)
      setStatus(examQuery.data.status)
      latestRef.current = { ...latestRef.current, status: examQuery.data.status }
      if (!dirtyRef.current) {
        const nextExam = toLocalExam(examQuery.data)
        const nextOpenAt = toLocalInputValue(examQuery.data.openAt)
        const nextCloseAt = toLocalInputValue(examQuery.data.closeAt)
        setExam(nextExam)
        setOpenAt(nextOpenAt)
        setCloseAt(nextCloseAt)
        latestRef.current = {
          exam: nextExam,
          openAt: nextOpenAt,
          closeAt: nextCloseAt,
          status: examQuery.data.status,
        }
      }
    }
  }, [examQuery.data, examId])

  // Keep the debounced autosave in sync with the latest state after every render.
  React.useEffect(() => {
    latestRef.current = { exam, openAt, closeAt, status }
  }, [exam, openAt, closeAt, status])

  const reportSaveError = React.useCallback((err: unknown, fallback: string) => {
    const detail = err instanceof ApiError ? err.details : undefined
    const detailMessage =
      Array.isArray(detail) && detail.length > 0 && typeof detail[0]?.message === "string"
        ? detail[0].message
        : null
    toast.error(formatApiError(err, fallback), {
      description: detailMessage ?? undefined,
    })
  }, [])

  const attemptsCount = examQuery.data?.attemptsCount ?? 0
  const activeAttemptsCount = examQuery.data?.activeAttemptsCount ?? 0

  const numbering = React.useMemo(() => {
    const map = new Map<string, number>()
    const counters: Record<string, number> = { listening: 0, reading: 0, writing: 0 }
    exam?.sections.forEach((sec) => {
      for (const group of sec.questionGroups ?? []) {
        for (const q of group.questions) {
          counters[sec.skill] += 1
          map.set(q.id, counters[sec.skill])
        }
      }
    })
    return map
  }, [exam?.sections])

  const activeAttemptsCountRef = React.useRef(activeAttemptsCount)
  const numberingRef = React.useRef(numbering)
  const mutateAsyncRef = React.useRef(updateMutation.mutateAsync)
  const reportSaveErrorRef = React.useRef(reportSaveError)

  React.useEffect(() => {
    activeAttemptsCountRef.current = activeAttemptsCount
    numberingRef.current = numbering
    mutateAsyncRef.current = updateMutation.mutateAsync
    reportSaveErrorRef.current = reportSaveError
  }, [activeAttemptsCount, numbering, updateMutation.mutateAsync, reportSaveError])

  // Flush any pending debounced edit on unmount/navigation so changes within <1.5s are never lost.
  React.useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      const hadPendingTimer = saveTimer.current !== null
      if (saveTimer.current) {
        clearTimeout(saveTimer.current)
        saveTimer.current = null
      }
      if (!hadPendingTimer && !dirtyRef.current) return
      dirtyRef.current = false
      const snapshot = latestRef.current
      if (!snapshot.exam) return
      const isLive = snapshot.status !== "draft"
      if (isLive && activeAttemptsCountRef.current > 0) return
      if (isLive) {
        const liveIssues = computeExamIssues(
          snapshot.exam,
          snapshot.openAt,
          snapshot.closeAt,
          numberingRef.current
        )
        if (liveIssues.some((issue) => issue.level === "error")) return
      } else if (firstDraftValidationIssue(snapshot.exam)) {
        return
      }
      const payload = toUpdatePayload(snapshot.exam, snapshot.openAt, snapshot.closeAt)
      void mutateAsyncRef.current(payload).catch((err) => {
        reportSaveErrorRef.current(err, "Lưu đề thất bại.")
      })
    }
  }, [])

  const doSave = React.useCallback(
    async (options: { force?: boolean } = {}) => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current)
        saveTimer.current = null
      }
      const snapshot = latestRef.current
      if (!snapshot.exam) return

      const isLive = snapshot.status !== "draft"
      if (isLive && !options.force && activeAttemptsCount > 0) {
        // Wait for the teacher to confirm via "Lưu thay đổi".
        if (isMountedRef.current) setSaveStatus("pending")
        return
      }

      if (isLive) {
        const liveIssues = computeExamIssues(
          snapshot.exam,
          snapshot.openAt,
          snapshot.closeAt,
          numbering
        )
        if (liveIssues.some((issue) => issue.level === "error")) {
          if (isMountedRef.current) setSaveStatus("error")
          return
        }
      } else {
        // Avoid guaranteed 400s while the title/duration is being typed.
        const draftIssue = firstDraftValidationIssue(snapshot.exam)
        if (draftIssue) {
          if (isMountedRef.current) setSaveStatus("error")
          return
        }
      }

      dirtyRef.current = false
      const payload = toUpdatePayload(snapshot.exam, snapshot.openAt, snapshot.closeAt)
      try {
        await updateMutation.mutateAsync(payload)
        if (isMountedRef.current) {
          setSaveStatus("saved")
          setLastSavedAt(new Date())
        }
      } catch (err) {
        if (isMountedRef.current) {
          dirtyRef.current = true
          setSaveStatus("error")
          reportSaveError(err, "Lưu đề thất bại.")
        }
      }
    },
    [updateMutation, reportSaveError, activeAttemptsCount, numbering]
  )

  const markDirty = React.useCallback(() => {
    dirtyRef.current = true
    setSaveStatus("saving")
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null
      void doSave()
    }, 1500)
  }, [doSave])

  const handleExplicitSave = React.useCallback(async () => {
    const isLive = latestRef.current.status !== "draft"
    const currentIssues = computeExamIssues(
      latestRef.current.exam,
      latestRef.current.openAt,
      latestRef.current.closeAt,
      numbering
    )
    if (isLive && currentIssues.some((issue) => issue.level === "error")) {
      setErrorsOpen(true)
      return
    }
    if (isLive && activeAttemptsCount > 0) {
      setSaveConfirmOpen(true)
      return
    }
    await doSave({ force: true })
  }, [doSave, activeAttemptsCount, numbering])

  const confirmSave = React.useCallback(async () => {
    setSaveConfirmOpen(false)
    await doSave({ force: true })
  }, [doSave])

  const examReadonly = false
  const active: BuilderSection | undefined = exam?.sections[activeIndex]
  const activeMedia = active?.media ?? []
  const activeAudio = activeMedia.filter((m) => m.type === "audio")
  const activeImages = activeMedia.filter((m) => m.type === "image")

  const commitExamUpdate = React.useCallback(
    (updater: (prev: BuilderExam | null) => BuilderExam | null): BuilderExam | null => {
      const next = updater(latestRef.current.exam)
      latestRef.current = { ...latestRef.current, exam: next }
      setExam((prev) => (prev === next ? prev : next))
      return next
    },
    []
  )

  const updateExam = React.useCallback(
    (patch: Partial<BuilderExam>) => {
      commitExamUpdate((prev) => (prev ? { ...prev, ...patch } : prev))
      markDirty()
    },
    [commitExamUpdate, markDirty]
  )

  const updateSection = React.useCallback(
    (index: number, patch: Partial<BuilderSection>) => {
      commitExamUpdate((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          sections: prev.sections.map((s, i) => {
            if (i !== index) return s
            if (patch.media !== undefined && patch.mediaIds === undefined) {
              const nextMediaIds = patch.media.map((m) => m.id)
              const prevPopulatedIds = new Set((s.media ?? []).map((m) => m.id))
              const preservedUnpopulated = (s.mediaIds ?? []).filter(
                (id) => !prevPopulatedIds.has(id)
              )
              return {
                ...s,
                ...patch,
                mediaIds: Array.from(new Set([...preservedUnpopulated, ...nextMediaIds])),
              }
            }
            return { ...s, ...patch }
          }),
        }
      })
      markDirty()
    },
    [commitExamUpdate, markDirty]
  )

  const addSectionMedia = React.useCallback(
    (index: number, item: MediaItem) => {
      commitExamUpdate((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          sections: prev.sections.map((s, i) => {
            if (i !== index) return s
            const existingMedia = s.media ?? []
            const nextMedia = existingMedia.some((m) => m.id === item.id)
              ? existingMedia
              : [...existingMedia, item]
            const nextMediaIds = Array.from(
              new Set([...(s.mediaIds ?? []), item.id])
            )
            return { ...s, media: nextMedia, mediaIds: nextMediaIds }
          }),
        }
      })
      markDirty()
    },
    [commitExamUpdate, markDirty]
  )

  const removeSectionMedia = React.useCallback(
    (index: number, mediaId: string) => {
      commitExamUpdate((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          sections: prev.sections.map((s, i) => {
            if (i !== index) return s
            return {
              ...s,
              media: (s.media ?? []).filter((m) => m.id !== mediaId),
              mediaIds: (s.mediaIds ?? []).filter((id) => id !== mediaId),
            }
          }),
        }
      })
      markDirty()
    },
    [commitExamUpdate, markDirty]
  )

  const updateSectionPart = React.useCallback(
    (index: number, nextPart: number) => {
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const targetSection = prev.sections[index]
        if (!targetSection) return prev
        const nextTitle = isDefaultSectionTitle(targetSection.skill, targetSection.title)
          ? defaultSectionTitle(targetSection.skill, nextPart)
          : targetSection.title
        const nextSections = prev.sections.map((s, idx) =>
          idx === index ? { ...s, part: nextPart, title: nextTitle } : s
        )
        const shouldSyncCurriculum =
          prev.kind === "practice" &&
          nextSections.length === 1 &&
          targetSection.skill !== "writing"
        return {
          ...prev,
          sections: nextSections,
          ...(shouldSyncCurriculum
            ? {
                curriculum: {
                  ...(prev.curriculum ?? {}),
                  part: nextPart,
                },
              }
            : {}),
        }
      })
      markDirty()
    },
    [commitExamUpdate, markDirty]
  )

  const setOpenAtWithDirty = React.useCallback(
    (value: string) => {
      latestRef.current = { ...latestRef.current, openAt: value }
      setOpenAt(value)
      markDirty()
    },
    [markDirty]
  )

  const setCloseAtWithDirty = React.useCallback(
    (value: string) => {
      latestRef.current = { ...latestRef.current, closeAt: value }
      setCloseAt(value)
      markDirty()
    },
    [markDirty]
  )

  const deferredExam = React.useDeferredValue(exam)
  const deferredOpenAt = React.useDeferredValue(openAt)
  const deferredCloseAt = React.useDeferredValue(closeAt)
  const issues = React.useMemo<Issue[]>(() => {
    return computeExamIssues(deferredExam, deferredOpenAt, deferredCloseAt, numbering)
  }, [deferredExam, deferredOpenAt, deferredCloseAt, numbering])

  const errors = issues.filter((i) => i.level === "error")
  const warnings = issues.filter((i) => i.level === "warning")

  React.useEffect(() => {
    issuesRef.current = issues
  }, [issues])

  /** Insert copies of bank question groups into the active section (renumbered). */
  const addGroupsFromBank = React.useCallback(
    (bankGroups: BankQuestionGroup[]) => {
      if (bankGroups.length === 0) return
      let addedToTitle: string | null = null

      commitExamUpdate((prev) => {
        if (!prev) return prev
        const target = prev.sections[activeIndex]
        if (!target) return prev
        addedToTitle = target.title

        const existingGroups = target.questionGroups ?? []
        let maxExistingNumber = 0
        let precedingCount = 0
        for (let idx = 0; idx <= activeIndex; idx += 1) {
          const sec = prev.sections[idx]
          if (!sec || sec.skill !== target.skill) continue
          if (idx < activeIndex) {
            precedingCount += countSectionQuestions(sec)
          }
          for (const group of sec.questionGroups ?? []) {
            for (const question of group.questions) {
              if (question.questionNumber > maxExistingNumber) {
                maxExistingNumber = question.questionNumber
              }
            }
          }
        }
        let maxNumber = Math.max(maxExistingNumber, precedingCount)

        const copies: BuilderQuestionGroup[] = bankGroups.map((bankGroup) => {
          const questions: BuilderQuestionItem[] = bankGroup.questions.map((item) => {
            maxNumber += 1
            return {
              id: createClientId("from-bank-q"),
              questionNumber: maxNumber,
              prompt: item.prompt ?? "",
              promptDoc: item.promptDoc ?? null,
              acceptedAnswers: item.acceptedAnswers ?? [],
              points: item.points ?? 1,
              explanation: item.explanation ?? undefined,
              mediaIds: item.mediaIds ?? [],
            }
          })
          const oldNumbers = bankGroup.questions.map((_, index) => index + 1)
          const newNumbers = questions.map((question) => question.questionNumber)
          const originalTemplate =
            typeof bankGroup.config?.template === "string"
              ? bankGroup.config.template
              : undefined
          const config: QuestionGroupConfig = deepCloneValue(bankGroup.config ?? {})
          if (typeof config.template === "string") {
            // Bank groups store local [1]…[n] blanks; the copy gets global numbers.
            config.template = alignTemplatePlaceholders(
              config.template,
              oldNumbers,
              newNumbers
            )
          }
          if (config.templateDoc) {
            config.templateDoc = alignRichDocPlaceholders(
              config.templateDoc,
              oldNumbers,
              newNumbers,
              originalTemplate
            )
          }
          return {
            id: createClientId("from-bank"),
            groupType: bankGroup.groupType,
            instructions: bankGroup.instructions ?? "",
            instructionsDoc: bankGroup.instructionsDoc ?? null,
            config,
            questions,
          }
        })

        const updatedSections = prev.sections.map((s, idx) =>
          idx === activeIndex
            ? { ...s, questionGroups: [...existingGroups, ...copies] }
            : s
        )
        const hasSubsequentQuestions = prev.sections.some(
          (s, idx) =>
            idx > activeIndex && s.skill === target.skill && countSectionQuestions(s) > 0
        )

        return {
          ...prev,
          sections: hasSubsequentQuestions
            ? renumberAllQuestions(updatedSections)
            : updatedSections,
        }
      })

      if (!addedToTitle) return
      markDirty()
      toast.success(`Đã thêm ${bankGroups.length} nhóm câu hỏi vào ${addedToTitle}`)
      setBankOpen(false)
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  /** Persist a section group into the shared Question Bank. */
  const saveGroupToBank = React.useCallback(
    async (group: BuilderQuestionGroup) => {
      if (!active) return
      if (group.questions.length === 0) {
        toast.error("Nhóm chưa có câu hỏi để lưu.")
        return
      }
      setSavingBankId(group.id)
      try {
        const payload: CreateBankGroupPayload = {
          skill: active.skill,
          part: active.part,
          groupType: group.groupType,
          instructions: group.instructions ?? "",
          instructionsDoc: group.instructionsDoc ?? undefined,
          config: group.config ?? {},
          questions: group.questions.map((q) => ({
            prompt: q.prompt ?? "",
            promptDoc: q.promptDoc ?? undefined,
            acceptedAnswers: q.acceptedAnswers ?? [],
            points: q.points ?? 1,
            explanation: q.explanation ?? undefined,
            mediaIds: q.mediaIds ?? [],
          })),
        }
        await createQuestionMutation.mutateAsync(payload)
        toast.success(
          `Đã lưu nhóm "${QUESTION_GROUP_TYPE_LABEL[group.groupType] || group.groupType}" vào ngân hàng`
        )
      } catch (err) {
        toast.error(formatApiError(err, "Không thể lưu nhóm vào ngân hàng."))
      } finally {
        setSavingBankId(null)
      }
    },
    [active, createQuestionMutation]
  )

  const addSection = React.useCallback(
    (skill: SkillType) => {
      let exceededMax = false
      let nextActiveIdx: number | undefined
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sameSkill = prev.sections.filter((s) => s.skill === skill)
        if (sameSkill.length >= MAX_PARTS[skill]) {
          exceededMax = true
          return prev
        }
        const nextPart = sameSkill.length + 1
        const newSection: BuilderSection = {
          skill,
          part: nextPart,
          title: defaultSectionTitle(skill, nextPart),
          instructions: "",
          passageText: "",
          transcript: "",
          media: [],
          questionGroups: [],
        }
        const nextSections = renumberEverything([...prev.sections, newSection])
        nextActiveIdx = nextSections.length - 1
        return { ...prev, sections: nextSections }
      })
      if (exceededMax) {
        toast.error(`${SKILL_LABEL[skill]} chỉ có tối đa ${MAX_PARTS[skill]} phần.`)
        return
      }
      if (nextActiveIdx !== undefined) {
        setActiveIndex(nextActiveIdx)
        markDirty()
      }
    },
    [commitExamUpdate, markDirty]
  )

  /** Add a new question group to the active section */
  const addQuestionGroup = React.useCallback(
    (groupType: QuestionGroupType) => {
      let added = false
      commitExamUpdate((prev) => {
        if (!prev || !prev.sections[activeIndex]) return prev
        added = true
        const config = defaultGroupConfig(groupType)
        // "Choose TWO letters" is authored as one answer box per correct letter
        // (Q9, Q10…), otherwise the whole group collapses into a single number.
        const seededCount =
          groupType === "multiple_choice_multiple"
            ? Math.max(2, Number(config?.maxSelections) || 2)
            : 0
        const newGroup: BuilderQuestionGroup = {
          id: createClientId("new"),
          groupType,
          instructions: defaultGroupInstructions(groupType),
          config,
          questions: Array.from({ length: seededCount }, (_, index) => ({
            id: createClientId("new-q"),
            questionNumber: index + 1,
            prompt: "",
            points: 1,
            acceptedAnswers: [],
          })),
        }
        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex
              ? { ...s, questionGroups: [...(s.questionGroups ?? []), newGroup] }
              : s
          ),
        }
      })
      if (!added) return
      markDirty()
      setGroupTypePickerOpen(false)
      toast.success(`Đã thêm nhóm "${QUESTION_GROUP_TYPE_LABEL[groupType]}"`)
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  /**
   * Resize a group to `count` answer boxes, keeping existing answers. Used by
   * multi-answer groups so Q9/Q10 always exist for "Choose TWO letters".
   */
  const ensureQuestionCountInGroup = React.useCallback(
    (groupId: string, count: number) => {
      const currentSection = latestRef.current.exam?.sections[activeIndex]
      if (!currentSection) return
      const target = Math.max(1, Math.min(10, Math.round(count)))
      const currentGroup = (currentSection.questionGroups ?? []).find((g) => g.id === groupId)
      if (currentGroup && currentGroup.questions.length > target) {
        const dropped = currentGroup.questions.slice(target)
        if (dropped.some((q) => (q.acceptedAnswers ?? []).length > 0)) {
          toast.error(
            "Không thể bớt câu: câu bị bỏ vẫn còn đáp án đúng. Hãy xoá đáp án trước."
          )
          return
        }
      }

      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sec = prev.sections[activeIndex]
        if (!sec) return prev
        const groups = sec.questionGroups ?? []
        let maxQNum = 0
        for (const group of groups) {
          for (const question of group.questions) {
            if (question.questionNumber > maxQNum) maxQNum = question.questionNumber
          }
        }

        const nextGroups = groups.map((group) => {
          if (group.id !== groupId) return group
          if (group.questions.length === target) return group

          if (group.questions.length > target) {
            const dropped = group.questions.slice(target)
            if (dropped.some((q) => (q.acceptedAnswers ?? []).length > 0)) {
              return group
            }
            return { ...group, questions: group.questions.slice(0, target) }
          }

          const extra: BuilderQuestionItem[] = Array.from(
            { length: target - group.questions.length },
            (_, index) => ({
              id: createClientId("new-q"),
              questionNumber: maxQNum + index + 1,
              prompt: "",
              points: 1,
              acceptedAnswers: [],
            })
          )
          const questions = [...group.questions, ...extra]
          if (group.groupType === "multiple_choice_multiple") {
            // Legacy groups kept both letters on a single box; spread them out.
            const letters = group.questions.flatMap(
              (question) => question.acceptedAnswers ?? []
            )
            return {
              ...group,
              questions: questions.map((question, index) => ({
                ...question,
                acceptedAnswers: letters[index] ? [letters[index]] : [],
              })),
            }
          }
          return { ...group, questions }
        })

        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex ? { ...s, questionGroups: nextGroups } : s
          ),
        }
      })
      markDirty()
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  /** Remove a question group from the active section */
  const removeQuestionGroup = React.useCallback(
    (groupId: string) => {
      let removed = false
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sec = prev.sections[activeIndex]
        if (!sec) return prev
        const nextGroups = (sec.questionGroups ?? []).filter((g) => g.id !== groupId)
        if (nextGroups.length === (sec.questionGroups ?? []).length) return prev
        removed = true
        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex ? { ...s, questionGroups: nextGroups } : s
          ),
        }
      })
      if (!removed) return
      markDirty()
      toast.success("Đã xóa nhóm câu hỏi")
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  /** Add a question to a specific group */
  const addQuestionToGroup = React.useCallback(
    (groupId: string) => {
      let added = false
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sec = prev.sections[activeIndex]
        if (!sec) return prev
        const groups = [...(sec.questionGroups ?? [])]
        const groupIndex = groups.findIndex((g) => g.id === groupId)
        if (groupIndex === -1) return prev
        const group = groups[groupIndex]

        let maxQNum = 0
        for (const g of groups) {
          for (const q of g.questions) {
            if (q.questionNumber > maxQNum) maxQNum = q.questionNumber
          }
        }

        const newQ: BuilderQuestionItem = {
          id: createClientId("new-q"),
          questionNumber: maxQNum + 1,
          prompt: "",
          points: 1,
          acceptedAnswers: [],
        }
        groups[groupIndex] = {
          ...group,
          questions: [...group.questions, newQ],
        }
        added = true
        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex ? { ...s, questionGroups: groups } : s
          ),
        }
      })
      if (added) markDirty()
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  /** Remove a question from a group */
  const removeQuestionFromGroup = React.useCallback(
    (groupId: string, questionId: string) => {
      let removed = false
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sec = prev.sections[activeIndex]
        if (!sec) return prev
        const groups = [...(sec.questionGroups ?? [])]
        const groupIndex = groups.findIndex((g) => g.id === groupId)
        if (groupIndex === -1) return prev
        const group = groups[groupIndex]
        groups[groupIndex] = {
          ...group,
          questions: group.questions.filter((q) => q.id !== questionId),
        }
        removed = true
        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex ? { ...s, questionGroups: groups } : s
          ),
        }
      })
      if (removed) markDirty()
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  /** Update a question item within a group */
  const updateQuestionInGroup = React.useCallback(
    (groupId: string, questionId: string, patch: Partial<BuilderQuestionItem>) => {
      let updated = false
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sec = prev.sections[activeIndex]
        if (!sec) return prev
        const groups = [...(sec.questionGroups ?? [])]
        const groupIndex = groups.findIndex((g) => g.id === groupId)
        if (groupIndex === -1) return prev
        const group = groups[groupIndex]
        groups[groupIndex] = {
          ...group,
          questions: group.questions.map((q) =>
            q.id === questionId ? { ...q, ...patch } : q
          ),
        }
        updated = true
        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex ? { ...s, questionGroups: groups } : s
          ),
        }
      })
      if (updated) markDirty()
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  /** Update a question group's config/instructions */
  const updateQuestionGroup = React.useCallback(
    (groupId: string, patch: Partial<BuilderQuestionGroup>) => {
      let updated = false
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sec = prev.sections[activeIndex]
        if (!sec) return prev
        const groups = [...(sec.questionGroups ?? [])]
        const groupIndex = groups.findIndex((g) => g.id === groupId)
        if (groupIndex === -1) return prev
        groups[groupIndex] = { ...groups[groupIndex], ...patch }
        updated = true
        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex ? { ...s, questionGroups: groups } : s
          ),
        }
      })
      if (updated) markDirty()
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  /** Remove a section immediately (already confirmed / empty section). */
  const performRemoveSection = React.useCallback(
    (index: number) => {
      let removedTitle: string | null = null
      let nextLength = 0
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const section = prev.sections[index]
        if (!section) return prev
        removedTitle = section.title
        const nextSections = renumberEverything(prev.sections.filter((_, i) => i !== index))
        nextLength = nextSections.length
        return { ...prev, sections: nextSections }
      })
      if (removedTitle === null) return
      setActiveIndex((prev) =>
        nextLength === 0 ? 0 : Math.min(prev > index ? prev - 1 : prev, nextLength - 1)
      )
      setDeleteTargetIndex(null)
      markDirty()
      toast.success(`Đã xoá ${removedTitle} khỏi đề`)
    },
    [commitExamUpdate, markDirty]
  )

  /** Trash button: confirm only when the section actually holds data. */
  const requestRemoveSection = React.useCallback(
    (index: number) => {
      const currentExam = latestRef.current.exam
      if (!currentExam) return
      const section = currentExam.sections[index]
      if (!section) return
      const hasMedia =
        (section.media ?? []).length > 0 || (section.mediaIds?.length ?? 0) > 0
      if (countSectionQuestions(section) === 0 && !hasMedia) {
        performRemoveSection(index)
        return
      }
      setDeleteTargetIndex(index)
    },
    [performRemoveSection]
  )

  /** Duplicate a section, minting new ids, right after the source. */
  const duplicateSection = React.useCallback(
    (index: number) => {
      let sourceTitle: string | null = null
      let exceededSkill: SkillType | null = null
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const source = prev.sections[index]
        if (!source) return prev
        const sameSkillCount = prev.sections.filter((s) => s.skill === source.skill).length
        if (sameSkillCount >= MAX_PARTS[source.skill]) {
          exceededSkill = source.skill
          return prev
        }
        sourceTitle = source.title
        const clone = cloneSection(source)
        if (!isDefaultSectionTitle(source.skill, source.title)) {
          clone.title = `${source.title} (bản sao)`
        }
        const nextSections = [...prev.sections]
        nextSections.splice(index + 1, 0, clone)
        return { ...prev, sections: renumberEverything(nextSections) }
      })
      if (exceededSkill) {
        toast.error(
          `${SKILL_LABEL[exceededSkill]} chỉ có tối đa ${MAX_PARTS[exceededSkill]} phần.`
        )
        return
      }
      if (sourceTitle !== null) {
        setActiveIndex(index + 1)
        markDirty()
        toast.success(`Đã nhân bản ${sourceTitle}`)
      }
    },
    [commitExamUpdate, markDirty]
  )

  /** Move a section to a new position within its own skill (drag & drop). */
  const moveSectionWithinSkill = React.useCallback(
    (fromIndex: number, overIndex: number, position: "top" | "bottom") => {
      let nextActiveIdx: number | undefined
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const from = prev.sections[fromIndex]
        const over = prev.sections[overIndex]
        if (!from || !over || from.skill !== over.skill) return prev

        const skillPositions = prev.sections
          .map((section, i) => (section.skill === from.skill ? i : -1))
          .filter((i) => i !== -1)
        const ordered = skillPositions.map((i) => prev.sections[i])
        const fromPos = skillPositions.indexOf(fromIndex)
        const overPos = skillPositions.indexOf(overIndex)
        if (fromPos === -1 || overPos === -1) return prev

        const [moved] = ordered.splice(fromPos, 1)
        let insertPos = overPos + (position === "bottom" ? 1 : 0)
        if (fromPos < insertPos) insertPos -= 1
        insertPos = Math.max(0, Math.min(insertPos, ordered.length))
        if (insertPos === fromPos) return prev

        ordered.splice(insertPos, 0, moved)
        const nextSections = [...prev.sections]
        skillPositions.forEach((arrayIndex, k) => {
          nextSections[arrayIndex] = ordered[k]
        })
        nextActiveIdx = skillPositions[insertPos]
        return { ...prev, sections: renumberEverything(nextSections) }
      })
      if (nextActiveIdx !== undefined) {
        setActiveIndex(nextActiveIdx)
        markDirty()
        toast.success("Đã đổi thứ tự phần thi")
      }
    },
    [commitExamUpdate, markDirty]
  )

  // ----- Drag & drop handlers (sidebar outline) -----
  const handleDragStart = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>, index: number) => {
      setDragIndex(index)
      event.dataTransfer.effectAllowed = "move"
      if (typeof event.dataTransfer?.setData === "function") {
        try {
          event.dataTransfer.setData("text/plain", String(index))
        } catch (err) {
          console.debug("dataTransfer.setData restricted during dragstart", err)
        }
      }
    },
    []
  )

  const handleDragOver = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>, index: number) => {
      if (dragIndex === null || !exam) return
      const from = exam.sections[dragIndex]
      const over = exam.sections[index]
      if (!from || !over || from.skill !== over.skill) return
      event.preventDefault()
      event.dataTransfer.dropEffect = "move"
      const rect = event.currentTarget.getBoundingClientRect()
      const position: "top" | "bottom" =
        event.clientY - rect.top < rect.height / 2 ? "top" : "bottom"
      setDropTarget((prev) =>
        prev && prev.index === index && prev.position === position ? prev : { index, position }
      )
    },
    [dragIndex, exam]
  )

  const handleDragLeave = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>, index: number) => {
      if (!dropTarget || dropTarget.index !== index) return
      const related = event.relatedTarget as Node | null
      if (related && event.currentTarget.contains(related)) return
      setDropTarget(null)
    },
    [dropTarget]
  )

  const handleDropSection = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>, index: number) => {
      event.preventDefault()
      if (dragIndex === null) return
      const position =
        dropTarget && dropTarget.index === index ? dropTarget.position : "bottom"
      if (dragIndex !== index) moveSectionWithinSkill(dragIndex, index, position)
      setDragIndex(null)
      setDropTarget(null)
    },
    [dragIndex, dropTarget, moveSectionWithinSkill]
  )

  const handleDragEnd = React.useCallback(() => {
    setDragIndex(null)
    setDropTarget(null)
  }, [])

  /** Manually renumber every question across the exam (1..N per skill). */
  const handleRenumberAll = React.useCallback(() => {
    let totalQuestions: number | null = null
    commitExamUpdate((prev) => {
      if (!prev) return prev
      const nextSections = renumberEverything(prev.sections)
      totalQuestions = nextSections.reduce(
        (acc, section) => acc + countSectionQuestions(section),
        0
      )
      return { ...prev, sections: nextSections }
    })
    if (totalQuestions === null) return
    markDirty()
    toast.success(`Đã đánh số lại toàn bộ ${totalQuestions} câu hỏi theo thứ tự chuẩn`)
  }, [commitExamUpdate, markDirty])

  const doPublish = React.useCallback(async () => {
    if (saveTimer.current || dirtyRef.current) {
      await doSave({ force: true })
      if (dirtyRef.current) return
    }
    try {
      await publishMutation.mutateAsync()
      latestRef.current = { ...latestRef.current, status: "published" }
      setStatus("published")
      setPublishConfirmOpen(false)
      setSuccessOpen(true)
      hydratedFor.current = null // refetch lần sau
      await examQuery.refetch()
    } catch (err) {
      if (err instanceof ApiError && err.code === "EXAM_EMPTY") {
        setPublishConfirmOpen(false)
        setErrorsOpen(true)
      } else {
        toast.error(formatApiError(err, "Không thể xuất bản đề."))
      }
    }
  }, [doSave, publishMutation, examQuery])

  const handlePublish = React.useCallback(() => {
    const currentIssues = computeExamIssues(
      latestRef.current.exam,
      latestRef.current.openAt,
      latestRef.current.closeAt,
      numbering
    )
    const currentErrors = currentIssues.filter((i) => i.level === "error")
    const currentWarnings = currentIssues.filter((i) => i.level === "warning")
    if (currentErrors.length > 0) {
      setErrorsOpen(true)
      return
    }
    if (currentWarnings.length > 0) {
      setPublishConfirmOpen(true)
      return
    }
    void doPublish()
  }, [numbering, doPublish])

  const handleCurriculumSynced = React.useCallback(
    (curriculum: IExamCurriculum) => {
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const nextPart = curriculum.part
        const shouldSyncSection =
          prev.kind === "practice" &&
          prev.sections.length === 1 &&
          prev.sections[0].skill !== "writing" &&
          typeof nextPart === "number" &&
          nextPart >= 1 &&
          nextPart <= MAX_PARTS[prev.sections[0].skill]
        return {
          ...prev,
          curriculum,
          sections: shouldSyncSection
            ? prev.sections.map((s, idx) =>
                idx === 0
                  ? {
                      ...s,
                      part: nextPart,
                      title: isDefaultSectionTitle(s.skill, s.title)
                        ? defaultSectionTitle(s.skill, nextPart)
                        : s.title,
                    }
                  : s
              )
            : prev.sections,
        }
      })
      resyncPendingRef.current = true
      void examQuery.refetch()
    },
    [commitExamUpdate, examQuery]
  )

  const handleResourcesSynced = React.useCallback(
    (updatedResources: IExamPostSubmissionResources) => {
      setResources(updatedResources)
      resyncPendingRef.current = true
      void examQuery.refetch()
    },
    [examQuery]
  )

  const grouped = React.useMemo(
    () =>
      SKILL_ORDER.map((skill) => ({
        skill,
        sections: (exam?.sections ?? [])
          .map((section, index) => ({ section, index }))
          .filter((x) => x.section.skill === skill),
      })).filter((g) => g.sections.length > 0),
    [exam?.sections]
  )

  const deleteTarget =
    deleteTargetIndex !== null && exam ? exam.sections[deleteTargetIndex] : undefined

  return {
    examId,
    examQuery,
    updateMutation,
    publishMutation,
    exam,
    status,
    openAt,
    closeAt,
    activeIndex,
    setActiveIndex,
    saveStatus,
    lastSavedAt,
    resources,
    savingBankId,
    attemptsCount,
    activeAttemptsCount,
    numbering,
    examReadonly,
    active,
    activeMedia,
    activeAudio,
    activeImages,
    issues,
    errors,
    warnings,
    grouped,
    deleteTarget,
    // Dialog / sheet flags
    saveConfirmOpen,
    setSaveConfirmOpen,
    bankOpen,
    setBankOpen,
    mediaPickerOpen,
    setMediaPickerOpen,
    sharedAudioPickerOpen,
    setSharedAudioPickerOpen,
    imagePickerOpen,
    setImagePickerOpen,
    bannerPickerOpen,
    setBannerPickerOpen,
    publishConfirmOpen,
    setPublishConfirmOpen,
    errorsOpen,
    setErrorsOpen,
    successOpen,
    setSuccessOpen,
    assignOpen,
    setAssignOpen,
    passagePreview,
    setPassagePreview,
    deleteTargetIndex,
    setDeleteTargetIndex,
    groupTypePickerOpen,
    setGroupTypePickerOpen,
    curriculumOpen,
    setCurriculumOpen,
    resourcesOpen,
    setResourcesOpen,
    bandDialogOpen,
    setBandDialogOpen,
    // DnD state & handlers
    dragIndex,
    dropTarget,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDropSection,
    handleDragEnd,
    // Actions & mutations
    handleExplicitSave,
    confirmSave,
    handlePublish,
    doPublish,
    updateExam,
    updateSection,
    addSectionMedia,
    removeSectionMedia,
    updateSectionPart,
    setOpenAtWithDirty,
    setCloseAtWithDirty,
    addGroupsFromBank,
    saveGroupToBank,
    addSection,
    addQuestionGroup,
    ensureQuestionCountInGroup,
    removeQuestionGroup,
    addQuestionToGroup,
    removeQuestionFromGroup,
    updateQuestionInGroup,
    updateQuestionGroup,
    performRemoveSection,
    requestRemoveSection,
    duplicateSection,
    handleRenumberAll,
    handleCurriculumSynced,
    handleResourcesSynced,
  }
}

export type ExamBuilderState = ReturnType<typeof useExamBuilderState>
