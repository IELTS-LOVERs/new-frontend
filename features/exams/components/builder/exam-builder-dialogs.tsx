"use client"

import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { IconAlertTriangle, IconCheck, IconCircleCheck } from "@tabler/icons-react"
import { toast } from "sonner"
import type { BandThreshold, MediaItem } from "@/lib/api/types"
import { countSectionQuestions } from "@/features/exams/lib/exam-builder-helpers"
import type { ExamBuilderState } from "@/features/exams/hooks/use-exam-builder-state"
import { BankGroupSheet } from "@/features/exams/components/bank-group-sheet"
import { BandConversionDialog } from "@/features/exams/components/band-conversion-dialog"
import { ExamCurriculumDialog } from "@/features/exams/components/exam-curriculum-dialog"
import { ExamResourcesDialog } from "@/features/exams/components/exam-resources-dialog"
import { QuestionTypePickerDialog } from "@/features/questions/question-type-picker-dialog"
import { MediaPicker } from "@/components/shared/media-picker"
import { AssignDialog } from "@/components/shared/assign-dialog"

export function ExamBuilderDialogs({ state }: { state: ExamBuilderState }) {
  const {
    examId,
    examQuery,
    updateMutation,
    publishMutation,
    exam,
    active,
    activeIndex,
    resources,
    activeAttemptsCount,
    errors,
    warnings,
    deleteTarget,
    deleteTargetIndex,
    setDeleteTargetIndex,
    bankOpen,
    setBankOpen,
    mediaPickerOpen,
    setMediaPickerOpen,
    sharedAudioPickerOpen,
    setSharedAudioPickerOpen,
    imagePickerOpen,
    setImagePickerOpen,
    bannerPickerOpen,
    setBannerPickerOpen,
    publishConfirmOpen,
    setPublishConfirmOpen,
    errorsOpen,
    setErrorsOpen,
    successOpen,
    setSuccessOpen,
    assignOpen,
    setAssignOpen,
    saveConfirmOpen,
    setSaveConfirmOpen,
    curriculumOpen,
    setCurriculumOpen,
    resourcesOpen,
    setResourcesOpen,
    bandDialogOpen,
    setBandDialogOpen,
    groupTypePickerOpen,
    setGroupTypePickerOpen,
    setActiveIndex,
    performRemoveSection,
    addGroupsFromBank,
    addSectionMedia,
    updateExam,
    doPublish,
    confirmSave,
    handleCurriculumSynced,
    handleResourcesSynced,
    addQuestionGroup,
  } = state

  if (!exam) return null

  return (
    <>
      {/* Delete section confirmation */}
      <AlertDialog
        open={deleteTargetIndex !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetIndex(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá phần này?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget ? (
                <>
                  Bạn sắp xoá{" "}
                  <span className="font-semibold text-foreground">{deleteTarget.title}</span>
                  {countSectionQuestions(deleteTarget) > 0
                    ? ` cùng ${countSectionQuestions(deleteTarget)} câu hỏi`
                    : ""}
                  {(deleteTarget.media ?? []).length > 0 ||
                  (deleteTarget.mediaIds?.length ?? 0) > 0
                    ? " và media đã gắn"
                    : ""}
                  . Hành động này không thể hoàn tác.
                </>
              ) : (
                ""
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Quay lại</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleteTargetIndex !== null) performRemoveSection(deleteTargetIndex)
              }}
            >
              Xoá phần
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bank sheet */}
      <BankGroupSheet
        open={bankOpen}
        onOpenChange={setBankOpen}
        section={active}
        onAddGroups={addGroupsFromBank}
      />

      <MediaPicker
        open={mediaPickerOpen}
        onOpenChange={setMediaPickerOpen}
        type="audio"
        onSelect={(asset) => {
          if (!active) return
          const item: MediaItem = {
            id: asset.id,
            url: asset.url,
            type: "audio",
            originalName: asset.originalName,
          }
          addSectionMedia(activeIndex, item)
        }}
      />

      <MediaPicker
        open={sharedAudioPickerOpen}
        onOpenChange={setSharedAudioPickerOpen}
        type="audio"
        onSelect={(asset) => {
          updateExam({
            listeningAudioMediaId: asset.id,
            listeningAudio: {
              id: asset.id,
              url: asset.url,
              type: "audio",
              originalName: asset.originalName,
            },
          })
        }}
      />

      <MediaPicker
        open={imagePickerOpen}
        onOpenChange={setImagePickerOpen}
        type="image"
        onSelect={(asset) => {
          if (!active) return
          if ((active.media ?? []).some((m) => m.id === asset.id)) {
            toast.info("Ảnh này đã được gắn vào phần.")
            return
          }
          const item: MediaItem = {
            id: asset.id,
            url: asset.url,
            type: "image",
            originalName: asset.originalName,
          }
          addSectionMedia(activeIndex, item)
          toast.success("Đã gắn ảnh minh hoạ cho phần.")
        }}
      />

      <MediaPicker
        open={bannerPickerOpen}
        onOpenChange={setBannerPickerOpen}
        type="image"
        onSelect={(asset) => {
          updateExam({ bannerUrl: asset.url })
          setBannerPickerOpen(false)
          toast.success("Đã cập nhật ảnh banner cho đề thi!")
        }}
      />

      {/* Publish warnings confirm */}
      <Dialog
        open={publishConfirmOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !publishMutation.isPending) setPublishConfirmOpen(false)
          else if (nextOpen) setPublishConfirmOpen(true)
        }}
      >
        <DialogContent
          className="max-w-lg"
          showCloseButton={!publishMutation.isPending}
          onEscapeKeyDown={(e) => {
            if (publishMutation.isPending) e.preventDefault()
          }}
          onInteractOutside={(e) => {
            if (publishMutation.isPending) e.preventDefault()
          }}
        >
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">Xuất bản đề thi?</DialogTitle>
            <DialogDescription className="text-xs">
              Còn {warnings.length} cảnh báo chưa xử lý. Bạn vẫn có thể xuất bản sau khi xác
              nhận.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {warnings.map((w, i) => (
              <div
                key={i}
                className="flex items-start gap-2 rounded-lg bg-[var(--warning-bg)] px-3 py-2 text-xs text-[var(--warning)]"
              >
                <IconAlertTriangle size={13} className="mt-0.5" /> {w.message}
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={publishMutation.isPending}
              onClick={() => setPublishConfirmOpen(false)}
            >
              Quay lại
            </Button>
            <Button
              disabled={publishMutation.isPending}
              onClick={() => void doPublish()}
              className="font-semibold"
            >
              {publishMutation.isPending ? "Đang xuất bản…" : "Vẫn xuất bản"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Errors dialog */}
      <Dialog open={errorsOpen} onOpenChange={setErrorsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">Chưa thể xuất bản</DialogTitle>
            <DialogDescription className="text-xs">
              Vui lòng xử lý {errors.length} lỗi bắt buộc trước khi xuất bản.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {errors.map((e, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  if (e.sectionIndex !== undefined) setActiveIndex(e.sectionIndex)
                  setErrorsOpen(false)
                }}
                className="flex w-full items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-left text-xs text-destructive"
              >
                <IconAlertTriangle size={13} className="mt-0.5" /> {e.message}
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button onClick={() => setErrorsOpen(false)}>Đã hiểu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Success + assign */}
      <Dialog open={successOpen} onOpenChange={setSuccessOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <IconCircleCheck size={30} />
            </div>
            <DialogTitle className="text-center font-heading text-lg font-bold">
              Xuất bản {exam.kind === "practice" ? "bài luyện tập" : "đề thi"} thành công!
            </DialogTitle>
            <DialogDescription className="text-center text-xs">
              {exam.title} đã sẵn sàng.{" "}
              {exam.kind === "practice"
                ? "Học sinh có thể tự do vào luyện tập từ danh mục lộ trình."
                : "Bạn có muốn giao bài cho học sinh ngay không?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-center">
            {exam.kind === "practice" ? (
              <Button onClick={() => setSuccessOpen(false)}>Hoàn tất</Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setSuccessOpen(false)}>
                  Để sau
                </Button>
                <Button
                  className="gap-2 font-semibold"
                  onClick={() => {
                    setSuccessOpen(false)
                    setAssignOpen(true)
                  }}
                >
                  <IconCheck size={16} /> Giao bài ngay
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AssignDialog open={assignOpen} onOpenChange={setAssignOpen} initialExamId={examId} />

      {/* Live exam + students mid-attempt: saving pushes content to them at once. */}
      <AlertDialog
        open={saveConfirmOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !updateMutation.isPending) setSaveConfirmOpen(false)
          else if (nextOpen) setSaveConfirmOpen(true)
        }}
      >
        <AlertDialogContent
          onEscapeKeyDown={(e) => {
            if (updateMutation.isPending) e.preventDefault()
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Lưu thay đổi khi đang có học sinh làm bài?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-xs text-muted-foreground">
                <p>
                  Hiện có <span className="font-semibold text-foreground">{activeAttemptsCount}</span>{" "}
                  học sinh đang làm bài. Nội dung mới sẽ được áp dụng ngay trên màn hình của các
                  em, nhưng đồng hồ và các câu trả lời đã nhập vẫn được giữ nguyên.
                </p>
                <p>
                  Câu hỏi bị xoá sẽ làm mất câu trả lời tương ứng của học sinh đang làm. Kết quả
                  đã nộp trước đó không bị ảnh hưởng.
                </p>
                <p className="font-medium text-foreground">
                  Bạn có chắc muốn lưu nội dung mới?
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updateMutation.isPending}>Huỷ</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void confirmSave()
              }}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "Đang lưu…" : "Lưu và áp dụng ngay"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Curriculum Dialog */}
      <ExamCurriculumDialog
        open={curriculumOpen}
        onOpenChange={setCurriculumOpen}
        examId={examId}
        curriculum={exam.curriculum}
        onSuccess={handleCurriculumSynced}
      />

      {/* Resources Dialog */}
      <ExamResourcesDialog
        open={resourcesOpen}
        onOpenChange={setResourcesOpen}
        examId={examId}
        resources={resources}
        onSuccess={handleResourcesSynced}
      />

      {/* Band conversion Dialog */}
      <BandConversionDialog
        open={bandDialogOpen}
        onOpenChange={setBandDialogOpen}
        value={
          exam.bandConversion ?? {
            mode: "auto",
            readingType: "academic",
          }
        }
        defaults={examQuery.data?.bandConversionDefaults}
        onSave={(listening: BandThreshold[], reading: BandThreshold[]) => {
          updateExam({
            bandConversion: {
              mode: "custom",
              readingType: exam.bandConversion?.readingType ?? "academic",
              listeningThresholds: listening,
              readingThresholds: reading,
            },
          })
        }}
      />

      {/* Question Group Type Picker */}
      <QuestionTypePickerDialog
        open={groupTypePickerOpen}
        onOpenChange={setGroupTypePickerOpen}
        activeSection={active}
        onSelectType={addQuestionGroup}
      />
    </>
  )
}
