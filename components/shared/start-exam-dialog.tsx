"use client"

import * as React from "react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { IconAlertTriangle, IconRefresh } from "@tabler/icons-react"
import { ExamLobbyBody } from "@/features/exam-engine/components/exam-lobby-body"
import {
  useAssignmentLobby,
  usePracticeLobby,
} from "@/features/exam-engine/hooks/use-exam-lobby"
import type { MyAssignment, PracticeCatalogItem } from "@/lib/api/types"

export type StartExamDialogTarget =
  | { kind: "assignment"; assignment: MyAssignment }
  | {
      kind: "practice"
      examId: string
      initialPracticeMode?: "free" | "premium"
      previewItem?: PracticeCatalogItem
    }

export interface StartExamDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  target: StartExamDialogTarget | null
}

function SplitDialogSkeleton({ title }: { title: string }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-[1.55fr_1fr]">
      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <DialogHeader className="pr-8 md:pr-0">
          <Skeleton className="h-5 w-28 rounded-md" />
          <DialogTitle className="mt-1 font-heading text-xl font-bold text-foreground">
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Đang tải cấu trúc đề thi và trạng thái làm bài…
          </DialogDescription>
        </DialogHeader>
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-28 w-full rounded-lg" />
      </div>
      <div className="flex flex-col justify-between gap-4 border-t border-border bg-muted/35 p-5 sm:p-6 md:border-t-0 md:border-l">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-9 w-full rounded-md" />
          <Skeleton className="h-9 w-full rounded-md" />
          <Skeleton className="h-9 w-full rounded-md" />
        </div>
        <Skeleton className="h-10 w-full rounded-md" />
      </div>
    </div>
  )
}

function SplitDialogError({
  title,
  message,
  canRetry,
  onRetry,
  onClose,
}: {
  title: string
  message: string
  canRetry?: boolean
  onRetry?: () => void
  onClose: () => void
}) {
  return (
    <div className="flex flex-col gap-4 p-5 sm:p-6">
      <DialogHeader className="pr-8">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>
          Không thể tải đầy đủ thông tin đề thi lúc này.
        </DialogDescription>
      </DialogHeader>
      <Alert variant="destructive">
        <IconAlertTriangle aria-hidden />
        <AlertTitle>Đã xảy ra lỗi</AlertTitle>
        <AlertDescription>{message}</AlertDescription>
      </Alert>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          Đóng
        </Button>
        {canRetry && onRetry && (
          <Button type="button" variant="default" onClick={onRetry}>
            <IconRefresh data-icon="inline-start" aria-hidden />
            <span>Thử lại</span>
          </Button>
        )}
      </div>
    </div>
  )
}

function AssignmentDialogContent({
  assignment,
  open,
  onClose,
}: {
  assignment: MyAssignment
  open: boolean
  onClose: () => void
}) {
  const lobby = useAssignmentLobby({
    assignmentId: assignment.id,
    assignmentOverride: assignment,
    enabled: open,
    onNavigate: () => onClose(),
  })

  if (lobby.isLoading) {
    return <SplitDialogSkeleton title={assignment.examTitle} />
  }

  if (lobby.errorMessage || !lobby.exam || !lobby.sectionSummary || !lobby.statusFlags) {
    return (
      <SplitDialogError
        title="Không thể mở phòng chờ thi"
        message={lobby.errorMessage ?? "Không có dữ liệu đề thi."}
        canRetry={lobby.canRetry}
        onRetry={lobby.retryLoad}
        onClose={onClose}
      />
    )
  }

  return (
    <ExamLobbyBody
      variant="dialog"
      mode="assignment"
      exam={lobby.exam}
      sectionSummary={lobby.sectionSummary}
      soundCheck={lobby.soundCheck}
      isPending={lobby.isPending}
      onStart={() => void lobby.handleStart()}
      onCancel={onClose}
      assignmentState={{
        assignment,
        result: lobby.result,
        isLoadingResult: lobby.isLoadingResult,
        isResultError: lobby.isResultError,
        onRetryResult: lobby.onRetryResult,
        statusFlags: lobby.statusFlags,
        hasAgreedRules: lobby.hasAgreedRules,
        onAgreedRulesChange: lobby.setHasAgreedRules,
      }}
    />
  )
}

function PracticeDialogContent({
  examId,
  initialPracticeMode,
  previewItem,
  open,
  onClose,
}: {
  examId: string
  initialPracticeMode?: "free" | "premium"
  previewItem?: PracticeCatalogItem
  open: boolean
  onClose: () => void
}) {
  const lobby = usePracticeLobby({
    examId,
    initialPracticeMode,
    previewItem,
    enabled: open,
    onNavigate: () => onClose(),
  })

  if (lobby.isLoading) {
    return (
      <SplitDialogSkeleton
        title={previewItem?.title ?? "Đang tải bài luyện tập"}
      />
    )
  }

  if (lobby.errorMessage || !lobby.exam || !lobby.sectionSummary) {
    return (
      <SplitDialogError
        title="Không thể mở bài luyện tập"
        message={lobby.errorMessage ?? "Không có dữ liệu bài thi."}
        canRetry
        onRetry={lobby.retryLoad}
        onClose={onClose}
      />
    )
  }

  return (
    <ExamLobbyBody
      variant="dialog"
      mode="practice"
      exam={lobby.exam}
      sectionSummary={lobby.sectionSummary}
      soundCheck={lobby.soundCheck}
      isPending={lobby.isPending}
      onStart={() => void lobby.handleStart()}
      onCancel={onClose}
      practiceState={{
        practiceMode: lobby.practiceMode,
        onPracticeModeChange: (mode) => {
          lobby.clearPremiumBlocked()
          lobby.setPracticeMode(mode)
        },
        timerMode: lobby.timerMode,
        onTimerModeChange: lobby.setTimerMode,
        customDurationMinutes: lobby.customDurationMinutes,
        onCustomDurationMinutesChange: lobby.setCustomDurationMinutes,
        premiumBlockedMessage: lobby.premiumBlockedMessage,
        onSwitchToFree: () => {
          lobby.clearPremiumBlocked()
          lobby.setPracticeMode("free")
        },
        activePracticeAttempt: lobby.activePracticeAttempt,
        conflictingAssignmentAttempt: lobby.conflictingAssignmentAttempt,
      }}
    />
  )
}

export function StartExamDialog({
  open,
  onOpenChange,
  target,
}: StartExamDialogProps): React.ReactElement | null {
  if (!target) return null

  const handleClose = () => onOpenChange(false)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="split">
        {target.kind === "assignment" ? (
          <AssignmentDialogContent
            assignment={target.assignment}
            open={open}
            onClose={handleClose}
          />
        ) : (
          <PracticeDialogContent
            examId={target.examId}
            initialPracticeMode={target.initialPracticeMode}
            previewItem={target.previewItem}
            open={open}
            onClose={handleClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
