"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  IconBallpen,
  IconBook,
  IconHeadphones,
  IconRefresh,
  type TablerIcon,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { formatApiError } from "@/lib/api/error-messages"
import { SKILL_LABEL } from "@/lib/format"
import type { SkillType } from "@/lib/api/types"
import { MAX_PARTS } from "@/features/exams/lib/exam-builder-helpers"
import { ExamBuilderSidebar } from "@/features/exams/components/exam-builder-sidebar"
import {
  SKILL_ORDER,
  useExamBuilderState,
} from "@/features/exams/hooks/use-exam-builder-state"
import { ExamBuilderHeader } from "@/features/exams/components/builder/exam-builder-header"
import { ExamLiveBanner } from "@/features/exams/components/builder/exam-live-banner"
import { ExamSectionEditorPanel } from "@/features/exams/components/builder/exam-section-editor-panel"
import { ExamSettingsPanel } from "@/features/exams/components/builder/exam-settings-panel"
import { ExamBuilderDialogs } from "@/features/exams/components/builder/exam-builder-dialogs"

const SKILL_ICON: Record<SkillType, TablerIcon> = {
  listening: IconHeadphones,
  reading: IconBook,
  writing: IconBallpen,
}

export default function ExamBuilderPage() {
  const params = useParams<{ examId: string }>()
  const examId = params.examId

  const state = useExamBuilderState(examId)
  const [focusMode, setFocusMode] = React.useState(false)
  const workspaceRef = React.useRef<HTMLDivElement | null>(null)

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

  const { examQuery, updateMutation, publishMutation, exam } = state

  // ----- Loading & error -----
  if (examQuery.isLoading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] flex-col">
        <div className="sticky top-16 z-10 -mx-4 sm:-mx-6 lg:-mx-8 -mt-4 sm:-mt-6 lg:-mt-8 flex items-center justify-between gap-3 border-b border-border bg-background/95 px-4 sm:px-6 lg:px-8 py-3 backdrop-blur-md">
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
        <Card className="border-border">
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <p className="text-sm font-medium text-foreground">Không tải được trình soạn đề</p>
            <p className="text-xs text-muted-foreground">
              {formatApiError(
                examQuery.error,
                "Đề không tồn tại hoặc bạn không có quyền chỉnh sửa."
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
              <Button variant="outline" size="sm" asChild>
                <Link
                  href={examQuery.data?.kind === "practice" ? "/teacher/practices" : "/teacher/exams"}
                >
                  Quay lại danh sách
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "flex flex-col",
        focusMode
          ? "fixed inset-0 z-50 min-h-0 overflow-y-auto bg-background p-4 sm:p-6 lg:p-8"
          : "min-h-[calc(100vh-4rem)]"
      )}
    >
      <ExamBuilderHeader
        examId={examId}
        exam={exam}
        status={state.status}
        saveStatus={state.saveStatus}
        lastSavedAt={state.lastSavedAt}
        resources={state.resources}
        focusMode={focusMode}
        onToggleFocusMode={() => setFocusMode((value) => !value)}
        workspaceRef={workspaceRef}
        examReadonly={state.examReadonly}
        isPublishing={publishMutation.isPending}
        isSaving={updateMutation.isPending}
        onUpdateTitle={(title) => state.updateExam({ title })}
        onOpenSaveConfirm={() => state.setSaveConfirmOpen(true)}
        onExplicitSave={() => void state.handleExplicitSave()}
        onOpenCurriculum={() => state.setCurriculumOpen(true)}
        onOpenResources={() => state.setResourcesOpen(true)}
        onPublish={state.handlePublish}
      />

      <ExamLiveBanner
        status={state.status}
        attemptsCount={state.attemptsCount}
        activeAttemptsCount={state.activeAttemptsCount}
        saveStatus={state.saveStatus}
        isSaving={updateMutation.isPending}
        onExplicitSave={() => void state.handleExplicitSave()}
      />

      {/* 3-column layout */}
      <div className="mt-5 grid flex-1 grid-cols-1 gap-5 lg:grid-cols-[15rem_1fr_18rem]">
        <ExamBuilderSidebar
          exam={exam}
          examReadonly={state.examReadonly}
          activeIndex={state.activeIndex}
          setActiveIndex={state.setActiveIndex}
          onRenumberAll={state.handleRenumberAll}
          onAddSection={state.addSection}
          onDuplicateSection={state.duplicateSection}
          onRequestRemoveSection={state.requestRemoveSection}
          onDragStart={state.handleDragStart}
          onDragEnd={state.handleDragEnd}
          onDragOver={state.handleDragOver}
          onDragLeave={state.handleDragLeave}
          onDropSection={state.handleDropSection}
          dropTarget={state.dropTarget}
          dragIndex={state.dragIndex}
          grouped={state.grouped}
          skillIcon={SKILL_ICON}
          skillLabel={SKILL_LABEL}
          maxParts={MAX_PARTS}
          skillOrder={SKILL_ORDER}
        />

        <ExamSectionEditorPanel
          workspaceRef={workspaceRef}
          focusMode={focusMode}
          exam={exam}
          active={state.active}
          activeIndex={state.activeIndex}
          activeMedia={state.activeMedia}
          activeAudio={state.activeAudio}
          activeImages={state.activeImages}
          examReadonly={state.examReadonly}
          passagePreview={state.passagePreview}
          onTogglePassagePreview={() => state.setPassagePreview((v) => !v)}
          numbering={state.numbering}
          savingBankId={state.savingBankId}
          skillIcon={SKILL_ICON}
          onRequestRemoveSection={state.requestRemoveSection}
          onUpdateSection={state.updateSection}
          onUpdateSectionPart={state.updateSectionPart}
          onRemoveSectionMedia={state.removeSectionMedia}
          onOpenMediaPicker={() => state.setMediaPickerOpen(true)}
          onOpenImagePicker={() => state.setImagePickerOpen(true)}
          onOpenBank={() => state.setBankOpen(true)}
          onOpenGroupTypePicker={() => state.setGroupTypePickerOpen(true)}
          onUpdateGroup={state.updateQuestionGroup}
          onRemoveGroup={state.removeQuestionGroup}
          onAddQuestion={state.addQuestionToGroup}
          onEnsureQuestionCount={state.ensureQuestionCountInGroup}
          onRemoveQuestion={state.removeQuestionFromGroup}
          onUpdateQuestion={state.updateQuestionInGroup}
          onSaveGroupToBank={(group) => void state.saveGroupToBank(group)}
        />

        <ExamSettingsPanel
          exam={exam}
          examReadonly={state.examReadonly}
          openAt={state.openAt}
          closeAt={state.closeAt}
          issues={state.issues}
          errors={state.errors}
          warnings={state.warnings}
          onUpdateExam={state.updateExam}
          onChangeOpenAt={state.setOpenAtWithDirty}
          onChangeCloseAt={state.setCloseAtWithDirty}
          onOpenSharedAudioPicker={() => state.setSharedAudioPickerOpen(true)}
          onOpenBandDialog={() => state.setBandDialogOpen(true)}
          onOpenBannerPicker={() => state.setBannerPickerOpen(true)}
          onSelectSection={state.setActiveIndex}
        />
      </div>

      <ExamBuilderDialogs state={state} />
    </div>
  )
}
