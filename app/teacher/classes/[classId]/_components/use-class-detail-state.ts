"use client"

import * as React from "react"
import { toast } from "sonner"
import type { SkillBarItem } from "@/components/shared/charts"
import { useClassAnalyticsQuery } from "@/hooks/use-analytics"
import { useTeacherAssignmentsQuery } from "@/hooks/use-assignments"
import { useClassDetailQuery, useRemoveStudentMutation } from "@/hooks/use-classes"
import { formatApiError } from "@/lib/api/error-messages"
import { isGraderModeUser } from "@/lib/api/grading"
import type { ClassRosterStudent } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"
import {
  buildClassCsvContent,
  computeBandDistribution,
  computeTargetAchievement,
  sortRosterByOverall,
} from "../class-detail-helpers"

export function useClassDetailState(classId: string) {
  const user = useAuthStore((s) => s.user)
  const isGrader = isGraderModeUser(user)
  const classQuery = useClassDetailQuery(classId)
  const analyticsQuery = useClassAnalyticsQuery(classId)
  const assignmentsQuery = useTeacherAssignmentsQuery({ classId }, !isGrader)
  const removeMutation = useRemoveStudentMutation(classId)

  const [addOpen, setAddOpen] = React.useState(false)
  const [assignOpen, setAssignOpen] = React.useState(false)
  const [assignTarget, setAssignTarget] = React.useState<string | undefined>(undefined)
  const [progressStudent, setProgressStudent] = React.useState<ClassRosterStudent | null>(null)
  const [removeTarget, setRemoveTarget] = React.useState<ClassRosterStudent | null>(null)

  const klass = classQuery.data

  const roster: ClassRosterStudent[] = React.useMemo(() => {
    const students = classQuery.data?.students ?? []
    const analyticsStudents = analyticsQuery.data?.students ?? []
    const byId = new Map(analyticsStudents.map((s) => [s.student.id, s]))
    return students.map((s) => {
      const stats = byId.get(s.id)
      return {
        id: s.id,
        fullName: s.fullName,
        email: s.email ?? "",
        targetBand: s.targetBand ?? null,
        examDate: s.examDate ?? null,
        daysToExam: s.daysToExam ?? null,
        isExamWithinTwoMonths: s.isExamWithinTwoMonths ?? false,
        attemptsCount: stats?.attempts ?? 0,
        listening: stats?.listening ?? null,
        reading: stats?.reading ?? null,
        writing: stats?.writing ?? null,
        overall: stats?.overall ?? null,
      }
    })
  }, [classQuery.data, analyticsQuery.data])

  const average = analyticsQuery.data?.average ?? {}
  const assignments = assignmentsQuery.data?.items ?? []

  const copy = (text: string, message: string) => {
    const writeText = navigator.clipboard?.writeText
    if (!writeText) {
      toast.error("Trình duyệt không hỗ trợ sao chép tự động.")
      return
    }
    void Promise.resolve(writeText.call(navigator.clipboard, text)).then(
      () => toast.success(message),
      (err: unknown) => {
        console.warn("Failed to copy text to clipboard:", err)
        toast.error("Không thể sao chép. Vui lòng thử lại.")
      }
    )
  }

  const handleExportCSV = () => {
    if (!klass) return
    const csvContent = buildClassCsvContent(roster)
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.setAttribute("href", url)
    link.setAttribute(
      "download",
      `bang-diem-${klass.name.toLowerCase().replace(/\s+/g, "-")}.csv`
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success("Đã xuất bảng điểm lớp học ra file CSV!")
  }

  const handleConfirmRemove = async () => {
    if (!removeTarget) return
    try {
      await removeMutation.mutateAsync(removeTarget.id)
      toast.success(`Đã xoá ${removeTarget.fullName} khỏi lớp`)
      setRemoveTarget(null)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể xoá học sinh. Vui lòng thử lại."))
    }
  }

  const ranking = sortRosterByOverall(roster)
  const skillItems: SkillBarItem[] = [
    { id: "listening", label: "Listening", value: average.listening ?? null, colorVar: "var(--chart-1)" },
    { id: "reading", label: "Reading", value: average.reading ?? null, colorVar: "var(--chart-2)" },
    { id: "writing", label: "Writing", value: average.writing ?? null, colorVar: "var(--chart-3)" },
    { id: "overall", label: "Band trung bình tổng", value: average.overall ?? null, colorVar: "var(--primary)" },
  ]
  const bandDistributionData = computeBandDistribution(roster)
  const targetAchievement = computeTargetAchievement(roster)
  const targetDonutData = [
    { label: "Đạt mục tiêu", value: targetAchievement.achieved, colorVar: "var(--primary)" },
    { label: "Dưới mục tiêu", value: targetAchievement.below, colorVar: "var(--muted)" },
  ]

  return {
    isGrader,
    classQuery,
    analyticsQuery,
    assignmentsQuery,
    removeMutation,
    klass,
    roster,
    average,
    assignments,
    ranking,
    skillItems,
    bandDistributionData,
    targetAchievement,
    targetDonutData,
    addOpen,
    setAddOpen,
    assignOpen,
    setAssignOpen,
    assignTarget,
    setAssignTarget,
    progressStudent,
    setProgressStudent,
    removeTarget,
    setRemoveTarget,
    copy,
    handleExportCSV,
    handleConfirmRemove,
  }
}
