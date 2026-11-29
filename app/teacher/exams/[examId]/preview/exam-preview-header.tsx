"use client"

import * as React from "react"
import Link from "next/link"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { Button } from "@/components/ui/button"
import {
  IconChevronLeft,
  IconCircleCheck,
  IconClockHour4,
  IconEye,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { SKILL_LABEL } from "@/lib/format"
import type { TeacherExamDetail } from "@/lib/api/exams"

export interface ExamPreviewHeaderProps {
  examId: string
  exam: TeacherExamDetail
  activeSectionIndex: number
  onSelectSection: (index: number) => void
  showAnswers: boolean
  onToggleAnswers: () => void
}

export function ExamPreviewHeader({
  examId,
  exam,
  activeSectionIndex,
  onSelectSection,
  showAnswers,
  onToggleAnswers,
}: ExamPreviewHeaderProps) {
  const breadcrumbs = React.useMemo(
    () => [
      { label: "Tổng quan", href: "/teacher" },
      {
        label: exam.kind === "practice" ? "Bài luyện tập" : "Đề thi",
        href: `/teacher/materials/exams?tab=${exam.kind === "practice" ? "practice" : "mock"}`,
      },
      { label: exam.title, href: `/teacher/exams/${examId}` },
      { label: "Xem trước" },
    ],
    [exam.kind, exam.title, examId]
  )

  const actions = React.useMemo(
    () => (
      <>
        <div className="hidden items-center gap-1.5 rounded-md border border-border bg-bg-subtle px-2.5 py-1 font-mono text-xs font-semibold tabular-nums md:flex">
          <IconClockHour4 size={14} className="text-primary" />
          <span>--:--</span>
        </div>
        <Button
          type="button"
          size="sm"
          variant={showAnswers ? "default" : "outline"}
          aria-pressed={showAnswers}
          onClick={onToggleAnswers}
        >
          <IconCircleCheck data-icon="inline-start" aria-hidden />
          Hiện đáp án đúng
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/teacher/exams/${examId}`}>
            <IconChevronLeft data-icon="inline-start" aria-hidden /> Thoát
          </Link>
        </Button>
      </>
    ),
    [examId, onToggleAnswers, showAnswers]
  )

  return (
    <div className="flex flex-col gap-3">
      <WorkspaceHeader
        breadcrumbs={breadcrumbs}
        title={exam.title}
        actions={actions}
      />

      <div className="flex items-center justify-center gap-2 rounded-lg border border-primary/25 bg-primary/10 px-4 py-2 text-xs font-semibold text-primary">
        <IconEye size={14} className="shrink-0" />
        <span>Chế độ xem trước — không lưu kết quả</span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-surface p-1.5">
        {exam.sections.map((sec, idx) => {
          const secCount = (sec.questionGroups ?? []).reduce(
            (sum, g) => sum + (g.questions?.length ?? 0),
            0
          )
          return (
            <button
              key={`${sec.skill}-${idx}`}
              type="button"
              onClick={() => onSelectSection(idx)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                idx === activeSectionIndex
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {SKILL_LABEL[sec.skill] ?? sec.skill}
              <span className="ml-1.5 font-mono text-[10px] opacity-80 tabular-nums">
                {secCount}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
