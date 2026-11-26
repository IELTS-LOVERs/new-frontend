"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent } from "@/components/ui/card"
import {
  IconChevronLeft,
  IconCircleCheck,
  IconClock,
  IconClockHour4,
  IconEye,
  IconFlag,
  IconMusic,
  IconPlayerPlay,
  IconRefresh,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { BrandLogo } from "@/components/layout/brand-logo"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { GroupRenderer } from "@/features/exam-engine/components/group-renderer"
import { MediaImages } from "@/features/exam-engine/components/exam-media"
import { formatQuestionRange, type BlankAnswers } from "@/features/exam-engine/lib/exam-flow"
import { RichDocView } from "@/features/rich-text/render"
import { formatApiError } from "@/lib/api/error-messages"
import { SKILL_LABEL } from "@/lib/format"
import { useTeacherExamDetailQuery } from "@/hooks/use-exams"
import type { MediaItem } from "@/lib/api/types"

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
  const selectionBlocked = exam?.disableTextSelection === true
  const currentQuestions = (current?.questionGroups ?? []).flatMap((g) => g.questions ?? [])

  if (examQuery.isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <div className="flex items-center justify-center gap-2 bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground">
          <IconEye size={14} />
          Chế độ xem trước — không lưu kết quả
        </div>
        <header className="flex h-14 items-center justify-between border-b border-border bg-background px-6">
          <Skeleton className="h-5 w-64" />
          <Skeleton className="h-8 w-40" />
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 p-8">
          <Skeleton className="h-10 w-full" />
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </main>
      </div>
    )
  }

  if (examQuery.isError || !exam || !current) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <div className="flex items-center justify-center gap-2 bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground">
          <IconEye size={14} />
          Chế độ xem trước — không lưu kết quả
        </div>
        <main className="mx-auto w-full max-w-2xl flex-1 py-16">
          <Card className="border-border">
            <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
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
                  className="gap-1.5 text-xs font-medium"
                  onClick={() => examQuery.refetch()}
                >
                  <IconRefresh size={14} />
                  <span>Thử lại</span>
                </Button>
                <Button variant="outline" size="sm" className="gap-1.5" asChild>
                  <Link href={`/teacher/exams/${examId}`}>
                    <IconChevronLeft size={14} /> Quay lại
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Preview banner */}
      <div className="flex items-center justify-center gap-2 bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground">
        <IconEye size={14} />
        Chế độ xem trước — không lưu kết quả
      </div>

      <header className="flex h-14 items-center justify-between border-b border-border bg-background px-6">
        <div className="flex items-center gap-4">
          <BrandLogo href="/teacher" compact />
          <div className="hidden h-4 w-px bg-border sm:block" />
          <h1 className="max-w-[260px] truncate font-heading text-sm font-bold text-foreground">
            {exam.title}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-1 rounded-lg border border-border bg-muted/40 px-3 py-1 font-mono text-sm font-extrabold md:flex">
            <IconClockHour4 size={15} className="text-primary" />
            <span>--:--</span>
          </div>
          <button
            type="button"
            onClick={() => setShowAnswers((v) => !v)}
            className={cn(
              "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              showAnswers
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            <span className={cn("flex size-4 items-center justify-center rounded-full border", showAnswers ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
              {showAnswers && <IconCircleCheck size={11} />}
            </span>
            Hiện đáp án đúng
          </button>
          <Button variant="outline" size="sm" className="gap-1.5" asChild>
            <Link href={`/teacher/exams/${examId}`}>
              <IconChevronLeft size={15} /> Thoát
            </Link>
          </Button>
        </div>
      </header>

      {/* Section tabs */}
      <div className="flex items-center gap-1 border-b border-border bg-muted/30 px-6 py-2">
        {exam.sections.map((sec, idx) => {
          const secCount = (sec.questionGroups ?? []).reduce(
            (sum, g) => sum + (g.questions?.length ?? 0),
            0
          )
          return (
            <button
              key={`${sec.skill}-${idx}`}
              onClick={() => setActiveSectionIndex(idx)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                idx === activeSectionIndex
                  ? "bg-background text-foreground border border-border"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {SKILL_LABEL[sec.skill] ?? sec.skill}
              <span className="ml-1.5 font-mono text-[10px] text-muted-foreground">
                {secCount}
              </span>
            </button>
          )
        })}
      </div>

      <main
        className={cn(
          "mx-auto w-full max-w-4xl flex-1 space-y-6 p-8",
          selectionBlocked && "exam-no-select"
        )}
      >
        {current.skill === "listening" && (
          <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <IconPlayerPlay size={16} />
            </span>
            <div className="flex-1">
              <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <IconMusic size={13} className="text-primary" />
                {current.media?.[0]?.originalName ??
                  (current.mediaIds?.length ? `${current.mediaIds.length} tệp audio` : "Chưa gắn audio")}
              </p>
              <div className="mt-2 h-1.5 w-full rounded-full bg-muted">
                <div className="h-full w-1/3 rounded-full bg-primary" />
              </div>
            </div>
            <span className="font-mono text-xs text-muted-foreground">--:-- / --:--</span>
          </div>
        )}

        {current.skill === "reading" && (current.passageText || current.passageDoc) && (
          <div className="rounded-2xl border border-border bg-card p-6">
            <Badge variant="outline" className="mb-3 text-primary">{current.title}</Badge>
            {current.passageDoc ? (
              <RichDocView
                doc={current.passageDoc}
                className="font-serif text-sm text-foreground/90"
              />
            ) : (
              <div className="prose prose-sm max-w-none whitespace-pre-line font-serif text-sm leading-[1.8] text-foreground/90">
                <RichText text={current.passageText} />
              </div>
            )}
          </div>
        )}

        {/* Section illustration */}
        <MediaImages media={current.media} />

        {/* Questions */}
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-muted/20 p-4">
            <h2 className="font-heading text-sm font-bold text-foreground">
              {formatQuestionRange(currentQuestions)}
            </h2>
            {current.instructionsDoc ? (
              <RichDocView
                doc={current.instructionsDoc}
                className="text-xs text-muted-foreground"
              />
            ) : (
              current.instructions && (
                <p className="text-xs text-muted-foreground">
                  <RichText text={current.instructions} />
                </p>
              )
            )}
          </div>

          {current.skill === "writing" ? (
            <div className="space-y-4">
              {(current.questionGroups ?? []).map((group) => {
                const minWords =
                  typeof group.config?.minWords === "number"
                    ? group.config.minWords
                    : group.groupType === "writing_task_1"
                      ? 150
                      : 250
                const taskLabel =
                  group.groupType === "writing_task_1"
                    ? "Task 1"
                    : group.groupType === "writing_task_2"
                      ? "Task 2"
                      : current.title
                return (
                  <div
                    key={group.id}
                    className="space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                        Đề bài {taskLabel}
                      </p>
                      {showAnswers && (
                        <Badge variant="outline" className="font-mono text-[10px]">
                          Yêu cầu tối thiểu {minWords} từ
                        </Badge>
                      )}
                    </div>
                    {group.instructionsDoc ? (
                      <RichDocView
                        doc={group.instructionsDoc}
                        className="text-xs text-muted-foreground"
                      />
                    ) : (
                      group.instructions && (
                        <p className="text-xs text-muted-foreground">
                          <RichText text={group.instructions} />
                        </p>
                      )
                    )}
                    <MediaImages media={group.media} />
                    {group.questions.map((q) => {
                      const qMedia = (q as { media?: MediaItem[] }).media
                      return (
                        <div key={q.id} className="space-y-2">
                          {q.promptDoc ? (
                            <RichDocView
                              doc={q.promptDoc}
                              className="text-sm text-foreground"
                            />
                          ) : (
                            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                              <RichText text={q.prompt} />
                            </p>
                          )}
                          <MediaImages media={qMedia} />
                        </div>
                      )
                    })}
                    <div className="rounded-lg border border-dashed border-border bg-background/60 px-3 py-3 text-xs text-muted-foreground">
                      [Khu vực viết bài của học sinh]
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="space-y-6">
              {(current.questionGroups ?? []).map((group) => {
                const keyRows = group.questions.filter(
                  (q) => (q.acceptedAnswers ?? []).length > 0
                )
                return (
                  <div key={group.id} className="space-y-2">
                    <GroupRenderer
                      group={group}
                      answers={previewAnswers}
                      flagged={previewFlagged}
                      onAnswer={handlePreviewAnswer}
                      onToggleFlag={handleTogglePreviewFlag}
                      highlightable={false}
                    />
                    {showAnswers && keyRows.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-4 py-2.5 text-xs">
                        <span className="font-semibold text-primary">Đáp án chuẩn:</span>
                        {keyRows.map((q) => (
                          <Badge
                            key={q.id}
                            variant="secondary"
                            className="gap-1 font-mono text-[11px]"
                          >
                            <span>Q{q.questionNumber}:</span>
                            <span className="font-bold text-primary">
                              {q.acceptedAnswers.join(" / ")}
                            </span>
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border pt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={activeSectionIndex === 0}
            onClick={() => setActiveSectionIndex((p) => Math.max(0, p - 1))}
          >
            Phần trước
          </Button>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <IconClock size={13} />
            {current.skill === "listening" ? "Part" : current.skill === "reading" ? "Passage" : "Task"}{" "}
            {current.part}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={activeSectionIndex === exam.sections.length - 1}
            onClick={() => setActiveSectionIndex((p) => Math.min(exam.sections.length - 1, p + 1))}
          >
            Phần tiếp theo
          </Button>
        </div>
      </main>

      <footer className="flex items-center justify-center gap-2 border-t border-border py-3 text-[11px] text-muted-foreground">
        <IconFlag size={12} />
        Đây là bản xem trước dành cho giáo viên. Học sinh không thấy nội dung này.
      </footer>
    </div>
  )
}
