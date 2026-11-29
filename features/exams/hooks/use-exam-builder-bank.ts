"use client"

import * as React from "react"
import { toast } from "sonner"
import { formatApiError } from "@/lib/api/error-messages"
import { useCreateQuestionMutation } from "@/hooks/use-questions"
import type { CreateBankGroupPayload } from "@/lib/api/questions"
import { QUESTION_GROUP_TYPE_LABEL } from "@/lib/format"
import type {
  BankQuestionGroup,
  BuilderExam,
  BuilderQuestionGroup,
  BuilderQuestionItem,
  BuilderSection,
  QuestionGroupConfig,
} from "@/lib/api/types"
import {
  alignRichDocPlaceholders,
  alignTemplatePlaceholders,
} from "@/features/questions/lib/completion-template"
import { createClientId } from "@/lib/utils"
import {
  countSectionQuestions,
  deepCloneValue,
  renumberAllQuestions,
} from "@/features/exams/lib/exam-builder-helpers"

interface UseExamBuilderBankArgs {
  active: BuilderSection | undefined
  activeIndex: number
  commitExamUpdate: (updater: (prev: BuilderExam | null) => BuilderExam | null) => BuilderExam | null
  markDirty: () => void
  setBankOpen: React.Dispatch<React.SetStateAction<boolean>>
}

export function useExamBuilderBank({
  active,
  activeIndex,
  commitExamUpdate,
  markDirty,
  setBankOpen,
}: UseExamBuilderBankArgs) {
  const createQuestionMutation = useCreateQuestionMutation()
  const [savingBankId, setSavingBankId] = React.useState<string | null>(null)

  const addGroupsFromBank = React.useCallback(
    (bankGroups: BankQuestionGroup[]) => {
      if (bankGroups.length === 0) return
      let addedToTitle: string | null = null

      commitExamUpdate((prev) => {
        if (!prev) return prev
        const target = prev.sections[activeIndex]
        if (!target) return prev
        addedToTitle = target.title

        const existingGroups = target.questionGroups ?? []
        let maxExistingNumber = 0
        let precedingCount = 0
        for (let idx = 0; idx <= activeIndex; idx += 1) {
          const sec = prev.sections[idx]
          if (!sec || sec.skill !== target.skill) continue
          if (idx < activeIndex) {
            precedingCount += countSectionQuestions(sec)
          }
          for (const group of sec.questionGroups ?? []) {
            for (const question of group.questions) {
              if (question.questionNumber > maxExistingNumber) {
                maxExistingNumber = question.questionNumber
              }
            }
          }
        }
        let maxNumber = Math.max(maxExistingNumber, precedingCount)

        const copies: BuilderQuestionGroup[] = bankGroups.map((bankGroup) => {
          const questions: BuilderQuestionItem[] = bankGroup.questions.map((item) => {
            maxNumber += 1
            return {
              id: createClientId("from-bank-q"),
              questionNumber: maxNumber,
              prompt: item.prompt ?? "",
              promptDoc: item.promptDoc ?? null,
              acceptedAnswers: item.acceptedAnswers ?? [],
              points: item.points ?? 1,
              explanation: item.explanation ?? undefined,
              mediaIds: item.mediaIds ?? [],
            }
          })
          const oldNumbers = bankGroup.questions.map((_, index) => index + 1)
          const newNumbers = questions.map((question) => question.questionNumber)
          const originalTemplate =
            typeof bankGroup.config?.template === "string"
              ? bankGroup.config.template
              : undefined
          const config: QuestionGroupConfig = deepCloneValue(bankGroup.config ?? {})
          if (typeof config.template === "string") {
            // Bank groups store local [1]…[n] blanks; the copy gets global numbers.
            config.template = alignTemplatePlaceholders(
              config.template,
              oldNumbers,
              newNumbers
            )
          }
          if (config.templateDoc) {
            config.templateDoc = alignRichDocPlaceholders(
              config.templateDoc,
              oldNumbers,
              newNumbers,
              originalTemplate
            )
          }
          return {
            id: createClientId("from-bank"),
            groupType: bankGroup.groupType,
            instructions: bankGroup.instructions ?? "",
            instructionsDoc: bankGroup.instructionsDoc ?? null,
            config,
            questions,
          }
        })

        const updatedSections = prev.sections.map((s, idx) =>
          idx === activeIndex
            ? { ...s, questionGroups: [...existingGroups, ...copies] }
            : s
        )
        const hasSubsequentQuestions = prev.sections.some(
          (s, idx) =>
            idx > activeIndex && s.skill === target.skill && countSectionQuestions(s) > 0
        )

        return {
          ...prev,
          sections: hasSubsequentQuestions
            ? renumberAllQuestions(updatedSections)
            : updatedSections,
        }
      })

      if (!addedToTitle) return
      markDirty()
      toast.success(`Đã thêm ${bankGroups.length} nhóm câu hỏi vào ${addedToTitle}`)
      setBankOpen(false)
    },
    [activeIndex, commitExamUpdate, markDirty, setBankOpen]
  )

  const saveGroupToBank = React.useCallback(
    async (group: BuilderQuestionGroup) => {
      if (!active) return
      if (group.questions.length === 0) {
        toast.error("Nhóm chưa có câu hỏi để lưu.")
        return
      }
      setSavingBankId(group.id)
      try {
        const payload: CreateBankGroupPayload = {
          skill: active.skill,
          part: active.part,
          groupType: group.groupType,
          instructions: group.instructions ?? "",
          instructionsDoc: group.instructionsDoc ?? undefined,
          config: group.config ?? {},
          questions: group.questions.map((q) => ({
            prompt: q.prompt ?? "",
            promptDoc: q.promptDoc ?? undefined,
            acceptedAnswers: q.acceptedAnswers ?? [],
            points: q.points ?? 1,
            explanation: q.explanation ?? undefined,
            mediaIds: q.mediaIds ?? [],
          })),
        }
        await createQuestionMutation.mutateAsync(payload)
        toast.success(
          `Đã lưu nhóm "${QUESTION_GROUP_TYPE_LABEL[group.groupType] || group.groupType}" vào ngân hàng`
        )
      } catch (err) {
        toast.error(formatApiError(err, "Không thể lưu nhóm vào ngân hàng."))
      } finally {
        setSavingBankId(null)
      }
    },
    [active, createQuestionMutation]
  )

  return {
    savingBankId,
    addGroupsFromBank,
    saveGroupToBank,
  }
}
