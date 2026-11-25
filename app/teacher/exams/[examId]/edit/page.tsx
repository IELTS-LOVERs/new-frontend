"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  IconAlertTriangle,
  IconBallpen,
  IconBook,
  IconCheck,
  IconChevronLeft,
  IconCircleCheck,
  IconEye,
  IconHeadphones,
  IconMaximize,
  IconMinimize,
  IconMusic,
  IconPhoto,
  IconPlus,
  IconRefresh,
  IconSparkles,
  IconTrash,
  IconUpload,
  type TablerIcon,
} from "@tabler/icons-react"
import { ExamBuilderSidebar } from "@/features/exams/components/exam-builder-sidebar"
import { cn, createClientId } from "@/lib/utils"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { toast } from "sonner"
import { BandConversionDialog } from "@/features/exams/components/band-conversion-dialog"
import type { BandThreshold } from "@/lib/api/types"
import { ApiError } from "@/lib/api/client"
import {
  useTeacherExamDetailQuery,
  useUpdateExamMutation,
  usePublishExamMutation,
} from "@/hooks/use-exams"
import { useCreateQuestionMutation } from "@/hooks/use-questions"
import { type CreateBankGroupPayload } from "@/lib/api/questions"
import {
  QUESTION_GROUP_TYPE_LABEL,
  SKILL_LABEL,
  defaultGroupInstructions,
  defaultGroupConfig,
} from "@/lib/format"
import type {
  BankQuestionGroup,
  BuilderExam,
  CandidateExam,
  CandidateQuestionGroup,
  CandidateSection,
  IExamPostSubmissionResources,
  MediaItem,
  QuestionGroupType,
  QuestionItem,
  SkillType,
} from "@/lib/api/types"
import { QuestionGroupEditor } from "@/features/questions/question-group-editor"
import { QuestionTypePickerDialog } from "@/features/questions/question-type-picker-dialog"
import { alignTemplatePlaceholders } from "@/features/questions/lib/completion-template"
import { ExamCurriculumDialog } from "@/features/exams/components/exam-curriculum-dialog"
import { ExamResourcesDialog } from "@/features/exams/components/exam-resources-dialog"
import { RichTextFormatBar } from "@/features/exam-engine/components/rich-text-format-bar"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import { RichDocView } from "@/features/rich-text/render"
import { isRichDocEmpty } from "@/features/rich-text/plain-text"
import { RICH_EDITOR_ENABLED } from "@/features/rich-text/feature-flag"
import { MediaPicker } from "@/components/shared/media-picker"
import { AssignDialog } from "@/components/shared/assign-dialog"

const SKILL_ICON: Record<SkillType, TablerIcon> = {
  listening: IconHeadphones,
  reading: IconBook,
  writing: IconBallpen,
}

const SKILL_ORDER: SkillType[] = ["listening", "reading", "writing"]

import {
  MAX_PARTS,
  defaultSectionTitle,
  isDefaultSectionTitle,
  countSectionQuestions,
  renumberEverything,
  cloneSection,
  firstDraftValidationIssue,
  type Issue,
  toLocalExam,
  toUpdatePayload,
  toLocalInputValue,
} from "@/features/exams/lib/exam-builder-helpers"
import { BankGroupSheet } from "@/features/exams/components/bank-group-sheet"

export function computeExamIssues(
  exam: BuilderExam | CandidateExam | null,
  openAt?: string | null,
  closeAt?: string | null,
  numbering?: Map<string, number>
): Issue[] {
  if (!exam) return []
  const list: Issue[] = []
  if (exam.title.trim().length < 3) {
    list.push({ level: "error", message: "Tiêu đề cần tối thiểu 3 ký tự." })
  }
  if (exam.durationMinutes < 10 || exam.durationMinutes > 180) {
    list.push({ level: "error", message: "Thời lượng phải trong khoảng 10–180 phút." })
  }
  if (exam.kind === "practice") {
    if (exam.sections.length === 0) {
      list.push({
        level: "error",
        message: "Bài luyện tập phải có ít nhất 1 phần thi (section).",
      })
    } else {
      if (
        exam.curriculum?.part !== undefined &&
        exam.sections.length === 1 &&
        exam.sections[0].part !== undefined &&
        exam.sections[0].skill !== "writing" &&
        exam.curriculum.part !== exam.sections[0].part
      ) {
        list.push({
          level: "error",
          message: `Phần lộ trình (${exam.curriculum.part}) phải khớp với phần thi (${exam.sections[0].part}).`,
          sectionIndex: 0,
        })
      }
    }
  }
  exam.sections.forEach((section, index) => {
    const groups = section.questionGroups ?? []
    const totalQs = groups.reduce((acc, g) => acc + g.questions.length, 0)
    if (totalQs === 0) {
      list.push({
        level: "error",
        message: `${SKILL_LABEL[section.skill]} · ${section.title} đang trống (0 câu hỏi).`,
        sectionIndex: index,
      })
    }
    groups.forEach((g) => {
      if (g.questions.length === 0) {
        list.push({
          level: "error",
          message: `${section.title}: Nhóm "${QUESTION_GROUP_TYPE_LABEL[g.groupType] || g.groupType}" không được để trống (0 câu hỏi).`,
          sectionIndex: index,
        })
      }
      if (section.skill !== "writing") {
        g.questions.forEach((q) => {
          const answers = (q as QuestionItem).acceptedAnswers ?? []
          if (answers.length === 0) {
            list.push({
              level: "error",
              message: `${section.title}: Câu số ${numbering?.get(q.id) ?? q.questionNumber} chưa thiết lập đáp án đúng.`,
              sectionIndex: index,
            })
          }
        })
      }
    })
    if (
      section.skill === "listening" &&
      !exam.listeningAudioMediaId &&
      !exam.listeningAudio?.url &&
      !((section.media ?? []).length > 0 || (section.mediaIds?.length ?? 0) > 0)
    ) {
      list.push({
        level: "warning",
        message: `${section.title} thiếu tệp audio.`,
        sectionIndex: index,
      })
    }
    const hasPassage =
      Boolean(section.passageText?.trim()) || !isRichDocEmpty(section.passageDoc)
    if (section.skill === "reading" && !hasPassage) {
      list.push({
        level: "warning",
        message: `${section.title} thiếu nội dung bài đọc.`,
        sectionIndex: index,
      })
    }
    if (section.skill === "writing") {
      const writingGroups = groups.filter(
        (g) => g.groupType === "writing_task_1" || g.groupType === "writing_task_2"
      )
      if (writingGroups.length !== 1) {
        list.push({
          level: "warning",
          message: `${section.title} cần đúng 1 nhóm writing_task.`,
          sectionIndex: index,
        })
      }
    }
  })
  if (openAt && closeAt && new Date(openAt) >= new Date(closeAt)) {
    list.push({ level: "error", message: "Mở lúc phải trước Đóng lúc." })
  }
  return list
}

export default function ExamBuilderPage() {
  const params = useParams<{ examId: string }>()
  const examId = params.examId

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
  const [saveStatus, setSaveStatus] = React.useState<
    "saved" | "saving" | "error" | "pending"
  >("saved")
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
  const [focusMode, setFocusMode] = React.useState(false)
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
  const [resources, setResources] = React.useState<IExamPostSubmissionResources | undefined>(undefined)

  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const workspaceRef = React.useRef<HTMLDivElement | null>(null)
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

  // Focus mode: lock background scroll and allow Esc to exit.
  React.useEffect(() => {
    if (!focusMode) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFocusMode(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [focusMode])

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
    toast.error(err instanceof ApiError ? err.message : fallback, {
      description: detailMessage ?? undefined,
    })
  }, [])

  // ----- Autosave (debounce 1.5s) -----
  // Every status is editable now. Drafts save whatever is typed; published and
  // closed exams are live, so they only save when the content is valid and no
  // student is mid-attempt (those changes require an explicit confirmation).
  const attemptsCount = examQuery.data?.attemptsCount ?? 0
  const activeAttemptsCount = examQuery.data?.activeAttemptsCount ?? 0

  const structureKey = React.useMemo(() => {
    if (!exam?.sections) return ""
    return exam.sections
      .map(
        (sec) =>
          `${sec.skill}:${(sec.questionGroups ?? [])
            .map((g) => `${g.id}:${g.questions.map((q) => q.id).join(",")}`)
            .join(";")}`
      )
      .join("|")
  }, [exam?.sections])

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structureKey])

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
        const liveIssues = computeExamIssues(snapshot.exam, snapshot.openAt, snapshot.closeAt, numbering)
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

  /**
   * Explicit "Lưu thay đổi" click. Live exams with students mid-attempt ask for
   * confirmation because the new content reaches those students immediately.
   */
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

  // Content is editable in every status (draft/published/closed). The flag is
  // kept so child components still receive an explicit boolean.
  const examReadonly = false
  const active = exam?.sections[activeIndex] as CandidateSection | undefined
  const activeMedia = active?.media ?? []
  const activeAudio = activeMedia.filter((m) => m.type === "audio")
  const activeImages = activeMedia.filter((m) => m.type === "image")

  const updateExam = (patch: Partial<CandidateExam>) => {
    setExam((prev) => (prev ? { ...prev, ...patch } : prev))
    markDirty()
  }

  const updateSection = (index: number, patch: Partial<CandidateSection>) => {
    setExam((prev) =>
      prev
        ? {
            ...prev,
            sections: prev.sections.map((s, i) => (i === index ? { ...s, ...patch } : s)),
          }
        : prev
    )
    markDirty()
  }

  /** Replace the whole section list, optionally focusing a section, and queue autosave. */
  const applySections = (sections: CandidateSection[], nextActiveIndex?: number) => {
    setExam((prev) => (prev ? { ...prev, sections } : prev))
    if (nextActiveIndex !== undefined) setActiveIndex(nextActiveIndex)
    markDirty()
  }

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
  const addGroupsFromBank = (bankGroups: BankQuestionGroup[]) => {
    if (!active || bankGroups.length === 0) return

    const existingGroups = active.questionGroups ?? []
    let maxNumber = 0
    for (const group of existingGroups) {
      for (const question of group.questions) {
        if (question.questionNumber > maxNumber) maxNumber = question.questionNumber
      }
    }

    const copies = bankGroups.map((bankGroup) => {
      const questions: QuestionItem[] = bankGroup.questions.map((item) => {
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
      const config = {
        ...((bankGroup.config ?? {}) as Record<string, unknown>),
      }
      if (typeof config.template === "string") {
        // Bank groups store local [1]…[n] blanks; the copy gets global numbers.
        config.template = alignTemplatePlaceholders(
          config.template,
          bankGroup.questions.map((_, index) => index + 1),
          questions.map((question) => question.questionNumber)
        )
      }
      return {
        id: createClientId("from-bank"),
        groupType: bankGroup.groupType,
        instructions: bankGroup.instructions ?? "",
        instructionsDoc: bankGroup.instructionsDoc ?? null,
        config,
        questions,
      } as unknown as CandidateQuestionGroup
    })

    updateSection(activeIndex, { questionGroups: [...existingGroups, ...copies] })
    toast.success(`Đã thêm ${copies.length} nhóm câu hỏi vào ${active.title}`)
    setBankOpen(false)
  }

  const [savingBankId, setSavingBankId] = React.useState<string | null>(null)

  /** Persist a section group into the shared Question Bank. */
  const saveGroupToBank = async (group: CandidateQuestionGroup) => {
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
        config: (group.config ?? {}) as Record<string, unknown>,
        questions: group.questions.map((q) => ({
          prompt: q.prompt ?? "",
          promptDoc: q.promptDoc ?? undefined,
          acceptedAnswers: (q as QuestionItem).acceptedAnswers ?? [],
          points: q.points ?? 1,
          explanation: (q as QuestionItem).explanation ?? undefined,
          mediaIds: q.mediaIds ?? [],
        })),
      }
      await createQuestionMutation.mutateAsync(payload)
      toast.success(
        `Đã lưu nhóm "${QUESTION_GROUP_TYPE_LABEL[group.groupType] || group.groupType}" vào ngân hàng`
      )
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Không thể lưu nhóm vào ngân hàng.")
    } finally {
      setSavingBankId(null)
    }
  }

  const addSection = (skill: SkillType) => {
    if (!exam) return
    const sameSkill = exam.sections.filter((s) => s.skill === skill)
    if (sameSkill.length >= MAX_PARTS[skill]) {
      toast.error(`${SKILL_LABEL[skill]} chỉ có tối đa ${MAX_PARTS[skill]} phần.`)
      return
    }
    const nextPart = sameSkill.length + 1
    const newSection: CandidateSection = {
      skill,
      part: nextPart,
      title: defaultSectionTitle(skill, nextPart),
      instructions: "",
      passageText: "",
      transcript: "",
      media: [],
      questionGroups: [],
    }
    const nextSections = renumberEverything([...exam.sections, newSection])
    applySections(nextSections, nextSections.length - 1)
  }

  /** Add a new question group to the active section */
  const addQuestionGroup = (groupType: QuestionGroupType) => {
    if (!active || !exam) return
    const groups = active.questionGroups ?? []
    const config = defaultGroupConfig(groupType)
    // "Choose TWO letters" is authored as one answer box per correct letter
    // (Q9, Q10…), otherwise the whole group collapses into a single number.
    const seededCount =
      groupType === "multiple_choice_multiple"
        ? Math.max(2, Number(config?.maxSelections) || 2)
        : 0
    const newGroup: CandidateQuestionGroup = {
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
    updateSection(activeIndex, { questionGroups: [...groups, newGroup] })
    setGroupTypePickerOpen(false)
    toast.success(`Đã thêm nhóm "${QUESTION_GROUP_TYPE_LABEL[groupType]}"`)
  }

  /**
   * Resize a group to `count` answer boxes, keeping existing answers. Used by
   * multi-answer groups so Q9/Q10 always exist for "Choose TWO letters".
   */
  const ensureQuestionCountInGroup = (groupId: string, count: number) => {
    if (!active) return
    const target = Math.max(1, Math.min(10, Math.round(count)))
    const groups = active.questionGroups ?? []
    let maxQNum = 0
    for (const group of groups) {
      for (const question of group.questions) {
        if (question.questionNumber > maxQNum) maxQNum = question.questionNumber
      }
    }

    let blocked = false
    const nextGroups = groups.map((group) => {
      if (group.id !== groupId) return group
      if (group.questions.length === target) return group

      if (group.questions.length > target) {
        const dropped = group.questions.slice(target)
        if (
          dropped.some(
            (q) =>
              ((q as { acceptedAnswers?: string[] }).acceptedAnswers ?? [])
                .length > 0
          )
        ) {
          blocked = true
          return group
        }
        return { ...group, questions: group.questions.slice(0, target) }
      }

      const extra = Array.from(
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
          (question) =>
            ((question as { acceptedAnswers?: string[] }).acceptedAnswers ??
              []) as string[]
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

    if (blocked) {
      toast.error(
        "Không thể bớt câu: câu bị bỏ vẫn còn đáp án đúng. Hãy xoá đáp án trước."
      )
      return
    }
    updateSection(activeIndex, { questionGroups: nextGroups })
  }

  /** Remove a question group from the active section */
  const removeQuestionGroup = (groupId: string) => {
    if (!active) return
    const groups = active.questionGroups ?? []
    updateSection(activeIndex, { questionGroups: groups.filter((g) => g.id !== groupId) })
    toast.success("Đã xóa nhóm câu hỏi")
  }

  /** Add a question to a specific group */
  const addQuestionToGroup = (groupId: string) => {
    if (!active) return
    const groups = [...(active.questionGroups ?? [])]
    const groupIndex = groups.findIndex((g) => g.id === groupId)
    if (groupIndex === -1) return
    const group = groups[groupIndex]

    // Calculate next question number (across all groups in section)
    let maxQNum = 0
    for (const g of groups) {
      for (const q of g.questions) {
        if (q.questionNumber > maxQNum) maxQNum = q.questionNumber
      }
    }

    const newQ: QuestionItem = {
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
    updateSection(activeIndex, { questionGroups: groups })
  }

  /** Remove a question from a group */
  const removeQuestionFromGroup = (groupId: string, questionId: string) => {
    if (!active) return
    const groups = [...(active.questionGroups ?? [])]
    const groupIndex = groups.findIndex((g) => g.id === groupId)
    if (groupIndex === -1) return
    const group = groups[groupIndex]
    groups[groupIndex] = {
      ...group,
      questions: group.questions.filter((q) => q.id !== questionId),
    }
    updateSection(activeIndex, { questionGroups: groups })
  }

  /** Update a question item within a group */
  const updateQuestionInGroup = (groupId: string, questionId: string, patch: Partial<QuestionItem>) => {
    if (!active) return
    const groups = [...(active.questionGroups ?? [])]
    const groupIndex = groups.findIndex((g) => g.id === groupId)
    if (groupIndex === -1) return
    const group = groups[groupIndex]
    groups[groupIndex] = {
      ...group,
      questions: group.questions.map((q) =>
        q.id === questionId ? { ...q, ...patch } : q
      ),
    }
    updateSection(activeIndex, { questionGroups: groups })
  }

  /** Update a question group's config/instructions */
  const updateQuestionGroup = (groupId: string, patch: Partial<CandidateQuestionGroup>) => {
    if (!active) return
    const groups = [...(active.questionGroups ?? [])]
    const groupIndex = groups.findIndex((g) => g.id === groupId)
    if (groupIndex === -1) return
    groups[groupIndex] = { ...groups[groupIndex], ...patch }
    updateSection(activeIndex, { questionGroups: groups })
  }

  /** Remove a section immediately (already confirmed / empty section). */
  const performRemoveSection = (index: number) => {
    if (!exam) return
    const section = exam.sections[index]
    if (!section) return
    const nextSections = renumberEverything(exam.sections.filter((_, i) => i !== index))
    setExam({ ...exam, sections: nextSections })
    setActiveIndex((prev) =>
      nextSections.length === 0 ? 0 : Math.min(prev > index ? prev - 1 : prev, nextSections.length - 1)
    )
    setDeleteTargetIndex(null)
    markDirty()
    toast.success(`Đã xoá ${section.title} khỏi đề`)
  }

  /** Trash button: confirm only when the section actually holds data. */
  const requestRemoveSection = (index: number) => {
    if (!exam) return
    const section = exam.sections[index]
    if (!section) return
    const hasMedia =
      (section.media ?? []).length > 0 || (section.mediaIds?.length ?? 0) > 0
    if (countSectionQuestions(section) === 0 && !hasMedia) {
      performRemoveSection(index)
      return
    }
    setDeleteTargetIndex(index)
  }

  /** Duplicate a section, minting new ids, right after the source. */
  const duplicateSection = (index: number) => {
    if (!exam) return
    const source = exam.sections[index]
    if (!source) return
    const sameSkillCount = exam.sections.filter((s) => s.skill === source.skill).length
    if (sameSkillCount >= MAX_PARTS[source.skill]) {
      toast.error(`${SKILL_LABEL[source.skill]} chỉ có tối đa ${MAX_PARTS[source.skill]} phần.`)
      return
    }
    const clone = cloneSection(source)
    if (!isDefaultSectionTitle(source.skill, source.title)) {
      clone.title = `${source.title} (bản sao)`
    }
    const nextSections = [...exam.sections]
    nextSections.splice(index + 1, 0, clone)
    applySections(renumberEverything(nextSections), index + 1)
    toast.success(`Đã nhân bản ${source.title}`)
  }

  /** Move a section to a new position within its own skill (drag & drop). */
  const moveSectionWithinSkill = (
    fromIndex: number,
    overIndex: number,
    position: "top" | "bottom"
  ) => {
    if (!exam) return
    const from = exam.sections[fromIndex]
    const over = exam.sections[overIndex]
    if (!from || !over || from.skill !== over.skill) return

    // Positions the dragged skill currently occupies in the flat array.
    const skillPositions = exam.sections
      .map((section, i) => (section.skill === from.skill ? i : -1))
      .filter((i) => i !== -1)
    const ordered = skillPositions.map((i) => exam.sections[i])
    const fromPos = skillPositions.indexOf(fromIndex)
    const overPos = skillPositions.indexOf(overIndex)
    if (fromPos === -1 || overPos === -1) return

    const [moved] = ordered.splice(fromPos, 1)
    let insertPos = overPos + (position === "bottom" ? 1 : 0)
    if (fromPos < insertPos) insertPos -= 1
    insertPos = Math.max(0, Math.min(insertPos, ordered.length))
    if (insertPos === fromPos) return

    ordered.splice(insertPos, 0, moved)
    const nextSections = [...exam.sections]
    skillPositions.forEach((arrayIndex, k) => {
      nextSections[arrayIndex] = ordered[k]
    })
    applySections(renumberEverything(nextSections), skillPositions[insertPos])
    toast.success("Đã đổi thứ tự phần thi")
  }

  // ----- Drag & drop handlers (sidebar outline) -----
  const handleDragStart = (event: React.DragEvent<HTMLDivElement>, index: number) => {
    setDragIndex(index)
    event.dataTransfer.effectAllowed = "move"
    try {
      event.dataTransfer.setData("text/plain", String(index))
    } catch {
      /* some browsers restrict setData during dragstart */
    }
  }

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>, index: number) => {
    if (dragIndex === null || !exam) return
    const from = exam.sections[dragIndex]
    const over = exam.sections[index]
    // Only allow reordering within the same skill.
    if (!from || !over || from.skill !== over.skill) return
    event.preventDefault()
    event.dataTransfer.dropEffect = "move"
    const rect = event.currentTarget.getBoundingClientRect()
    const position: "top" | "bottom" =
      event.clientY - rect.top < rect.height / 2 ? "top" : "bottom"
    setDropTarget((prev) =>
      prev && prev.index === index && prev.position === position ? prev : { index, position }
    )
  }

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>, index: number) => {
    if (!dropTarget || dropTarget.index !== index) return
    const related = event.relatedTarget as Node | null
    if (related && event.currentTarget.contains(related)) return
    setDropTarget(null)
  }

  const handleDropSection = (event: React.DragEvent<HTMLDivElement>, index: number) => {
    event.preventDefault()
    if (dragIndex === null) return
    const position =
      dropTarget && dropTarget.index === index ? dropTarget.position : "bottom"
    if (dragIndex !== index) moveSectionWithinSkill(dragIndex, index, position)
    setDragIndex(null)
    setDropTarget(null)
  }

  const handleDragEnd = () => {
    setDragIndex(null)
    setDropTarget(null)
  }

  /** Manually renumber every question across the exam (1..N per skill). */
  const handleRenumberAll = () => {
    if (!exam) return
    const nextSections = renumberEverything(exam.sections)
    const total = nextSections.reduce(
      (acc, section) => acc + countSectionQuestions(section),
      0
    )
    setExam({ ...exam, sections: nextSections })
    markDirty()
    toast.success(`Đã đánh số lại toàn bộ ${total} câu hỏi theo thứ tự chuẩn`)
  }

  const handlePublish = () => {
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
    doPublish()
  }

  const doPublish = async () => {
    if (saveTimer.current || dirtyRef.current) {
      await doSave({ force: true })
      if (dirtyRef.current) return
    }
    try {
      await publishMutation.mutateAsync()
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
        toast.error(err instanceof ApiError ? err.message : "Không thể xuất bản đề.")
      }
    }
  }

  const grouped = SKILL_ORDER.map((skill) => ({
    skill,
    sections: (exam?.sections ?? [])
      .map((section, index) => ({ section, index }))
      .filter((x) => x.section.skill === skill),
  })).filter((g) => g.sections.length > 0)

  // ----- Loading & error -----
  if (examQuery.isLoading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] flex-col">
        <div className="sticky top-16 z-10 -mx-8 -mt-8 flex items-center justify-between gap-3 border-b border-border bg-background/95 px-8 py-3 backdrop-blur-md">
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-8 w-56" />
        </div>
        <div className="mt-5 grid flex-1 grid-cols-1 gap-5 lg:grid-cols-[15rem_1fr_18rem]">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    )
  }

  if (examQuery.isError || !exam) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <Card className="border-border shadow-xs">
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <p className="text-sm font-medium text-foreground">Không tải được trình soạn đề</p>
            <p className="text-xs text-muted-foreground">
              {examQuery.error instanceof ApiError
                ? examQuery.error.message
                : "Đề không tồn tại hoặc bạn không có quyền chỉnh sửa."}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs font-medium"
                onClick={() => examQuery.refetch()}
              >
                <IconRefresh size={14} />
                <span>Thử lại</span>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href={examQuery.data?.kind === "practice" ? "/teacher/practices" : "/teacher/exams"}>
                  Quay lại danh sách
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!exam) return null

  const deleteTarget =
    deleteTargetIndex !== null ? exam.sections[deleteTargetIndex] : undefined

  return (
    <div
      className={cn(
        "flex flex-col",
        focusMode
          ? "fixed inset-0 z-50 min-h-0 overflow-y-auto bg-background p-4 sm:p-6 lg:p-8"
          : "min-h-[calc(100vh-4rem)]"
      )}
    >
      {/* Header */}
      <div
        className={cn(
          "flex flex-col gap-3 border-b border-border bg-background/95 py-3 backdrop-blur-md lg:flex-row lg:items-center lg:justify-between",
          focusMode
            ? "sticky top-0 z-30 -mx-4 -mt-4 mb-4 px-4 sm:-mx-6 sm:-mt-6 sm:px-6 lg:-mx-8 lg:-mt-8 lg:px-8"
            : "-mx-8 -mt-8 px-8"
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link href={exam.kind === "practice" ? "/teacher/practices" : "/teacher/exams"}>
              <IconChevronLeft size={18} />
            </Link>
          </Button>
          <div className="min-w-0">
            <Input
              value={exam.title}
              onChange={(e) => updateExam({ title: e.target.value })}
              className="h-8 max-w-sm border-transparent bg-transparent px-1 font-heading text-lg font-bold shadow-none hover:border-border focus-visible:border-border"
            />
            <div className="flex items-center gap-2 pl-1">
              <Badge variant={exam.kind === "practice" ? "secondary" : "outline"} className="text-[10px]">
                {exam.kind === "practice" ? "Luyện tập" : "Đề thi"}
              </Badge>
              <Badge variant={status === "published" ? "default" : "outline"} className="text-[10px]">
                {status === "published" ? "Đã xuất bản" : status === "closed" ? "Đã đóng" : "Nháp"}
              </Badge>
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                {saveStatus === "saving" ? (
                  <>
                    <IconSparkles size={11} className="animate-pulse" /> Đang lưu…
                  </>
                ) : saveStatus === "pending" ? (
                  <button
                    type="button"
                    onClick={() => setSaveConfirmOpen(true)}
                    className="flex items-center gap-1 text-amber-600 hover:underline"
                  >
                    <IconAlertTriangle size={11} /> Có thay đổi chưa lưu
                  </button>
                ) : saveStatus === "error" ? (
                  <button
                    type="button"
                    onClick={() => void handleExplicitSave()}
                    className="flex items-center gap-1 text-amber-600 hover:underline"
                  >
                    <IconAlertTriangle size={11} /> Chưa lưu · Thử lại
                  </button>
                ) : (
                  <>
                    <IconCircleCheck size={11} />
                    {lastSavedAt
                      ? ` Đã lưu ${String(lastSavedAt.getHours()).padStart(2, "0")}:${String(lastSavedAt.getMinutes()).padStart(2, "0")}`
                      : " Đã lưu"}
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {focusMode && (
            <RichTextFormatBar
              containerRef={workspaceRef}
              disabled={examReadonly}
            />
          )}
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setFocusMode((value) => !value)}
            title={focusMode ? "Thoát chế độ toàn màn hình (Esc)" : "Bật chế độ toàn màn hình"}
          >
            {focusMode ? <IconMinimize size={15} /> : <IconMaximize size={15} />}
            <span className="hidden sm:inline">
              {focusMode ? "Thoát toàn màn hình" : "Toàn màn hình"}
            </span>
          </Button>
          {exam.kind === "practice" && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => setCurriculumOpen(true)}
            >
              <IconBook size={15} />
              <span>Lộ trình</span>
              {exam.curriculum?.collectionName && (
                <Badge variant="secondary" className="ml-1 text-[10px] font-normal">
                  {exam.curriculum.collectionName}
                </Badge>
              )}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setResourcesOpen(true)}
          >
            <IconSparkles size={15} />
            <span>Học liệu sau nộp</span>
            {((resources?.vocabularyItems?.length ?? 0) > 0 ||
              Boolean(resources?.solutionVideoUrl) ||
              Boolean(resources?.solutionDocumentUrl) ||
              Boolean(resources?.solutionNotes)) && (
              <span className="size-2 rounded-full bg-primary" />
            )}
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" asChild>
            <Link href={`/teacher/exams/${examId}/preview`}>
              <IconEye size={15} /> Xem trước
            </Link>
          </Button>
          {status === "draft" ? (
            <Button
              variant="default"
              size="sm"
              className="gap-1.5 font-semibold"
              onClick={handlePublish}
              disabled={publishMutation.isPending}
            >
              <IconUpload size={15} />
              {publishMutation.isPending ? "Đang xuất bản…" : "Xuất bản đề"}
            </Button>
          ) : (
            <Button
              variant="default"
              size="sm"
              className="gap-1.5 font-semibold"
              onClick={() => void handleExplicitSave()}
              disabled={updateMutation.isPending}
            >
              <IconCircleCheck size={15} />
              {updateMutation.isPending ? "Đang lưu…" : "Lưu thay đổi"}
            </Button>
          )}
        </div>
      </div>

      {status !== "draft" && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <IconAlertTriangle size={18} className="mt-0.5 text-primary" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                {status === "closed"
                  ? "Đề đã đóng nhưng vẫn có thể chỉnh sửa"
                  : "Đề đang xuất bản — chỉnh sửa áp dụng ngay"}
              </p>
              <p className="text-xs text-muted-foreground">
                {attemptsCount > 0
                  ? `${attemptsCount} lượt làm bài đã bắt đầu. Kết quả đã nộp được giữ nguyên (ảnh chụp lúc nộp), nội dung mới chỉ áp dụng cho lượt đang làm và lượt sau.`
                  : "Chưa có học sinh làm bài. Nội dung mới áp dụng cho mọi lượt làm sau khi lưu."}
              </p>
              {activeAttemptsCount > 0 && (
                <p className="flex items-start gap-1.5 text-xs font-medium text-amber-600">
                  <IconAlertTriangle size={13} className="mt-0.5 shrink-0" />
                  {activeAttemptsCount} học sinh đang làm bài. Thay đổi nội dung sẽ hiển thị
                  ngay trên máy của họ; bấm “Lưu thay đổi” để xác nhận.
                </p>
              )}
            </div>
          </div>
          {saveStatus === "pending" && (
            <Button
              size="sm"
              className="shrink-0 gap-1.5"
              onClick={() => void handleExplicitSave()}
              disabled={updateMutation.isPending}
            >
              <IconCircleCheck size={14} />
              Lưu thay đổi
            </Button>
          )}
        </div>
      )}

      {/* 3-column layout */}
      <div className="mt-5 grid flex-1 grid-cols-1 gap-5 lg:grid-cols-[15rem_1fr_18rem]">
        {/* Outline */}
        <ExamBuilderSidebar
          exam={exam}
          examReadonly={examReadonly}
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          onRenumberAll={handleRenumberAll}
          onAddSection={addSection}
          onDuplicateSection={duplicateSection}
          onRequestRemoveSection={requestRemoveSection}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDropSection={handleDropSection}
          dropTarget={dropTarget}
          dragIndex={dragIndex}
          grouped={grouped}
          skillIcon={SKILL_ICON}
          skillLabel={SKILL_LABEL}
          maxParts={MAX_PARTS}
          skillOrder={SKILL_ORDER}
        />

        {/* Workspace */}
        <div ref={workspaceRef} className="min-w-0 space-y-4">
          {!focusMode && (
            <div className="sticky top-14 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background/95 px-3 py-2 shadow-xs backdrop-blur-md">
              <RichTextFormatBar
                containerRef={workspaceRef}
                disabled={examReadonly}
              />
              <span className="ml-auto hidden text-[11px] text-muted-foreground sm:inline">
                Bôi đen chữ trong ô soạn thảo rồi bấm định dạng
              </span>
            </div>
          )}
          {!active ? (
            <Card className="border-dashed border-border shadow-none">
              <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
                <IconBook size={32} className="text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Chưa có phần nào. Thêm một phần từ cột bên trái để bắt đầu.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card className="border-border shadow-xs">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    {React.createElement(SKILL_ICON[active.skill], { size: 16, className: "text-primary" })}
                    <CardTitle className="font-heading text-sm font-bold">
                      {SKILL_LABEL[active.skill]} · {active.title}
                    </CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      disabled={examReadonly}
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => requestRemoveSection(activeIndex)}
                    >
                      <IconTrash size={15} />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_11rem]">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Tiêu đề phần</Label>
                      <Input
                        value={active.title}
                        disabled={examReadonly}
                        onChange={(e) => updateSection(activeIndex, { title: e.target.value })}
                        className="h-9 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">
                        {active.skill === "reading"
                          ? "Số Passage"
                          : active.skill === "listening"
                            ? "Số Part"
                            : "Số Task"}
                      </Label>
                      <select
                        value={active.part}
                        disabled={examReadonly}
                        aria-label="Chọn phần thi"
                        onChange={(e) => {
                          const nextPart = Number(e.target.value)
                          const nextTitle = isDefaultSectionTitle(active.skill, active.title)
                            ? defaultSectionTitle(active.skill, nextPart)
                            : active.title
                          setExam((prev) => {
                            if (!prev) return prev
                            const nextSections = prev.sections.map((s, idx) =>
                              idx === activeIndex ? { ...s, part: nextPart, title: nextTitle } : s
                            )
                            const shouldSyncCurriculum =
                              prev.kind === "practice" &&
                              nextSections.length === 1 &&
                              active.skill !== "writing"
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
                        }}
                        className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                      >
                        {Array.from({ length: MAX_PARTS[active.skill] }, (_, idx) => idx + 1).map(
                          (num) => {
                            const usedByOther = exam.sections.some(
                              (s, idx) =>
                                idx !== activeIndex && s.skill === active.skill && s.part === num
                            )
                            const label =
                              active.skill === "reading"
                                ? `Passage ${num}`
                                : active.skill === "listening"
                                  ? `Part ${num}`
                                  : `Task ${num}`
                            return (
                              <option key={num} value={num} disabled={usedByOther}>
                                {label}
                                {usedByOther ? " (đã có)" : ""}
                              </option>
                            )
                          }
                        )}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Hướng dẫn</Label>
                    {RICH_EDITOR_ENABLED ? (
                      <RichTextEditor
                        key={`section-instructions-${active.id ?? activeIndex}`}
                        value={active.instructionsDoc ?? null}
                        legacyText={active.instructions ?? ""}
                        disabled={examReadonly}
                        compact
                        minHeight={72}
                        placeholder="VD: Questions 1–10. Complete the notes below..."
                        ariaLabel="Hướng dẫn của phần"
                        onChange={(doc, plainText) =>
                          updateSection(activeIndex, {
                            instructionsDoc: doc,
                            instructions: plainText,
                          })
                        }
                      />
                    ) : (
                      <Textarea
                        value={active.instructions ?? ""}
                        disabled={examReadonly}
                        onChange={(e) => updateSection(activeIndex, { instructions: e.target.value })}
                        placeholder="VD: Questions 1–10. Complete the notes below..."
                        rows={2}
                        className="resize-none text-sm"
                      />
                    )}
                  </div>

                  {active.skill === "listening" && (
                    <div className="space-y-2">
                      <Label className="text-xs">Audio của phần</Label>
                      <div className="space-y-2">
                        {activeAudio.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 px-3 py-2"
                          >
                            <IconMusic size={16} className="text-primary" />
                            <span className="flex-1 truncate text-xs font-medium">{m.originalName}</span>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              disabled={examReadonly}
                              className="text-muted-foreground hover:text-destructive"
                              onClick={() =>
                                updateSection(activeIndex, {
                                  media: activeMedia.filter((x) => x.id !== m.id),
                                })
                              }
                            >
                              <IconTrash size={14} />
                            </Button>
                          </div>
                        ))}
                        {activeAudio.length === 0 &&
                          activeMedia.length === 0 &&
                          (active.mediaIds ?? []).length > 0 && (
                          <p className="text-xs text-muted-foreground">
                            {active.mediaIds!.length} tệp audio đã gắn (id: {active.mediaIds!.join(", ")})
                          </p>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={examReadonly}
                          className="gap-1.5 text-xs"
                          onClick={() => setMediaPickerOpen(true)}
                        >
                          <IconPlus size={13} /> Chọn audio từ thư viện
                        </Button>
                      </div>
                    </div>
                  )}

                  {active.skill === "reading" && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">Nội dung bài đọc (đánh nhãn đoạn A / B / C)</Label>
                        <button
                          type="button"
                          className="text-[11px] font-medium text-primary hover:underline"
                          onClick={() => setPassagePreview((v) => !v)}
                        >
                          {passagePreview ? "Chỉnh sửa" : "Xem trước"}
                        </button>
                      </div>
                      {passagePreview ? (
                        <div className="rounded-xl border border-border bg-card p-4">
                          {active.passageDoc ? (
                            <RichDocView doc={active.passageDoc} />
                          ) : (
                            <div className="prose prose-sm max-w-none leading-relaxed">
                              {(active.passageText ?? "").split(/\n{2,}/).map((para, i) => (
                                <p key={i} className="whitespace-pre-line text-sm">
                                  <RichText text={para} />
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : RICH_EDITOR_ENABLED ? (
                        <RichTextEditor
                          key={`section-passage-${active.id ?? activeIndex}`}
                          value={active.passageDoc ?? null}
                          legacyText={active.passageText ?? ""}
                          disabled={examReadonly}
                          minHeight={280}
                          placeholder={"Paragraph A\nNội dung đoạn A...\n\nParagraph B\nNội dung đoạn B..."}
                          ariaLabel="Nội dung bài đọc"
                          onChange={(doc, plainText) =>
                            updateSection(activeIndex, {
                              passageDoc: doc,
                              passageText: plainText,
                            })
                          }
                        />
                      ) : (
                        <Textarea
                          value={active.passageText ?? ""}
                          disabled={examReadonly}
                          onChange={(e) => updateSection(activeIndex, { passageText: e.target.value })}
                          placeholder={"Paragraph A\nNội dung đoạn A...\n\nParagraph B\nNội dung đoạn B..."}
                          rows={10}
                          className="resize-y text-sm leading-relaxed"
                        />
                      )}
                    </div>
                  )}

                  {active.skill === "writing" && (
                    <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
                      Writing sử dụng câu hỏi dạng <span className="font-mono">writing_task_1</span> /{" "}
                      <span className="font-mono">writing_task_2</span>. Thêm chúng ở danh sách câu hỏi bên dưới.
                    </div>
                  )}

                  {/* Section illustration (all skills) */}
                  <div className="space-y-2">
                    <Label className="text-xs">Ảnh minh hoạ của phần</Label>
                    <div className="space-y-2">
                      {activeImages.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 px-3 py-2"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={m.url}
                            alt={m.originalName || "Ảnh minh hoạ"}
                            className="h-12 w-16 shrink-0 rounded-md border border-border object-cover"
                          />
                          <span className="flex-1 truncate text-xs font-medium">
                            {m.originalName || "Ảnh minh hoạ"}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            disabled={examReadonly}
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() =>
                              updateSection(activeIndex, {
                                media: activeMedia.filter((x) => x.id !== m.id),
                              })
                            }
                          >
                            <IconTrash size={14} />
                          </Button>
                        </div>
                      ))}
                      {activeImages.length === 0 &&
                        activeMedia.length === 0 &&
                        (active.mediaIds ?? []).length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          {active.mediaIds!.length} tệp đã gắn (id: {active.mediaIds!.join(", ")})
                        </p>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={examReadonly}
                        className="gap-1.5 text-xs"
                        onClick={() => setImagePickerOpen(true)}
                      >
                        <IconPlus size={13} /> Chọn ảnh minh hoạ
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Question Groups */}
              <Card className="border-border shadow-xs">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <CardTitle className="font-heading text-sm font-bold">
                    Nhóm câu hỏi ({(active.questionGroups ?? []).reduce(
                      (acc, g) => acc + g.questions.length,
                      0
                    )}{" "}
                    câu trong {(active.questionGroups ?? []).length} nhóm)
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={examReadonly}
                      onClick={() => setBankOpen(true)}
                      className="gap-1.5 text-xs"
                    >
                      <IconSparkles size={13} /> Từ ngân hàng
                    </Button>
                    <Button
                      size="sm"
                      disabled={examReadonly}
                      onClick={() => setGroupTypePickerOpen(true)}
                      className="gap-1.5 text-xs"
                    >
                      <IconPlus size={13} /> Thêm nhóm câu hỏi
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-3">
                  {(active.questionGroups ?? []).length === 0 ? (
                    <div className="flex flex-col items-center gap-2 py-10 text-center">
                      <IconAlertTriangle size={26} className="text-amber-600" />
                      <p className="text-sm text-muted-foreground">
                        Phần này chưa có nhóm câu hỏi. Thêm từ ngân hàng hoặc tạo nhóm mới.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {(active.questionGroups ?? []).map((group) => (
                        <QuestionGroupEditor
                          key={group.id}
                          group={group}
                          examReadonly={examReadonly}
                          numbering={numbering}
                          onUpdateGroup={(patch) => updateQuestionGroup(group.id, patch)}
                          onRemoveGroup={() => removeQuestionGroup(group.id)}
                          onAddQuestion={() => addQuestionToGroup(group.id)}
                          onEnsureQuestionCount={(count) =>
                            ensureQuestionCountInGroup(group.id, count)
                          }
                          onRemoveQuestion={(qId) => removeQuestionFromGroup(group.id, qId)}
                          onUpdateQuestion={(qId, patch) => updateQuestionInGroup(group.id, qId, patch)}
                          onSaveToBank={() => void saveGroupToBank(group)}
                          savingToBank={savingBankId === group.id}
                        />
                      ))}
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={examReadonly}
                        onClick={() => setGroupTypePickerOpen(true)}
                        className="w-full gap-1.5 text-xs"
                      >
                        <IconPlus size={13} /> Thêm nhóm câu hỏi mới
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Settings + Checklist */}
        <div className="space-y-4">
          <Card className="border-border shadow-xs">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-heading text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Cài đặt đề
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Thời lượng (phút)</Label>
                <Input
                  type="number"
                  value={exam.durationMinutes}
                  disabled={examReadonly}
                  onChange={(e) => updateExam({ durationMinutes: Number(e.target.value) })}
                  className="h-9 font-mono text-sm"
                />
              </div>
              <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/20 p-3">
                <Checkbox
                  id="disable-text-selection"
                  checked={exam.disableTextSelection === true}
                  onCheckedChange={(checked) =>
                    updateExam({ disableTextSelection: checked === true })
                  }
                  disabled={status === "closed"}
                  className="mt-0.5"
                />
                <div className="space-y-0.5">
                  <Label
                    htmlFor="disable-text-selection"
                    className="cursor-pointer text-xs"
                  >
                    Chặn sao chép văn bản
                  </Label>
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    Học sinh vẫn có thể bôi đen để highlight/ghi chú, nhưng không
                    thể sao chép, cắt hoặc dán.
                  </p>
                </div>
              </div>
              {ENABLE_PREMIUM_TIERS && (
                <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/20 p-3">
                  <Checkbox
                    id="exam-is-premium"
                    checked={exam.isPremium === true}
                    onCheckedChange={(checked) =>
                      updateExam({ isPremium: checked === true })
                    }
                    disabled={status === "closed"}
                    className="mt-0.5"
                  />
                  <div className="space-y-0.5">
                    <Label
                      htmlFor="exam-is-premium"
                      className="cursor-pointer text-xs"
                    >
                      Đề Premium (chỉ tài khoản Premium)
                    </Label>
                    <p className="text-[11px] leading-snug text-muted-foreground">
                      Học viên Free sẽ thấy nhãn PRO và cần nâng cấp khi chọn đề
                      này ở danh mục luyện tập (bài tập giao vẫn mở bình thường).
                    </p>
                  </div>
                </div>
              )}
              {exam.sections.some((s) => s.skill === "listening") && (
                <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-semibold">
                      Audio chung cho toàn bộ bài Listening (phát liên tục 4 Part)
                    </Label>
                    <p className="text-[11px] leading-snug text-muted-foreground">
                      Dùng 1 file audio duy nhất cho cả bài Nghe. Học sinh chuyển
                      qua lại giữa Part 1–4 mà âm thanh không bị dừng hay phát lại.
                    </p>
                  </div>
                  {exam.listeningAudioMediaId || exam.listeningAudio?.url ? (
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2">
                      <IconMusic size={15} className="shrink-0 text-primary" />
                      <span className="min-w-0 flex-1 truncate text-xs font-medium">
                        {exam.listeningAudio?.originalName ||
                          `Audio chung (${exam.listeningAudioMediaId})`}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={examReadonly}
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() =>
                          updateExam({
                            listeningAudioMediaId: null,
                            listeningAudio: null,
                          })
                        }
                        title="Gỡ audio chung"
                      >
                        <IconTrash size={14} />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={examReadonly}
                      className="gap-1.5 text-xs"
                      onClick={() => setSharedAudioPickerOpen(true)}
                    >
                      <IconPlus size={13} /> Chọn audio chung từ thư viện
                    </Button>
                  )}
                </div>
              )}
              {exam.kind === "practice" ? (
                <p className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
                  Bài luyện tập luôn hiển thị số câu đúng / sai / bỏ trống và
                  không quy đổi sang band IELTS.
                </p>
              ) : (
                <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Cách hiển thị điểm</Label>
                    <select
                      value={exam.scoringMode ?? "band"}
                      disabled={examReadonly}
                      onChange={(e) => {
                        const scoringMode = e.target.value as "band" | "raw"
                        updateExam({
                          scoringMode,
                          bandConversion:
                            scoringMode === "band"
                              ? exam.bandConversion ?? {
                                  mode: "auto",
                                  readingType: "academic",
                                }
                              : undefined,
                        })
                      }}
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                      <option value="raw">Không convert — điểm thô</option>
                      <option value="band">Convert sang band IELTS</option>
                    </select>
                  </div>

                  {(exam.scoringMode ?? "band") === "band" && (
                    <>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Bảng quy đổi</Label>
                        <select
                          value={exam.bandConversion?.mode ?? "auto"}
                          disabled={examReadonly}
                          onChange={(e) => {
                            const mode = e.target.value as "auto" | "custom"
                            updateExam({
                              bandConversion: {
                                mode,
                                readingType:
                                  exam.bandConversion?.readingType ?? "academic",
                                listeningThresholds:
                                  exam.bandConversion?.listeningThresholds,
                                readingThresholds:
                                  exam.bandConversion?.readingThresholds,
                              },
                            })
                          }}
                          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                        >
                          <option value="auto">Tự động — bảng chuẩn của app</option>
                          <option value="custom">Tùy chỉnh — giáo viên tự nhập</option>
                        </select>
                      </div>

                      {(exam.bandConversion?.mode ?? "auto") === "auto" ? (
                        <div className="space-y-1.5">
                          <Label className="text-xs">Reading conversion</Label>
                          <select
                            value={exam.bandConversion?.readingType ?? "academic"}
                            disabled={examReadonly}
                            onChange={(e) =>
                              updateExam({
                                bandConversion: {
                                  mode: "auto",
                                  readingType: e.target.value as
                                    | "academic"
                                    | "general",
                                },
                              })
                            }
                            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                          >
                            <option value="academic">IELTS Academic Reading</option>
                            <option value="general">IELTS General Reading</option>
                          </select>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full"
                          disabled={examReadonly}
                          onClick={() => setBandDialogOpen(true)}
                        >
                          Cấu hình bảng Listening / Reading
                        </Button>
                      )}
                    </>
                  )}
                </div>
              )}
              <div className="space-y-1.5">
                <Label className="text-xs">Mở lúc</Label>
                <Input
                  type="datetime-local"
                  value={openAt}
                  disabled={examReadonly}
                  onChange={(e) => {
                    setOpenAt(e.target.value)
                    markDirty()
                  }}
                  className="h-9 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Đóng lúc</Label>
                <Input
                  type="datetime-local"
                  value={closeAt}
                  disabled={examReadonly}
                  onChange={(e) => {
                    setCloseAt(e.target.value)
                    markDirty()
                  }}
                  className="h-9 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Mô tả</Label>
                <Textarea
                  value={exam.description ?? ""}
                  disabled={status === "closed"}
                  onChange={(e) => updateExam({ description: e.target.value })}
                  rows={3}
                  className="resize-none text-sm"
                />
              </div>

              {/* Banner / Ảnh bìa đề thi */}
              <div className="space-y-1.5 pt-2 border-t border-border/60">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Ảnh bìa / Banner đề thi</Label>
                  {exam.bannerUrl && !examReadonly && (
                    <button
                      type="button"
                      onClick={() => updateExam({ bannerUrl: null })}
                      className="text-[11px] text-destructive hover:underline cursor-pointer"
                    >
                      Xóa ảnh
                    </button>
                  )}
                </div>

                {exam.bannerUrl ? (
                  <div className="relative group overflow-hidden rounded-lg border border-border bg-muted/20">
                    <Image
                      src={exam.bannerUrl}
                      alt="Banner đề thi"
                      width={1200}
                      height={224}
                      unoptimized
                      className="w-full h-28 object-cover transition-transform group-hover:scale-105"
                    />
                    {!examReadonly && (
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          className="h-7 text-xs font-semibold gap-1 shadow-md"
                          onClick={() => setBannerPickerOpen(true)}
                        >
                          <IconPhoto size={13} /> Thay đổi
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={examReadonly}
                    onClick={() => setBannerPickerOpen(true)}
                    className="w-full h-20 border-dashed border-border hover:border-primary/60 flex flex-col items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <IconPhoto size={18} className="text-muted-foreground" />
                    <span>+ Tải lên hoặc chọn ảnh banner</span>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-xs">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center justify-between font-heading text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Kiểm tra hợp lệ
                <Badge variant={errors.length ? "destructive" : warnings.length ? "outline" : "default"}>
                  {errors.length
                    ? `${errors.length} lỗi`
                    : warnings.length
                      ? `${warnings.length} cảnh báo`
                      : "Hợp lệ"}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 p-4">
              {issues.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2.5 text-xs font-medium text-primary">
                  <IconCircleCheck size={15} />
                  Đề đã sẵn sàng xuất bản!
                </div>
              ) : (
                issues.map((issue, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => issue.sectionIndex !== undefined && setActiveIndex(issue.sectionIndex)}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors",
                      issue.level === "error"
                        ? "bg-destructive/10 text-destructive"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-500"
                    )}
                  >
                    <IconAlertTriangle size={13} className="mt-0.5 shrink-0" />
                    <span>{issue.message}</span>
                  </button>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Delete section confirmation */}
      <AlertDialog
        open={deleteTargetIndex !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetIndex(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá phần này?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget ? (
                <>
                  Bạn sắp xoá{" "}
                  <span className="font-semibold text-foreground">{deleteTarget.title}</span>
                  {countSectionQuestions(deleteTarget) > 0
                    ? ` cùng ${countSectionQuestions(deleteTarget)} câu hỏi`
                    : ""}
                  {((deleteTarget.media ?? []).length > 0 ||
                    (deleteTarget.mediaIds?.length ?? 0) > 0)
                    ? " và media đã gắn"
                    : ""}
                  . Hành động này không thể hoàn tác.
                </>
              ) : (
                ""
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Quay lại</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleteTargetIndex !== null) performRemoveSection(deleteTargetIndex)
              }}
            >
              Xoá phần
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bank sheet */}
      <BankGroupSheet
        open={bankOpen}
        onOpenChange={setBankOpen}
        section={active}
        onAddGroups={addGroupsFromBank}
      />

      <MediaPicker
        open={mediaPickerOpen}
        onOpenChange={setMediaPickerOpen}
        type="audio"
        onSelect={(asset) => {
          if (!active) return
          const item: MediaItem = { id: asset.id, url: asset.url, type: "audio", originalName: asset.originalName }
          updateSection(activeIndex, { media: [...(active.media ?? []), item] })
        }}
      />

      <MediaPicker
        open={sharedAudioPickerOpen}
        onOpenChange={setSharedAudioPickerOpen}
        type="audio"
        onSelect={(asset) => {
          updateExam({
            listeningAudioMediaId: asset.id,
            listeningAudio: {
              id: asset.id,
              url: asset.url,
              type: "audio",
              originalName: asset.originalName,
            },
          })
        }}
      />

      <MediaPicker
        open={imagePickerOpen}
        onOpenChange={setImagePickerOpen}
        type="image"
        onSelect={(asset) => {
          if (!active) return
          if ((active.media ?? []).some((m) => m.id === asset.id)) {
            toast.info("Ảnh này đã được gắn vào phần.")
            return
          }
          const item: MediaItem = { id: asset.id, url: asset.url, type: "image", originalName: asset.originalName }
          updateSection(activeIndex, { media: [...(active.media ?? []), item] })
          toast.success("Đã gắn ảnh minh hoạ cho phần.")
        }}
      />

      <MediaPicker
        open={bannerPickerOpen}
        onOpenChange={setBannerPickerOpen}
        type="image"
        onSelect={(asset) => {
          updateExam({ bannerUrl: asset.url })
          setBannerPickerOpen(false)
          toast.success("Đã cập nhật ảnh banner cho đề thi!")
        }}
      />

      {/* Publish warnings confirm */}
      <Dialog open={publishConfirmOpen} onOpenChange={setPublishConfirmOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">Xuất bản đề thi?</DialogTitle>
            <DialogDescription className="text-xs">
              Còn {warnings.length} cảnh báo chưa xử lý. Bạn vẫn có thể xuất bản sau khi xác nhận.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {warnings.map((w, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-500">
                <IconAlertTriangle size={13} className="mt-0.5" /> {w.message}
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPublishConfirmOpen(false)}>Quay lại</Button>
            <Button onClick={() => void doPublish()} className="font-semibold">Vẫn xuất bản</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Errors dialog */}
      <Dialog open={errorsOpen} onOpenChange={setErrorsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">Chưa thể xuất bản</DialogTitle>
            <DialogDescription className="text-xs">
              Vui lòng xử lý {errors.length} lỗi bắt buộc trước khi xuất bản.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {errors.map((e, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  if (e.sectionIndex !== undefined) setActiveIndex(e.sectionIndex)
                  setErrorsOpen(false)
                }}
                className="flex w-full items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-left text-xs text-destructive"
              >
                <IconAlertTriangle size={13} className="mt-0.5" /> {e.message}
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button onClick={() => setErrorsOpen(false)}>Đã hiểu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Success + assign */}
      <Dialog open={successOpen} onOpenChange={setSuccessOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <IconCircleCheck size={30} />
            </div>
            <DialogTitle className="text-center font-heading text-lg font-bold">
              Xuất bản {exam.kind === "practice" ? "bài luyện tập" : "đề thi"} thành công!
            </DialogTitle>
            <DialogDescription className="text-center text-xs">
              {exam.title} đã sẵn sàng.{" "}
              {exam.kind === "practice"
                ? "Học sinh có thể tự do vào luyện tập từ danh mục lộ trình."
                : "Bạn có muốn giao bài cho học sinh ngay không?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-center">
            {exam.kind === "practice" ? (
              <Button onClick={() => setSuccessOpen(false)}>Hoàn tất</Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setSuccessOpen(false)}>Để sau</Button>
                <Button
                  className="gap-2 font-semibold"
                  onClick={() => {
                    setSuccessOpen(false)
                    setAssignOpen(true)
                  }}
                >
                  <IconCheck size={16} /> Giao bài ngay
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AssignDialog open={assignOpen} onOpenChange={setAssignOpen} initialExamId={examId} />

      {/* Live exam + students mid-attempt: saving pushes content to them at once. */}
      <AlertDialog open={saveConfirmOpen} onOpenChange={setSaveConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Lưu thay đổi khi đang có học sinh làm bài?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-xs text-muted-foreground">
                <p>
                  Hiện có <span className="font-semibold text-foreground">{activeAttemptsCount}</span>{" "}
                  học sinh đang làm bài. Nội dung mới sẽ được áp dụng ngay trên màn hình
                  của các em, nhưng đồng hồ và các câu trả lời đã nhập vẫn được giữ nguyên.
                </p>
                <p>
                  Câu hỏi bị xoá sẽ làm mất câu trả lời tương ứng của học sinh đang làm.
                  Kết quả đã nộp trước đó không bị ảnh hưởng.
                </p>
                <p className="font-medium text-foreground">
                  Bạn có chắc muốn lưu nội dung mới?
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updateMutation.isPending}>Huỷ</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void confirmSave()
              }}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "Đang lưu…" : "Lưu và áp dụng ngay"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Curriculum Dialog */}
      <ExamCurriculumDialog
        open={curriculumOpen}
        onOpenChange={setCurriculumOpen}
        examId={examId}
        curriculum={exam.curriculum}
        onSuccess={(curriculum) => {
          setExam((prev) => {
            if (!prev) return prev
            const nextPart = curriculum.part
            const shouldSyncSection =
              prev.kind === "practice" &&
              prev.sections.length === 1 &&
              prev.sections[0].skill !== "writing" &&
              typeof nextPart === "number" &&
              nextPart >= 1 &&
              nextPart <= MAX_PARTS[prev.sections[0].skill]
            const nextExam: BuilderExam = {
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
            latestRef.current = { ...latestRef.current, exam: nextExam }
            return nextExam
          })
          resyncPendingRef.current = true
          void examQuery.refetch()
        }}
      />

      {/* Resources Dialog */}
      <ExamResourcesDialog
        open={resourcesOpen}
        onOpenChange={setResourcesOpen}
        examId={examId}
        resources={resources}
        onSuccess={(updatedResources) => {
          setResources(updatedResources)
          resyncPendingRef.current = true
          void examQuery.refetch()
        }}
      />

      {/* Band conversion Dialog */}
      <BandConversionDialog
        open={bandDialogOpen}
        onOpenChange={setBandDialogOpen}
        value={
          exam.bandConversion ?? {
            mode: "auto",
            readingType: "academic",
          }
        }
        defaults={examQuery.data?.bandConversionDefaults}
        onSave={(listening: BandThreshold[], reading: BandThreshold[]) => {
          updateExam({
            bandConversion: {
              mode: "custom",
              readingType: exam.bandConversion?.readingType ?? "academic",
              listeningThresholds: listening,
              readingThresholds: reading,
            },
          })
        }}
      />

      {/* Question Group Type Picker */}
      <QuestionTypePickerDialog
        open={groupTypePickerOpen}
        onOpenChange={setGroupTypePickerOpen}
        activeSection={active}
        onSelectType={addQuestionGroup}
      />
    </div>
  )
}

