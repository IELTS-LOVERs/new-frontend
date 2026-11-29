"use client"

import * as React from "react"
import { toast } from "sonner"
import {
  QUESTION_GROUP_TYPE_LABEL,
  defaultGroupConfig,
  defaultGroupInstructions,
} from "@/lib/format"
import type {
  BuilderExam,
  BuilderQuestionGroup,
  BuilderQuestionItem,
  QuestionGroupType,
} from "@/lib/api/types"
import { createClientId } from "@/lib/utils"
import type { BuilderSnapshot } from "./use-exam-builder-persistence"

interface UseExamBuilderGroupsArgs {
  activeIndex: number
  latestRef: React.RefObject<BuilderSnapshot>
  commitExamUpdate: (updater: (prev: BuilderExam | null) => BuilderExam | null) => BuilderExam | null
  markDirty: () => void
  setGroupTypePickerOpen: React.Dispatch<React.SetStateAction<boolean>>
}

export function useExamBuilderGroups({
  activeIndex,
  latestRef,
  commitExamUpdate,
  markDirty,
  setGroupTypePickerOpen,
}: UseExamBuilderGroupsArgs) {
  const addQuestionGroup = React.useCallback(
    (groupType: QuestionGroupType) => {
      let added = false
      commitExamUpdate((prev) => {
        if (!prev || !prev.sections[activeIndex]) return prev
        added = true
        const config = defaultGroupConfig(groupType)
        // "Choose TWO letters" is authored as one answer box per correct letter
        // (Q9, Q10…), otherwise the whole group collapses into a single number.
        const seededCount =
          groupType === "multiple_choice_multiple"
            ? Math.max(2, Number(config?.maxSelections) || 2)
            : 0
        const newGroup: BuilderQuestionGroup = {
          id: createClientId("new"),
          groupType,
          instructions: defaultGroupInstructions(groupType),
          config,
          questions: Array.from({ length: seededCount }, (_, index) => ({
            id: createClientId("new-q"),
            questionNumber: index + 1,
            prompt: "",
            points: 1,
            acceptedAnswers: [],
          })),
        }
        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex
              ? { ...s, questionGroups: [...(s.questionGroups ?? []), newGroup] }
              : s
          ),
        }
      })
      if (!added) return
      markDirty()
      setGroupTypePickerOpen(false)
      toast.success(`Đã thêm nhóm "${QUESTION_GROUP_TYPE_LABEL[groupType]}"`)
    },
    [activeIndex, commitExamUpdate, markDirty, setGroupTypePickerOpen]
  )

  const ensureQuestionCountInGroup = React.useCallback(
    (groupId: string, count: number) => {
      const currentSection = latestRef.current.exam?.sections[activeIndex]
      if (!currentSection) return
      const target = Math.max(1, Math.min(10, Math.round(count)))
      const currentGroup = (currentSection.questionGroups ?? []).find((g) => g.id === groupId)
      if (currentGroup && currentGroup.questions.length > target) {
        const dropped = currentGroup.questions.slice(target)
        if (dropped.some((q) => (q.acceptedAnswers ?? []).length > 0)) {
          toast.error(
            "Không thể bớt câu: câu bị bỏ vẫn còn đáp án đúng. Hãy xoá đáp án trước."
          )
          return
        }
      }

      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sec = prev.sections[activeIndex]
        if (!sec) return prev
        const groups = sec.questionGroups ?? []
        let maxQNum = 0
        for (const group of groups) {
          for (const question of group.questions) {
            if (question.questionNumber > maxQNum) maxQNum = question.questionNumber
          }
        }

        const nextGroups = groups.map((group) => {
          if (group.id !== groupId) return group
          if (group.questions.length === target) return group

          if (group.questions.length > target) {
            const dropped = group.questions.slice(target)
            if (dropped.some((q) => (q.acceptedAnswers ?? []).length > 0)) {
              return group
            }
            return { ...group, questions: group.questions.slice(0, target) }
          }

          const extra: BuilderQuestionItem[] = Array.from(
            { length: target - group.questions.length },
            (_, index) => ({
              id: createClientId("new-q"),
              questionNumber: maxQNum + index + 1,
              prompt: "",
              points: 1,
              acceptedAnswers: [],
            })
          )
          const questions = [...group.questions, ...extra]
          if (group.groupType === "multiple_choice_multiple") {
            const letters = group.questions.flatMap(
              (question) => question.acceptedAnswers ?? []
            )
            return {
              ...group,
              questions: questions.map((question, index) => ({
                ...question,
                acceptedAnswers: letters[index] ? [letters[index]] : [],
              })),
            }
          }
          return { ...group, questions }
        })

        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex ? { ...s, questionGroups: nextGroups } : s
          ),
        }
      })
      markDirty()
    },
    [activeIndex, commitExamUpdate, latestRef, markDirty]
  )

  const removeQuestionGroup = React.useCallback(
    (groupId: string) => {
      let removed = false
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sec = prev.sections[activeIndex]
        if (!sec) return prev
        const nextGroups = (sec.questionGroups ?? []).filter((g) => g.id !== groupId)
        if (nextGroups.length === (sec.questionGroups ?? []).length) return prev
        removed = true
        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex ? { ...s, questionGroups: nextGroups } : s
          ),
        }
      })
      if (!removed) return
      markDirty()
      toast.success("Đã xóa nhóm câu hỏi")
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  const addQuestionToGroup = React.useCallback(
    (groupId: string) => {
      let added = false
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sec = prev.sections[activeIndex]
        if (!sec) return prev
        const groups = [...(sec.questionGroups ?? [])]
        const groupIndex = groups.findIndex((g) => g.id === groupId)
        if (groupIndex === -1) return prev
        const group = groups[groupIndex]

        let maxQNum = 0
        for (const g of groups) {
          for (const q of g.questions) {
            if (q.questionNumber > maxQNum) maxQNum = q.questionNumber
          }
        }

        const newQ: BuilderQuestionItem = {
          id: createClientId("new-q"),
          questionNumber: maxQNum + 1,
          prompt: "",
          points: 1,
          acceptedAnswers: [],
        }
        groups[groupIndex] = {
          ...group,
          questions: [...group.questions, newQ],
        }
        added = true
        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex ? { ...s, questionGroups: groups } : s
          ),
        }
      })
      if (added) markDirty()
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  const removeQuestionFromGroup = React.useCallback(
    (groupId: string, questionId: string) => {
      let removed = false
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sec = prev.sections[activeIndex]
        if (!sec) return prev
        const groups = [...(sec.questionGroups ?? [])]
        const groupIndex = groups.findIndex((g) => g.id === groupId)
        if (groupIndex === -1) return prev
        const group = groups[groupIndex]
        groups[groupIndex] = {
          ...group,
          questions: group.questions.filter((q) => q.id !== questionId),
        }
        removed = true
        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex ? { ...s, questionGroups: groups } : s
          ),
        }
      })
      if (removed) markDirty()
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  const updateQuestionInGroup = React.useCallback(
    (groupId: string, questionId: string, patch: Partial<BuilderQuestionItem>) => {
      let updated = false
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sec = prev.sections[activeIndex]
        if (!sec) return prev
        const groups = [...(sec.questionGroups ?? [])]
        const groupIndex = groups.findIndex((g) => g.id === groupId)
        if (groupIndex === -1) return prev
        const group = groups[groupIndex]
        groups[groupIndex] = {
          ...group,
          questions: group.questions.map((q) =>
            q.id === questionId ? { ...q, ...patch } : q
          ),
        }
        updated = true
        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex ? { ...s, questionGroups: groups } : s
          ),
        }
      })
      if (updated) markDirty()
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  const updateQuestionGroup = React.useCallback(
    (groupId: string, patch: Partial<BuilderQuestionGroup>) => {
      let updated = false
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const sec = prev.sections[activeIndex]
        if (!sec) return prev
        const groups = [...(sec.questionGroups ?? [])]
        const groupIndex = groups.findIndex((g) => g.id === groupId)
        if (groupIndex === -1) return prev
        groups[groupIndex] = { ...groups[groupIndex], ...patch }
        updated = true
        return {
          ...prev,
          sections: prev.sections.map((s, idx) =>
            idx === activeIndex ? { ...s, questionGroups: groups } : s
          ),
        }
      })
      if (updated) markDirty()
    },
    [activeIndex, commitExamUpdate, markDirty]
  )

  return {
    addQuestionGroup,
    ensureQuestionCountInGroup,
    removeQuestionGroup,
    addQuestionToGroup,
    removeQuestionFromGroup,
    updateQuestionInGroup,
    updateQuestionGroup,
  }
}
