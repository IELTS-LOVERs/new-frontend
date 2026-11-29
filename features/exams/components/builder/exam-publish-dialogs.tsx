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
import { countSectionQuestions } from "@/features/exams/lib/exam-builder-helpers"
import type { ExamBuilderState } from "@/features/exams/hooks/use-exam-builder-state"

export function ExamPublishDialogs({ state }: { state: ExamBuilderState }) {
  const {
    updateMutation,
    publishMutation,
    exam,
    activeAttemptsCount,
    errors,
    warnings,
    deleteTarget,
    deleteTargetIndex,
    setDeleteTargetIndex,
    publishConfirmOpen,
    setPublishConfirmOpen,
    errorsOpen,
    setErrorsOpen,
    successOpen,
    setSuccessOpen,
    setAssignOpen,
    saveConfirmOpen,
    setSaveConfirmOpen,
    setActiveIndex,
    performRemoveSection,
    doPublish,
    confirmSave,
  } = state

  if (!exam) return null

  return (
    <>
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
          <div className="flex flex-col gap-2">
            {warnings.map((w, i) => (
              <div
                key={i}
                className="flex items-start gap-2 rounded-lg bg-[var(--warning-bg)] px-3 py-2 text-xs text-[var(--warning)]"
              >
                <IconAlertTriangle size={13} className="mt-0.5 shrink-0" />
                <span>{w.message}</span>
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

      <Dialog open={errorsOpen} onOpenChange={setErrorsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">Chưa thể xuất bản</DialogTitle>
            <DialogDescription className="text-xs">
              Vui lòng xử lý {errors.length} lỗi bắt buộc trước khi xuất bản.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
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
                <IconAlertTriangle size={13} className="mt-0.5 shrink-0" />
                <span>{e.message}</span>
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button onClick={() => setErrorsOpen(false)}>Đã hiểu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={successOpen} onOpenChange={setSuccessOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <IconCircleCheck size={28} />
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
                  className="font-semibold"
                  onClick={() => {
                    setSuccessOpen(false)
                    setAssignOpen(true)
                  }}
                >
                  <IconCheck data-icon="inline-start" aria-hidden />
                  Giao bài ngay
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
              <div className="flex flex-col gap-2 text-xs text-muted-foreground">
                <p>
                  Hiện có{" "}
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    {activeAttemptsCount}
                  </span>{" "}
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
    </>
  )
}
