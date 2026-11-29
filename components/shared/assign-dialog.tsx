"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { IconChecklist } from "@tabler/icons-react"
import { AssignDialogTargetSection } from "./assign-dialog-target-section"
import { AssignDialogAdvancedSection } from "./assign-dialog-advanced-section"
import { AssignDialogPreview } from "./assign-dialog-preview"
import { useAssignDialogState } from "./assign-dialog-state"

export interface AssignDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialExamId?: string
  initialClassId?: string
  initialStudentId?: string
}

export function AssignDialog({
  open,
  onOpenChange,
  initialExamId,
  initialClassId,
  initialStudentId,
}: AssignDialogProps) {
  const state = useAssignDialogState({
    open,
    onOpenChange,
    initialExamId,
    initialClassId,
    initialStudentId,
  })

  return (
    <Dialog open={open} onOpenChange={(v) => !state.submitting && onOpenChange(v)}>
      <DialogContent
        size="split"
        className="max-h-[90vh] overflow-y-auto md:grid-cols-[minmax(0,62%)_minmax(0,38%)]"
      >
        <div className="flex flex-col justify-between gap-5 p-5">
          <div className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Giao bài cho học sinh</DialogTitle>
              <DialogDescription className="text-xs">
                Chọn đề thi, một hoặc nhiều lớp nhận bài, hạn nộp và tuỳ chọn làm bài.
              </DialogDescription>
            </DialogHeader>

            <AssignDialogTargetSection
              publishedExams={state.publishedExams}
              examsLoading={state.examsLoading}
              effectiveExamId={state.effectiveExamId}
              onExamChange={state.setExamId}
              target={state.target}
              onTargetChange={state.setTarget}
              classes={state.classes}
              classesLoading={state.classesLoading}
              selectedClassIds={state.effectiveClassIds}
              onToggleClass={state.toggleClass}
              onToggleAllClasses={state.toggleAllClasses}
              effectiveRosterClassId={state.effectiveRosterClassId}
              onRosterClassChange={state.onRosterClassChange}
              roster={state.roster}
              rosterLoading={state.rosterLoading}
              studentIds={state.studentIds}
              onToggleStudent={state.toggleStudent}
              onToggleAllStudents={state.toggleAllStudents}
              submitting={state.submitting}
            />

            <AssignDialogAdvancedSection
              deadline={state.deadline}
              onDeadlineChange={state.setDeadline}
              unlimited={state.unlimited}
              onUnlimitedChange={state.setUnlimited}
              advanced={state.advanced}
              onAdvancedChange={state.setAdvanced}
              maxAttempts={state.maxAttempts}
              onMaxAttemptsChange={state.setMaxAttempts}
              shuffle={state.shuffle}
              onShuffleChange={state.setShuffle}
              showScores={state.showScores}
              onShowScoresChange={state.setShowScores}
              submitting={state.submitting}
            />
          </div>

          <DialogFooter className="border-t border-border pt-4">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={state.submitting}
            >
              Hủy
            </Button>
            <Button onClick={state.handleSubmit} className="font-semibold" disabled={state.submitting}>
              {state.submitting ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <IconChecklist data-icon="inline-start" />
              )}
              {state.submitting ? "Đang giao..." : "Giao bài"}
            </Button>
          </DialogFooter>
        </div>

        <AssignDialogPreview
          selectedExam={state.selectedExam}
          target={state.target}
          selectedClasses={state.selectedClasses}
          rosterClass={state.rosterClass}
          selectedStudentCount={state.studentIds.length}
          recipientCount={state.recipientCount}
          unlimited={state.unlimited}
          deadline={state.deadline}
          maxAttempts={state.maxAttempts}
          shuffle={state.shuffle}
          showScores={state.showScores}
          progress={state.progress}
        />
      </DialogContent>
    </Dialog>
  )
}
