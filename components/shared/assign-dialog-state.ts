"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ApiError } from "@/lib/api/client"
import { useExamsQuery } from "@/hooks/use-exams"
import { useClassesQuery, useClassDetailQuery } from "@/hooks/use-classes"
import {
  useBulkCreateAssignmentMutation,
  useCreateAssignmentMutation,
} from "@/hooks/use-assignments"
import type {
  BulkCreateAssignmentPayload,
  CreateAssignmentPayload,
} from "@/lib/api/assignments"

const DEFAULT_DEADLINE = () => {
  const d = new Date()
  d.setDate(d.getDate() + 7)
  d.setHours(23, 59, 0, 0)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T23:59`
}

export interface UseAssignDialogStateOptions {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialExamId?: string
  initialClassId?: string
  initialStudentId?: string
}

export function useAssignDialogState({
  open,
  onOpenChange,
  initialExamId,
  initialClassId,
  initialStudentId,
}: UseAssignDialogStateOptions) {
  const router = useRouter()

  const examsQuery = useExamsQuery({ status: "published", limit: 100 })
  const classesQuery = useClassesQuery()

  const publishedExams = React.useMemo(
    () => (examsQuery.data?.items ?? []).filter((exam) => exam.purpose !== "placement"),
    [examsQuery.data?.items]
  )
  const classes = React.useMemo(() => classesQuery.data ?? [], [classesQuery.data])

  const [examId, setExamId] = React.useState(initialExamId ?? "")
  const [target, setTarget] = React.useState<"class" | "students">(
    initialStudentId ? "students" : "class"
  )
  const [classIdsState, setClassIdsState] = React.useState<string[] | null>(
    initialClassId ? [initialClassId] : null
  )
  const [rosterClassId, setRosterClassId] = React.useState(initialClassId ?? "")
  const [studentIds, setStudentIds] = React.useState<string[]>(
    initialStudentId ? [initialStudentId] : []
  )
  const [deadline, setDeadline] = React.useState(DEFAULT_DEADLINE())
  const [unlimited, setUnlimited] = React.useState(false)
  const [maxAttempts, setMaxAttempts] = React.useState("1")
  const [shuffle, setShuffle] = React.useState(false)
  const [showScores, setShowScores] = React.useState(true)
  const [advanced, setAdvanced] = React.useState(false)

  const [submitting, setSubmitting] = React.useState(false)
  const [progress, setProgress] = React.useState<{ done: number; total: number } | null>(null)

  const [wasOpen, setWasOpen] = React.useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setExamId(initialExamId ?? "")
      setClassIdsState(initialClassId ? [initialClassId] : null)
      setRosterClassId(initialClassId ?? "")
      setTarget(initialStudentId ? "students" : "class")
      setStudentIds(initialStudentId ? [initialStudentId] : [])
      setProgress(null)
    }
  }

  const effectiveExamId = examId || initialExamId || publishedExams[0]?.id || ""
  const effectiveClassIds = React.useMemo(() => {
    if (classIdsState !== null) return classIdsState
    if (initialClassId) return [initialClassId]
    return classes[0]?.id ? [classes[0].id] : []
  }, [classIdsState, initialClassId, classes])

  const effectiveRosterClassId =
    rosterClassId || initialClassId || effectiveClassIds[0] || classes[0]?.id || ""

  const classDetailQuery = useClassDetailQuery(
    effectiveRosterClassId,
    target === "students" && !!effectiveRosterClassId
  )
  const roster = classDetailQuery.data?.students ?? []

  const selectedExam = publishedExams.find((e) => e.id === effectiveExamId)
  const selectedClasses = classes.filter((c) => effectiveClassIds.includes(c.id))
  const rosterClass = classes.find((c) => c.id === effectiveRosterClassId)
  const recipientCount =
    target === "class"
      ? selectedClasses.reduce((sum, c) => sum + (c.studentsCount ?? 0), 0)
      : studentIds.length

  const createMutation = useCreateAssignmentMutation()
  const bulkCreateMutation = useBulkCreateAssignmentMutation()

  const toggleClass = (id: string) => {
    const next = effectiveClassIds.includes(id)
      ? effectiveClassIds.filter((c) => c !== id)
      : [...effectiveClassIds, id]
    setClassIdsState(next)
  }

  const toggleAllClasses = () => {
    setClassIdsState(
      effectiveClassIds.length === classes.length ? [] : classes.map((c) => c.id)
    )
  }

  const toggleStudent = (id: string) => {
    setStudentIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]))
  }

  const toggleAllStudents = () => {
    setStudentIds(studentIds.length === roster.length ? [] : roster.map((s) => s.id))
  }

  const buildSinglePayload = (options: {
    classId?: string
    studentId?: string
  }): CreateAssignmentPayload => ({
    examId: effectiveExamId,
    ...(selectedExam?.kind === "practice" ? { allowPractice: true } : {}),
    classId: options.classId,
    studentId: options.studentId,
    deadline: unlimited ? undefined : new Date(deadline).toISOString(),
    maxAttempts: Number(maxAttempts),
    shuffleQuestions: shuffle,
    showScoreAfterSubmit: showScores,
  })

  const buildBulkPayload = (): BulkCreateAssignmentPayload => ({
    examId: effectiveExamId,
    ...(selectedExam?.kind === "practice" ? { allowPractice: true } : {}),
    classIds: effectiveClassIds,
    deadline: unlimited ? undefined : new Date(deadline).toISOString(),
    maxAttempts: Number(maxAttempts),
    shuffleQuestions: shuffle,
    showScoreAfterSubmit: showScores,
  })

  const handleSubmit = async () => {
    if (!effectiveExamId) {
      toast.error("Vui lòng chọn đề thi cần giao")
      return
    }
    if (target === "class" && effectiveClassIds.length === 0) {
      toast.error("Vui lòng chọn ít nhất một lớp học")
      return
    }
    if (target === "students" && studentIds.length === 0) {
      toast.error("Vui lòng chọn ít nhất một học sinh")
      return
    }
    if (!unlimited) {
      const parsedDeadline = deadline ? new Date(deadline) : null
      if (!parsedDeadline || Number.isNaN(parsedDeadline.getTime())) {
        toast.error("Vui lòng chọn hạn nộp hợp lệ")
        return
      }
    }

    setSubmitting(true)
    try {
      if (target === "class") {
        if (effectiveClassIds.length === 1) {
          const created = await createMutation.mutateAsync(
            buildSinglePayload({ classId: effectiveClassIds[0] })
          )
          toast.success("Đã giao bài!", {
            description: `${selectedExam?.title} · lớp ${selectedClasses[0]?.name ?? ""}`,
            action: {
              label: "Xem tiến độ",
              onClick: () => router.push(`/teacher/assignments/${created.id}`),
            },
          })
        } else {
          const result = await bulkCreateMutation.mutateAsync(buildBulkPayload())
          toast.success("Đã giao bài!", {
            description: `${selectedExam?.title} · ${result.createdCount} lớp (${recipientCount} học sinh)`,
            action: {
              label: "Xem bài tập",
              onClick: () => router.push("/teacher/assignments"),
            },
          })
        }
        onOpenChange(false)
      } else {
        const total = studentIds.length
        setProgress({ done: 0, total })
        let lastCreatedId: string | null = null
        let successCount = 0
        let failCount = 0
        let abortedByExamStatus = false
        for (let i = 0; i < studentIds.length; i++) {
          try {
            const created = await createMutation.mutateAsync(
              buildSinglePayload({ studentId: studentIds[i] })
            )
            lastCreatedId = created.id
            successCount++
          } catch (err) {
            failCount++
            if (err instanceof ApiError && err.code === "EXAM_NOT_PUBLISHED") {
              abortedByExamStatus = true
              toast.error("Đề chưa xuất bản")
              break
            }
          }
          setProgress({ done: i + 1, total })
        }
        if (successCount === total && failCount === 0) {
          toast.success("Đã giao bài!", {
            description: `${selectedExam?.title} · ${total} học sinh`,
            action: lastCreatedId
              ? {
                  label: "Xem tiến độ",
                  onClick: () => router.push(`/teacher/assignments/${lastCreatedId}`),
                }
              : undefined,
          })
          onOpenChange(false)
        } else if (successCount > 0) {
          toast.warning(`Đã giao ${successCount}/${total} học sinh. Một số học sinh bị lỗi.`)
          onOpenChange(false)
        } else if (!abortedByExamStatus) {
          toast.error("Không thể giao bài cho học sinh nào. Vui lòng thử lại.")
        }
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "EXAM_NOT_PUBLISHED") {
          toast.error("Đề chưa xuất bản")
        } else if (err.code === "VALIDATION_ERROR") {
          toast.error(err.message || "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.")
        } else {
          toast.error(err.message)
        }
      } else {
        toast.error("Không thể giao bài. Vui lòng thử lại.")
      }
    } finally {
      setSubmitting(false)
      setProgress(null)
    }
  }

  return {
    examsLoading: examsQuery.isLoading,
    publishedExams,
    classesLoading: classesQuery.isLoading,
    classes,
    effectiveExamId,
    setExamId,
    target,
    setTarget,
    effectiveClassIds,
    toggleClass,
    toggleAllClasses,
    effectiveRosterClassId,
    onRosterClassChange: (value: string) => {
      setRosterClassId(value)
      setStudentIds([])
    },
    roster,
    rosterLoading: classDetailQuery.isLoading,
    studentIds,
    toggleStudent,
    toggleAllStudents,
    selectedExam,
    selectedClasses,
    rosterClass,
    recipientCount,
    deadline,
    setDeadline,
    unlimited,
    setUnlimited,
    maxAttempts,
    setMaxAttempts,
    shuffle,
    setShuffle,
    showScores,
    setShowScores,
    advanced,
    setAdvanced,
    submitting,
    progress,
    handleSubmit,
  }
}
