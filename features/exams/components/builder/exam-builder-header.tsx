"use client"

import * as React from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  IconAlertTriangle,
  IconBook,
  IconChevronLeft,
  IconCircleCheck,
  IconEye,
  IconMaximize,
  IconMinimize,
  IconSparkles,
  IconUpload,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { RichTextFormatBar } from "@/features/exam-engine/components/rich-text-format-bar"
import type { BuilderExam, IExamPostSubmissionResources } from "@/lib/api/types"
import type { ExamSaveStatus } from "@/features/exams/hooks/use-exam-builder-state"

export interface ExamBuilderHeaderProps {
  examId: string
  exam: BuilderExam
  status: "draft" | "published" | "closed"
  saveStatus: ExamSaveStatus
  lastSavedAt: Date | null
  resources?: IExamPostSubmissionResources
  focusMode: boolean
  onToggleFocusMode: () => void
  workspaceRef: React.RefObject<HTMLDivElement | null>
  examReadonly: boolean
  isPublishing: boolean
  isSaving: boolean
  onUpdateTitle: (title: string) => void
  onOpenSaveConfirm: () => void
  onExplicitSave: () => void
  onOpenCurriculum: () => void
  onOpenResources: () => void
  onPublish: () => void
}

export function ExamBuilderHeader({
  examId,
  exam,
  status,
  saveStatus,
  lastSavedAt,
  resources,
  focusMode,
  onToggleFocusMode,
  workspaceRef,
  examReadonly,
  isPublishing,
  isSaving,
  onUpdateTitle,
  onOpenSaveConfirm,
  onExplicitSave,
  onOpenCurriculum,
  onOpenResources,
  onPublish,
}: ExamBuilderHeaderProps) {
  const hasResources =
    (resources?.vocabularyItems?.length ?? 0) > 0 ||
    Boolean(resources?.solutionVideoUrl) ||
    Boolean(resources?.solutionDocumentUrl) ||
    Boolean(resources?.solutionNotes)

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-b border-border bg-background/95 py-3 backdrop-blur-md lg:flex-row lg:items-center lg:justify-between",
        focusMode
          ? "sticky top-0 z-30 -mx-4 -mt-4 mb-4 px-4 sm:-mx-6 sm:-mt-6 sm:px-6 lg:-mx-8 lg:-mt-8 lg:px-8"
          : "-mx-4 -mt-4 px-4 sm:-mx-6 sm:-mt-6 sm:px-6 lg:-mx-8 lg:-mt-8 lg:px-8"
      )}
    >
      <h1 className="sr-only">{exam.title || "Soạn đề thi"}</h1>
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="ghost" size="icon-sm" asChild>
          <Link href={exam.kind === "practice" ? "/teacher/practices" : "/teacher/exams"}>
            <IconChevronLeft size={18} />
          </Link>
        </Button>
        <div className="min-w-0">
          <Input
            value={exam.title}
            onChange={(e) => onUpdateTitle(e.target.value)}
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
                  onClick={onOpenSaveConfirm}
                  className="flex items-center gap-1 text-[var(--warning)] hover:underline"
                >
                  <IconAlertTriangle size={11} /> Có thay đổi chưa lưu
                </button>
              ) : saveStatus === "error" ? (
                <button
                  type="button"
                  onClick={onExplicitSave}
                  className="flex items-center gap-1 text-[var(--warning)] hover:underline"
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
          <RichTextFormatBar containerRef={workspaceRef} disabled={examReadonly} />
        )}
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={onToggleFocusMode}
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
            onClick={onOpenCurriculum}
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
          onClick={onOpenResources}
        >
          <IconSparkles size={15} />
          <span>Học liệu sau nộp</span>
          {hasResources && <span className="size-2 rounded-full bg-primary" />}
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
            onClick={onPublish}
            disabled={isPublishing}
          >
            <IconUpload size={15} />
            {isPublishing ? "Đang xuất bản…" : "Xuất bản đề"}
          </Button>
        ) : (
          <Button
            variant="default"
            size="sm"
            className="gap-1.5 font-semibold"
            onClick={onExplicitSave}
            disabled={isSaving}
          >
            <IconCircleCheck size={15} />
            {isSaving ? "Đang lưu…" : "Lưu thay đổi"}
          </Button>
        )}
      </div>
    </div>
  )
}
