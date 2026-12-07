"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  IconBallpen,
  IconBook,
  IconHeadphones,
  IconInfoCircle,
  IconMicrophone,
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
import { LessonContentPanel } from "@/features/exams/components/builder/lesson-content-panel"

const SKILL_ICON: Record<SkillType, TablerIcon> = {
  listening: IconHeadphones,
  reading: IconBook,
  writing: IconBallpen,
  speaking: IconMicrophone,
}

type MobileStudioTab = "structure" | "content" | "settings"
type StudioMode = "exam" | "lesson"

export default function ExamBuilderPage() {
  const params = useParams<{ examId: string }>()
  const examId = params.examId

  const state = useExamBuilderState(examId)
  const [focusMode, setFocusMode] = React.useState(false)
  const [settingsOpen, setSettingsOpen] = React.useState(true)
  const [mobileTab, setMobileTab] = React.useState<MobileStudioTab>("content")
  const [studioMode, setStudioMode] = React.useState<StudioMode>("exam")
  const workspaceRef = React.useRef<HTMLDivElement | null>(null)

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

  if (examQuery.isLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <div className="sticky top-0 z-30 flex min-h-12 items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2 lg:px-6">
          <Skeleton className="h-7 w-72" />
          <Skeleton className="h-8 w-56" />
        </div>
        <div className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-4 px-4 py-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-6 xl:grid-cols-[220px_minmax(0,1fr)_304px]">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="mx-auto h-96 w-full max-w-[860px]" />
          <Skeleton className="hidden h-96 w-full xl:block" />
        </div>
      </div>
    )
  }

  if (examQuery.isError || !exam) {
    const backHref = `/teacher/materials/exams?tab=${examQuery.data?.kind === "practice" ? "practice" : "mock"}`
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Card className="border-border">
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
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
                className="text-xs font-medium"
                onClick={() => examQuery.refetch()}
              >
                <IconRefresh data-icon="inline-start" aria-hidden />
                <span>Thử lại</span>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href={backHref}>Quay lại danh sách</Link>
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
          ? "fixed inset-0 z-50 min-h-0 overflow-y-auto bg-background"
          : "min-h-screen"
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
        settingsOpen={settingsOpen}
        onToggleSettings={() => setSettingsOpen((value) => !value)}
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

      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 px-4 py-4 lg:px-6">
        <ExamLiveBanner
          status={state.status}
          attemptsCount={state.attemptsCount}
          activeAttemptsCount={state.activeAttemptsCount}
          saveStatus={state.saveStatus}
          isSaving={updateMutation.isPending}
          onExplicitSave={() => void state.handleExplicitSave()}
        />

        {exam.kind === "practice" && (
          <div className="flex items-center justify-between border-b border-border pb-2">
            <Tabs
              value={studioMode}
              onValueChange={(value) => setStudioMode(value as StudioMode)}
            >
              <TabsList>
                <TabsTrigger value="exam" className="text-xs font-medium">
                  Nội dung đề thi
                </TabsTrigger>
                <TabsTrigger value="lesson" className="text-xs font-medium">
                  Học liệu luyện tập
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        )}

        {exam.kind === "practice" && studioMode === "lesson" ? (
          <LessonContentPanel
            key={exam.id}
            exam={exam}
            resources={state.resources}
            disabled={state.examReadonly}
            onLessonSynced={state.handleLessonSynced}
          />
        ) : (
          <>
            <div className="flex flex-col gap-3 lg:hidden">
              <Alert className="border-border bg-surface py-2">
                <IconInfoCircle className="text-primary" />
                <AlertDescription className="text-xs text-muted-foreground">
                  Trình soạn đề tối ưu hơn trên màn hình rộng (≥ 1280px). Trên màn hình nhỏ, hãy
                  chuyển tab bên dưới để thao tác từng khu vực.
                </AlertDescription>
              </Alert>
              <Tabs
                value={mobileTab}
                onValueChange={(value) => setMobileTab(value as MobileStudioTab)}
              >
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="structure" className="text-xs">
                    Cấu trúc
                  </TabsTrigger>
                  <TabsTrigger value="content" className="text-xs">
                    Nội dung
                  </TabsTrigger>
                  <TabsTrigger value="settings" className="text-xs">
                    Cài đặt
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div
              className={cn(
                "grid flex-1 grid-cols-1 items-start gap-4",
                settingsOpen
                  ? "lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_304px]"
                  : "lg:grid-cols-[220px_minmax(0,1fr)]"
              )}
            >
              <aside className={cn(mobileTab === "structure" ? "block" : "hidden lg:block")}>
                <ExamBuilderSidebar
                  exam={exam}
                  examReadonly={state.examReadonly}
                  activeIndex={state.activeIndex}
                  setActiveIndex={(index) => {
                    state.setActiveIndex(index)
                    setMobileTab("content")
                  }}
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
              </aside>

              <section
                className={cn(
                  "mx-auto w-full min-w-0 max-w-[860px]",
                  mobileTab === "content" ? "block" : "hidden lg:block"
                )}
              >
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
              </section>

              <aside
                className={cn(
                  mobileTab === "settings" ? "block" : "hidden",
                  settingsOpen && "lg:block"
                )}
              >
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
                  onSelectSection={(index) => {
                    state.setActiveIndex(index)
                    setMobileTab("content")
                  }}
                />
              </aside>
            </div>
          </>
        )}
      </div>

      <ExamBuilderDialogs state={state} />
    </div>
  )
}
