"use client"

import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { useCloneExamMutation } from "@/hooks/use-exams"
import { formatApiError } from "@/lib/api/error-messages"
import { closeExamApi, publishExamApi, reopenExamApi } from "@/lib/api/exams"
import { queryKeys } from "@/lib/api/query-keys"
import type { ExamListItem } from "@/lib/api/types"

export function usePracticeExamsActions() {
  const queryClient = useQueryClient()
  const cloneMutation = useCloneExamMutation()

  const [deleteTarget, setDeleteTarget] = React.useState<ExamListItem | null>(null)
  const [closeTarget, setCloseTarget] = React.useState<ExamListItem | null>(null)
  const [isClosing, setIsClosing] = React.useState(false)
  const [curriculumTarget, setCurriculumTarget] =
    React.useState<ExamListItem | null>(null)

  const invalidateCaches = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.teacher() })
    queryClient.invalidateQueries({
      queryKey: queryKeys.dashboard.materialsSummary(),
    })
  }

  const handlePublish = async (item: ExamListItem) => {
    try {
      await publishExamApi(item.id)
      toast.success("Xuất bản bài luyện tập thành công!", {
        description: "Học sinh hiện có thể tự luyện tập bài này trên hệ thống.",
      })
      invalidateCaches()
    } catch (err) {
      toast.error("Không thể xuất bản", {
        description: formatApiError(err, "Vui lòng thử lại."),
      })
    }
  }

  const handleReopen = async (item: ExamListItem) => {
    try {
      const result = await reopenExamApi(item.id)
      toast.success("Đã mở lại bài luyện tập")
      if (result.clearedCloseAt) {
        toast.info("Thời gian đóng đã qua nên đã được xoá. Bài hiện đang mở.")
      }
      invalidateCaches()
    } catch (err) {
      toast.error(formatApiError(err, "Không thể mở lại bài luyện tập."))
    }
  }

  const handleClose = async () => {
    if (!closeTarget) return
    setIsClosing(true)
    try {
      await closeExamApi(closeTarget.id)
      toast.success("Đã đóng bài luyện tập")
      setCloseTarget(null)
      invalidateCaches()
    } catch (err) {
      toast.error(formatApiError(err, "Không thể đóng bài luyện tập."))
    } finally {
      setIsClosing(false)
    }
  }

  const handleClone = async (item: ExamListItem) => {
    try {
      await cloneMutation.mutateAsync(item.id)
      toast.success("Đã nhân bản bài luyện tập")
    } catch (err) {
      toast.error(formatApiError(err, "Nhân bản thất bại."))
    }
  }

  return {
    deleteTarget,
    setDeleteTarget,
    closeTarget,
    setCloseTarget,
    isClosing,
    curriculumTarget,
    setCurriculumTarget,
    handlePublish,
    handleReopen,
    handleClose,
    handleClone,
  }
}
