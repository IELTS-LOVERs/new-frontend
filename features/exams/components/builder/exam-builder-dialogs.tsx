"use client"

import type { BandThreshold } from "@/lib/api/types"
import type { ExamBuilderState } from "@/features/exams/hooks/use-exam-builder-state"
import { BandConversionDialog } from "@/features/exams/components/band-conversion-dialog"
import { ExamCurriculumDialog } from "@/features/exams/components/exam-curriculum-dialog"
import { ExamResourcesDialog } from "@/features/exams/components/exam-resources-dialog"
import { AssignDialog } from "@/components/shared/assign-dialog"
import { ExamMediaDialogs } from "./exam-media-dialogs"
import { ExamPublishDialogs } from "./exam-publish-dialogs"

export function ExamBuilderDialogs({ state }: { state: ExamBuilderState }) {
  const {
    examId,
    examQuery,
    exam,
    resources,
    assignOpen,
    setAssignOpen,
    curriculumOpen,
    setCurriculumOpen,
    resourcesOpen,
    setResourcesOpen,
    bandDialogOpen,
    setBandDialogOpen,
    updateExam,
    handleCurriculumSynced,
    handleResourcesSynced,
  } = state

  if (!exam) return null

  return (
    <>
      <ExamPublishDialogs state={state} />
      <ExamMediaDialogs state={state} />

      <AssignDialog open={assignOpen} onOpenChange={setAssignOpen} initialExamId={examId} />

      <ExamCurriculumDialog
        open={curriculumOpen}
        onOpenChange={setCurriculumOpen}
        examId={examId}
        examTitle={exam.title}
        examSkills={Array.from(new Set(exam.sections.map((s) => s.skill)))}
        curriculum={exam.curriculum}
        onSuccess={handleCurriculumSynced}
      />

      <ExamResourcesDialog
        open={resourcesOpen}
        onOpenChange={setResourcesOpen}
        examId={examId}
        resources={resources}
        richMedia={exam.richMedia}
        onSuccess={handleResourcesSynced}
      />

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
    </>
  )
}
