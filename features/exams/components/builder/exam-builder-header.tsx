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
  IconLayoutSidebarRightCollapse,
  IconLayoutSidebarRightExpand,
  IconMaximize,
  IconMinimize,
  IconSparkles,
  IconUpload,
} from "@tabler/icons-react"
import { ExamStatusBadge } from "@/components/shared/status-badge"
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
  settingsOpen?: boolean
  onToggleSettings?: () => void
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
  settingsOpen,
  onToggleSettings,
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

  const backHref = `/teacher/materials/exams?tab=${exam.kind === "practice" ? "practice" : "mock"}`

  return (
    <header className="sticky top-0 z-30 flex min-h-12 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2 lg:px-6">
      <h1 className="sr-only">{exam.title || "Soạn đề thi"}</h1>
      <div className="flex min-w-0 items-center gap-2.5">
        <Button variant="ghost" size="sm" asChild>
          <Link href={backHref} aria-label="Đề thi & Bộ đề">
            <IconChevronLeft data-icon="inline-start" aria-hidden />
            <span className="hidden sm:inline">Đề thi &amp; Bộ đề</span>
          </Link>
        </Button>
        <div className="min-w-0 flex flex-col gap-0.5">
          <Input
            value={exam.title}
            onChange={(e) => onUpdateTitle(e.target.value)}
            className="h-7 max-w-sm border-transparent bg-transparent px-1.5 font-heading text-base font-semibold shadow-none hover:border-border focus-visible:border-border"
          />
          <div className="flex flex-wrap items-center gap-2 pl-1.5">
            <Badge
              variant={exam.kind === "practice" ? "categoryPurple" : "categoryGray"}
              className="text-[10px] font-medium"
            >
              {exam.kind === "practice" ? "Luyện tập" : "Đề thi"}
            </Badge>
            <ExamStatusBadge status={status} />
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
                  {lastSavedAt ? (
                    <span className="font-sans tabular-nums">
                      Đã lưu {String(lastSavedAt.getHours()).padStart(2, "0")}:
                      {String(lastSavedAt.getMinutes()).padStart(2, "0")}
                    </span>
                  ) : (
                    <span>Đã lưu</span>
                  )}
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
          onClick={onToggleFocusMode}
          title={focusMode ? "Thoát chế độ toàn màn hình (Esc)" : "Bật chế độ toàn màn hình"}
        >
          {focusMode ? (
            <IconMinimize data-icon="inline-start" aria-hidden />
          ) : (
            <IconMaximize data-icon="inline-start" aria-hidden />
          )}
          <span className="hidden sm:inline">
            {focusMode ? "Thoát toàn màn hình" : "Toàn màn hình"}
          </span>
        </Button>
        {exam.kind === "practice" && (
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenCurriculum}
          >
            <IconBook data-icon="inline-start" aria-hidden />
            <span>Lộ trình</span>
            {exam.curriculum?.collectionName && (
              <Badge variant="categoryBlue" className="ml-1 text-[10px] font-medium">
                {exam.curriculum.collectionName}
              </Badge>
            )}
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenResources}
        >
          <IconSparkles data-icon="inline-start" aria-hidden />
          <span>Học liệu sau nộp</span>
          {hasResources && <span className="size-2 rounded-full bg-primary" />}
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/teacher/exams/${examId}/preview`}>
            <IconEye data-icon="inline-start" aria-hidden /> Xem trước
          </Link>
        </Button>
        {onToggleSettings && (
          <Button
            variant="outline"
            size="sm"
            className="hidden lg:inline-flex"
            onClick={onToggleSettings}
            aria-label={settingsOpen ? "Thu gọn bảng cài đặt" : "Mở bảng cài đặt"}
            title={settingsOpen ? "Thu gọn bảng cài đặt" : "Mở bảng cài đặt"}
          >
            {settingsOpen ? (
              <IconLayoutSidebarRightCollapse data-icon="inline-start" aria-hidden />
            ) : (
              <IconLayoutSidebarRightExpand data-icon="inline-start" aria-hidden />
            )}
            <span className="hidden xl:inline">Cài đặt</span>
          </Button>
        )}
        {status === "draft" ? (
          <Button
            variant="default"
            size="sm"
            className="font-semibold"
            onClick={onPublish}
            disabled={isPublishing}
          >
            <IconUpload data-icon="inline-start" aria-hidden />
            {isPublishing ? "Đang xuất bản…" : "Xuất bản đề"}
          </Button>
        ) : (
          <Button
            variant="default"
            size="sm"
            className="font-semibold"
            onClick={onExplicitSave}
            disabled={isSaving}
          >
            <IconCircleCheck data-icon="inline-start" aria-hidden />
            {isSaving ? "Đang lưu…" : "Lưu thay đổi"}
          </Button>
        )}
      </div>
    </header>
  )
}
