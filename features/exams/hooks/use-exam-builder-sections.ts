"use client"

import * as React from "react"
import { toast } from "sonner"
import { SKILL_LABEL } from "@/lib/format"
import type {
  BuilderExam,
  BuilderSection,
  MediaItem,
  SkillType,
} from "@/lib/api/types"
import {
  MAX_PARTS,
  cloneSection,
  countSectionQuestions,
  defaultSectionTitle,
  isDefaultSectionTitle,
  renumberEverything,
} from "@/features/exams/lib/exam-builder-helpers"
import {
  DEFAULT_WRITING_TASK_1_INSTRUCTIONS,
  DEFAULT_WRITING_TASK_2_INSTRUCTIONS,
  defaultWritingInstructions,
  ensureWritingSectionGroup,
} from "@/features/exams/lib/writing-authoring"
import {
  defaultSpeakingGroupConfig,
  ensureSpeakingSectionGroup,
  speakingGroupTypeForPart,
} from "@/features/exams/lib/speaking-authoring"
import type { BuilderSnapshot } from "./use-exam-builder-persistence"

interface UseExamBuilderSectionsArgs {
  setActiveIndex: React.Dispatch<React.SetStateAction<number>>
  latestRef: React.RefObject<BuilderSnapshot>
  commitExamUpdate: (updater: (prev: BuilderExam | null) => BuilderExam | null) => BuilderExam | null
  markDirty: () => void
  setDeleteTargetIndex: React.Dispatch<React.SetStateAction<number | null>>
}

export function useExamBuilderSections({
  setActiveIndex,
  latestRef,
  commitExamUpdate,
  markDirty,
  setDeleteTargetIndex,
}: UseExamBuilderSectionsArgs) {
  const updateSection = React.useCallback(
    (index: number, patch: Partial<BuilderSection>) => {
      commitExamUpdate((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          sections: prev.sections.map((s, i) => {
            if (i !== index) return s
            if (patch.media !== undefined && patch.mediaIds === undefined) {
              const nextMediaIds = patch.media.map((m) => m.id)
              const prevPopulatedIds = new Set((s.media ?? []).map((m) => m.id))
              const preservedUnpopulated = (s.mediaIds ?? []).filter(
                (id) => !prevPopulatedIds.has(id)
              )
              return {
                ...s,
                ...patch,
                mediaIds: Array.from(new Set([...preservedUnpopulated, ...nextMediaIds])),
              }
            }
            return { ...s, ...patch }
          }),
        }
      })
      markDirty()
    },
    [commitExamUpdate, markDirty]
  )

  const addSectionMedia = React.useCallback(
    (index: number, item: MediaItem) => {
      commitExamUpdate((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          sections: prev.sections.map((s, i) => {
            if (i !== index) return s
            const existingMedia = s.media ?? []
            const nextMedia = existingMedia.some((m) => m.id === item.id)
              ? existingMedia
              : [...existingMedia, item]
            const nextMediaIds = Array.from(
              new Set([...(s.mediaIds ?? []), item.id])
            )
            return { ...s, media: nextMedia, mediaIds: nextMediaIds }
          }),
        }
      })
      markDirty()
    },
    [commitExamUpdate, markDirty]
  )

  const removeSectionMedia = React.useCallback(
    (index: number, mediaId: string) => {
      commitExamUpdate((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          sections: prev.sections.map((s, i) => {
            if (i !== index) return s
            return {
              ...s,
              media: (s.media ?? []).filter((m) => m.id !== mediaId),
              mediaIds: (s.mediaIds ?? []).filter((id) => id !== mediaId),
            }
          }),
        }
      })
      markDirty()
    },
    [commitExamUpdate, markDirty]
  )

  const updateSectionPart = React.useCallback(
    (index: number, nextPart: number) => {
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const targetSection = prev.sections[index]
        if (!targetSection) return prev
        const nextTitle = isDefaultSectionTitle(targetSection.skill, targetSection.title)
          ? defaultSectionTitle(targetSection.skill, nextPart)
          : targetSection.title
        const nextSections = prev.sections.map((s, idx) => {
          if (idx !== index) return s
          if (s.skill === "speaking") {
            const synced = ensureSpeakingSectionGroup({
              ...s,
              part: nextPart,
              title: nextTitle,
            })
            const grp = synced.questionGroups?.[0]
            if (grp) {
              grp.groupType = speakingGroupTypeForPart(nextPart)
              const prevCfg = grp.config ?? {}
              const nextDefaults = defaultSpeakingGroupConfig(nextPart)
              grp.config = {
                ...prevCfg,
                ...(nextPart === 2
                  ? {
                      prepTimeSeconds:
                        typeof prevCfg.prepTimeSeconds === "number"
                          ? prevCfg.prepTimeSeconds
                          : nextDefaults.prepTimeSeconds,
                      speakTimeSeconds:
                        typeof prevCfg.speakTimeSeconds === "number"
                          ? prevCfg.speakTimeSeconds
                          : nextDefaults.speakTimeSeconds,
                      bulletPoints: Array.isArray(prevCfg.bulletPoints)
                        ? prevCfg.bulletPoints
                        : nextDefaults.bulletPoints,
                    }
                  : {
                      answerTimeSeconds: nextPart === 3 ? 60 : 30,
                    }),
              }
            }
            return synced
          }
          if (s.skill !== "writing") {
            return { ...s, part: nextPart, title: nextTitle }
          }
          const isTask2 = nextPart === 2
          const currentInstr = (s.instructions ?? "").trim()
          const isDefaultInstr =
            !currentInstr ||
            currentInstr === DEFAULT_WRITING_TASK_1_INSTRUCTIONS.trim() ||
            currentInstr === DEFAULT_WRITING_TASK_2_INSTRUCTIONS.trim()
          const nextInstr = isDefaultInstr
            ? defaultWritingInstructions(nextPart)
            : s.instructions
          const synced = ensureWritingSectionGroup({
            ...s,
            part: nextPart,
            title: nextTitle,
            instructions: nextInstr,
          })
          const grp = synced.questionGroups?.[0]
          if (grp) {
            grp.groupType = isTask2 ? "writing_task_2" : "writing_task_1"
            grp.config = {
              ...(grp.config ?? {}),
              minWords: isTask2 ? 250 : 150,
              writingTaskType: null,
            }
          }
          return synced
        })
        const shouldSyncCurriculum =
          prev.kind === "practice" &&
          nextSections.length === 1 &&
          targetSection.skill !== "writing"
        return {
          ...prev,
          sections: nextSections,
          ...(shouldSyncCurriculum
            ? {
                curriculum: {
                  ...(prev.curriculum ?? {}),
                  part: nextPart,
                },
              }
            : {}),
        }
      })
      markDirty()
    },
    [commitExamUpdate, markDirty]
  )

  const addSection = React.useCallback(
    (skill: SkillType) => {
      let exceededMax = false
      let nextActiveIdx: number | undefined
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sameSkill = prev.sections.filter((s) => s.skill === skill)
        if (sameSkill.length >= MAX_PARTS[skill]) {
          exceededMax = true
          return prev
        }
        const nextPart = sameSkill.length + 1
        const baseSection: BuilderSection = {
          skill,
          part: nextPart,
          title: defaultSectionTitle(skill, nextPart),
          instructions: skill === "writing" ? defaultWritingInstructions(nextPart) : "",
          passageText: "",
          transcript: "",
          media: [],
          questionGroups: [],
        }
        const newSection =
          skill === "writing"
            ? ensureWritingSectionGroup(baseSection)
            : skill === "speaking"
              ? ensureSpeakingSectionGroup(baseSection)
              : baseSection
        const nextSections = renumberEverything([...prev.sections, newSection])
        nextActiveIdx = nextSections.length - 1
        return { ...prev, sections: nextSections }
      })
      if (exceededMax) {
        toast.error(`${SKILL_LABEL[skill]} chỉ có tối đa ${MAX_PARTS[skill]} phần.`)
        return
      }
      if (nextActiveIdx !== undefined) {
        setActiveIndex(nextActiveIdx)
        markDirty()
      }
    },
    [commitExamUpdate, markDirty, setActiveIndex]
  )

  const performRemoveSection = React.useCallback(
    (index: number) => {
      let removedTitle: string | null = null
      let nextLength = 0
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const section = prev.sections[index]
        if (!section) return prev
        removedTitle = section.title
        const nextSections = renumberEverything(prev.sections.filter((_, i) => i !== index))
        nextLength = nextSections.length
        return { ...prev, sections: nextSections }
      })
      if (removedTitle === null) return
      setActiveIndex((prev) =>
        nextLength === 0 ? 0 : Math.min(prev > index ? prev - 1 : prev, nextLength - 1)
      )
      setDeleteTargetIndex(null)
      markDirty()
      toast.success(`Đã xoá ${removedTitle} khỏi đề`)
    },
    [commitExamUpdate, markDirty, setActiveIndex, setDeleteTargetIndex]
  )

  const requestRemoveSection = React.useCallback(
    (index: number) => {
      const currentExam = latestRef.current.exam
      if (!currentExam) return
      const section = currentExam.sections[index]
      if (!section) return
      const hasMedia =
        (section.media ?? []).length > 0 || (section.mediaIds?.length ?? 0) > 0
      if (countSectionQuestions(section) === 0 && !hasMedia) {
        performRemoveSection(index)
        return
      }
      setDeleteTargetIndex(index)
    },
    [latestRef, performRemoveSection, setDeleteTargetIndex]
  )

  const duplicateSection = React.useCallback(
    (index: number) => {
      let sourceTitle: string | null = null
      let exceededSkill: SkillType | null = null
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const source = prev.sections[index]
        if (!source) return prev
        const sameSkillCount = prev.sections.filter((s) => s.skill === source.skill).length
        if (sameSkillCount >= MAX_PARTS[source.skill]) {
          exceededSkill = source.skill
          return prev
        }
        sourceTitle = source.title
        const clone = cloneSection(source)
        if (!isDefaultSectionTitle(source.skill, source.title)) {
          clone.title = `${source.title} (bản sao)`
        }
        const nextSections = [...prev.sections]
        nextSections.splice(index + 1, 0, clone)
        return { ...prev, sections: renumberEverything(nextSections) }
      })
      if (exceededSkill) {
        toast.error(
          `${SKILL_LABEL[exceededSkill]} chỉ có tối đa ${MAX_PARTS[exceededSkill]} phần.`
        )
        return
      }
      if (sourceTitle !== null) {
        setActiveIndex(index + 1)
        markDirty()
        toast.success(`Đã nhân bản ${sourceTitle}`)
      }
    },
    [commitExamUpdate, markDirty, setActiveIndex]
  )

  const handleRenumberAll = React.useCallback(() => {
    let totalQuestions: number | null = null
    commitExamUpdate((prev) => {
      if (!prev) return prev
      const nextSections = renumberEverything(prev.sections)
      totalQuestions = nextSections.reduce(
        (acc, section) => acc + countSectionQuestions(section),
        0
      )
      return { ...prev, sections: nextSections }
    })
    if (totalQuestions === null) return
    markDirty()
    toast.success(`Đã đánh số lại toàn bộ ${totalQuestions} câu hỏi theo thứ tự chuẩn`)
  }, [commitExamUpdate, markDirty])

  return {
    updateSection,
    addSectionMedia,
    removeSectionMedia,
    updateSectionPart,
    addSection,
    performRemoveSection,
    requestRemoveSection,
    duplicateSection,
    handleRenumberAll,
  }
}
