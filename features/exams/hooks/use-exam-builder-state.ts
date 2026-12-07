"use client"

import * as React from "react"
import type { BuilderSection, SkillType } from "@/lib/api/types"
import type { UpdateExamLessonResponse } from "@/lib/api/exams"
import { useExamBuilderDialogs } from "./use-exam-builder-dialogs"
import {
  useExamBuilderPersistence,
  type ExamSaveStatus,
} from "./use-exam-builder-persistence"
import { useExamBuilderPublish } from "./use-exam-builder-publish"
import { useExamBuilderSections } from "./use-exam-builder-sections"
import { useExamBuilderDnd } from "./use-exam-builder-dnd"
import { useExamBuilderBank } from "./use-exam-builder-bank"
import { useExamBuilderGroups } from "./use-exam-builder-groups"

export const SKILL_ORDER: SkillType[] = ["listening", "reading", "writing", "speaking"]

export type { ExamSaveStatus }

export function useExamBuilderState(examId: string) {
  const [activeIndex, setActiveIndex] = React.useState(0)
  const dialogs = useExamBuilderDialogs()

  const persistence = useExamBuilderPersistence(examId, {
    setSaveConfirmOpen: dialogs.setSaveConfirmOpen,
    setErrorsOpen: dialogs.setErrorsOpen,
  })

  const publish = useExamBuilderPublish({
    exam: persistence.exam,
    openAt: persistence.openAt,
    closeAt: persistence.closeAt,
    numbering: persistence.numbering,
    getLatestSnapshot: persistence.getLatestSnapshot,
    hasPendingSave: persistence.hasPendingSave,
    isDirty: persistence.isDirty,
    resetHydration: persistence.resetHydration,
    requestResync: persistence.requestResync,
    markPublished: persistence.markPublished,
    syncIssues: persistence.syncIssues,
    examQuery: persistence.examQuery,
    publishMutation: persistence.publishMutation,
    doSave: persistence.doSave,
    commitExamUpdate: persistence.commitExamUpdate,
    setStatus: persistence.setStatus,
    setResources: persistence.setResources,
    setErrorsOpen: dialogs.setErrorsOpen,
    setPublishConfirmOpen: dialogs.setPublishConfirmOpen,
    setSuccessOpen: dialogs.setSuccessOpen,
  })

  const {
    exam,
    latestRef,
    commitExamUpdate,
    markDirty,
    requestResync,
    examQuery,
  } = persistence

  const refetchExam = examQuery.refetch
  const handleLessonSynced = React.useCallback(
    (updated: UpdateExamLessonResponse) => {
      const introMap = new Map(
        updated.audioIntroBySection.map((item) => [item.sectionId, item.seconds])
      )
      commitExamUpdate((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          lessonContent: updated.lessonContent,
          practiceFlow: updated.practiceFlow,
          sections: prev.sections.map((sec) => {
            if (sec.skill !== "listening" || !sec.id) return sec
            const nextIntro = introMap.get(sec.id)
            return nextIntro !== undefined
              ? { ...sec, audioIntroEndSeconds: nextIntro }
              : { ...sec, audioIntroEndSeconds: undefined }
          }),
        }
      })
      requestResync()
      void refetchExam()
    },
    [commitExamUpdate, refetchExam, requestResync]
  )
  const examReadonly = false
  const active: BuilderSection | undefined = exam?.sections[activeIndex]
  const activeMedia = active?.media ?? []
  const activeAudio = activeMedia.filter((m) => m.type === "audio")
  const activeImages = activeMedia.filter((m) => m.type === "image")

  const sections = useExamBuilderSections({
    setActiveIndex,
    latestRef,
    commitExamUpdate,
    markDirty,
    setDeleteTargetIndex: dialogs.setDeleteTargetIndex,
  })

  const dnd = useExamBuilderDnd({
    exam,
    setActiveIndex,
    commitExamUpdate,
    markDirty,
  })

  const bank = useExamBuilderBank({
    active,
    activeIndex,
    commitExamUpdate,
    markDirty,
    setBankOpen: dialogs.setBankOpen,
  })

  const groups = useExamBuilderGroups({
    activeIndex,
    latestRef,
    commitExamUpdate,
    markDirty,
    setGroupTypePickerOpen: dialogs.setGroupTypePickerOpen,
  })

  const grouped = React.useMemo(
    () =>
      SKILL_ORDER.map((skill) => ({
        skill,
        sections: (exam?.sections ?? [])
          .map((section, index) => ({ section, index }))
          .filter((x) => x.section.skill === skill),
      })).filter((g) => g.sections.length > 0),
    [exam?.sections]
  )

  const deleteTarget =
    dialogs.deleteTargetIndex !== null && exam
      ? exam.sections[dialogs.deleteTargetIndex]
      : undefined

  return {
    examId,
    examQuery: persistence.examQuery,
    updateMutation: persistence.updateMutation,
    publishMutation: persistence.publishMutation,
    exam,
    status: persistence.status,
    openAt: persistence.openAt,
    closeAt: persistence.closeAt,
    activeIndex,
    setActiveIndex,
    saveStatus: persistence.saveStatus,
    lastSavedAt: persistence.lastSavedAt,
    resources: persistence.resources,
    savingBankId: bank.savingBankId,
    attemptsCount: persistence.attemptsCount,
    activeAttemptsCount: persistence.activeAttemptsCount,
    numbering: persistence.numbering,
    examReadonly,
    active,
    activeMedia,
    activeAudio,
    activeImages,
    issues: publish.issues,
    errors: publish.errors,
    warnings: publish.warnings,
    grouped,
    deleteTarget,
    ...dialogs,
    ...dnd,
    handleExplicitSave: persistence.handleExplicitSave,
    confirmSave: persistence.confirmSave,
    handlePublish: publish.handlePublish,
    doPublish: publish.doPublish,
    updateExam: persistence.updateExam,
    updateSection: sections.updateSection,
    addSectionMedia: sections.addSectionMedia,
    removeSectionMedia: sections.removeSectionMedia,
    updateSectionPart: sections.updateSectionPart,
    setOpenAtWithDirty: persistence.setOpenAtWithDirty,
    setCloseAtWithDirty: persistence.setCloseAtWithDirty,
    addGroupsFromBank: bank.addGroupsFromBank,
    saveGroupToBank: bank.saveGroupToBank,
    addSection: sections.addSection,
    ...groups,
    performRemoveSection: sections.performRemoveSection,
    requestRemoveSection: sections.requestRemoveSection,
    duplicateSection: sections.duplicateSection,
    handleRenumberAll: sections.handleRenumberAll,
    handleCurriculumSynced: publish.handleCurriculumSynced,
    handleResourcesSynced: publish.handleResourcesSynced,
    handleLessonSynced,
  }
}

export type ExamBuilderState = ReturnType<typeof useExamBuilderState>
