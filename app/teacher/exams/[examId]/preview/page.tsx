"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { IconChevronLeft, IconEye, IconRefresh } from "@tabler/icons-react"
import type { BlankAnswers } from "@/features/exam-engine/lib/exam-flow"
import { formatApiError } from "@/lib/api/error-messages"
import { useTeacherExamDetailQuery } from "@/hooks/use-exams"
import { ExamPreviewHeader } from "./exam-preview-header"
import { ExamPreviewBody } from "./exam-preview-body"

export default function ExamPreviewPage() {
  const params = useParams<{ examId: string }>()
  const examId = params.examId

  const examQuery = useTeacherExamDetailQuery(examId)

  const [activeSectionIndex, setActiveSectionIndex] = React.useState(0)
  const [showAnswers, setShowAnswers] = React.useState(false)
  const [previewAnswers, setPreviewAnswers] = React.useState<BlankAnswers>({})
  const [previewFlagged, setPreviewFlagged] = React.useState<Record<string, true>>({})

  const handlePreviewAnswer = React.useCallback((questionId: string, value: string) => {
    setPreviewAnswers((prev) => ({
      ...prev,
      [questionId]: { value, updatedAt: Date.now(), dirty: false },
    }))
  }, [])

  const handleTogglePreviewFlag = React.useCallback((questionId: string) => {
    setPreviewFlagged((prev) => {
      if (prev[questionId]) {
        const next = { ...prev }
        delete next[questionId]
        return next
      }
      return { ...prev, [questionId]: true }
    })
  }, [])

  const exam = examQuery.data ?? null
  const current = exam?.sections[activeSectionIndex]

  if (examQuery.isLoading) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <WorkspaceHeader
          breadcrumbs={[
            { label: "Tổng quan", href: "/teacher" },
            { label: "Đề thi & Bộ đề", href: "/teacher/materials/exams" },
            { label: "Xem trước" },
          ]}
          title="Xem trước đề thi"
        />
        <div className="flex items-center justify-center gap-2 rounded-lg border border-primary/25 bg-primary/10 px-4 py-2 text-xs font-semibold text-primary">
          <IconEye size={14} />
          <span>Chế độ xem trước — không lưu kết quả</span>
        </div>
        <Skeleton className="h-10 w-full" />
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
    )
  }

  if (examQuery.isError || !exam || !current) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-5">
        <WorkspaceHeader
          breadcrumbs={[
            { label: "Tổng quan", href: "/teacher" },
            { label: "Đề thi & Bộ đề", href: "/teacher/materials/exams" },
            { label: "Xem trước" },
          ]}
          title="Xem trước đề thi"
        />
        <div className="flex items-center justify-center gap-2 rounded-lg border border-primary/25 bg-primary/10 px-4 py-2 text-xs font-semibold text-primary">
          <IconEye size={14} />
          <span>Chế độ xem trước — không lưu kết quả</span>
        </div>
        <Card className="border-border">
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <p className="text-sm font-medium text-foreground">Không tải được đề thi</p>
            <p className="text-xs text-muted-foreground">
              {formatApiError(
                examQuery.error,
                "Đề không tồn tại hoặc bạn không có quyền xem."
              )}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs font-medium"
                onClick={() => examQuery.refetch()}
              >
                <IconRefresh data-icon="inline-start" aria-hidden />
                <span>Thử lại</span>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/teacher/exams/${examId}`}>
                  <IconChevronLeft data-icon="inline-start" aria-hidden /> Quay lại
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <ExamPreviewHeader
        examId={examId}
        exam={exam}
        activeSectionIndex={activeSectionIndex}
        onSelectSection={setActiveSectionIndex}
        showAnswers={showAnswers}
        onToggleAnswers={() => setShowAnswers((v) => !v)}
      />

      <ExamPreviewBody
        exam={exam}
        current={current}
        activeSectionIndex={activeSectionIndex}
        onSelectSection={setActiveSectionIndex}
        showAnswers={showAnswers}
        previewAnswers={previewAnswers}
        previewFlagged={previewFlagged}
        onPreviewAnswer={handlePreviewAnswer}
        onTogglePreviewFlag={handleTogglePreviewFlag}
      />
    </div>
  )
}
