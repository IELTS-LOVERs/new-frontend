"use client"

import * as React from "react"
import { toast } from "sonner"
import type { BuilderExam } from "@/lib/api/types"
import { renumberEverything } from "@/features/exams/lib/exam-builder-helpers"

interface UseExamBuilderDndArgs {
  exam: BuilderExam | null
  setActiveIndex: React.Dispatch<React.SetStateAction<number>>
  commitExamUpdate: (updater: (prev: BuilderExam | null) => BuilderExam | null) => BuilderExam | null
  markDirty: () => void
}

export function useExamBuilderDnd({
  exam,
  setActiveIndex,
  commitExamUpdate,
  markDirty,
}: UseExamBuilderDndArgs) {
  const [dragIndex, setDragIndex] = React.useState<number | null>(null)
  const [dropTarget, setDropTarget] = React.useState<{
    index: number
    position: "top" | "bottom"
  } | null>(null)

  const moveSectionWithinSkill = React.useCallback(
    (fromIndex: number, overIndex: number, position: "top" | "bottom") => {
      let nextActiveIdx: number | undefined
      commitExamUpdate((prev) => {
        if (!prev) return prev
        const from = prev.sections[fromIndex]
        const over = prev.sections[overIndex]
        if (!from || !over || from.skill !== over.skill) return prev

        const skillPositions = prev.sections
          .map((section, i) => (section.skill === from.skill ? i : -1))
          .filter((i) => i !== -1)
        const ordered = skillPositions.map((i) => prev.sections[i])
        const fromPos = skillPositions.indexOf(fromIndex)
        const overPos = skillPositions.indexOf(overIndex)
        if (fromPos === -1 || overPos === -1) return prev

        const [moved] = ordered.splice(fromPos, 1)
        let insertPos = overPos + (position === "bottom" ? 1 : 0)
        if (fromPos < insertPos) insertPos -= 1
        insertPos = Math.max(0, Math.min(insertPos, ordered.length))
        if (insertPos === fromPos) return prev

        ordered.splice(insertPos, 0, moved)
        const nextSections = [...prev.sections]
        skillPositions.forEach((arrayIndex, k) => {
          nextSections[arrayIndex] = ordered[k]
        })
        nextActiveIdx = skillPositions[insertPos]
        return { ...prev, sections: renumberEverything(nextSections) }
      })
      if (nextActiveIdx !== undefined) {
        setActiveIndex(nextActiveIdx)
        markDirty()
        toast.success("Đã đổi thứ tự phần thi")
      }
    },
    [commitExamUpdate, markDirty, setActiveIndex]
  )

  const handleDragStart = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>, index: number) => {
      setDragIndex(index)
      event.dataTransfer.effectAllowed = "move"
      if (typeof event.dataTransfer?.setData === "function") {
        try {
          event.dataTransfer.setData("text/plain", String(index))
        } catch (err) {
          console.debug("dataTransfer.setData restricted during dragstart", err)
        }
      }
    },
    []
  )

  const handleDragOver = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>, index: number) => {
      if (dragIndex === null || !exam) return
      const from = exam.sections[dragIndex]
      const over = exam.sections[index]
      if (!from || !over || from.skill !== over.skill) return
      event.preventDefault()
      event.dataTransfer.dropEffect = "move"
      const rect = event.currentTarget.getBoundingClientRect()
      const position: "top" | "bottom" =
        event.clientY - rect.top < rect.height / 2 ? "top" : "bottom"
      setDropTarget((prev) =>
        prev && prev.index === index && prev.position === position ? prev : { index, position }
      )
    },
    [dragIndex, exam]
  )

  const handleDragLeave = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>, index: number) => {
      if (!dropTarget || dropTarget.index !== index) return
      const related = event.relatedTarget as Node | null
      if (related && event.currentTarget.contains(related)) return
      setDropTarget(null)
    },
    [dropTarget]
  )

  const handleDropSection = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>, index: number) => {
      event.preventDefault()
      if (dragIndex === null) return
      const position =
        dropTarget && dropTarget.index === index ? dropTarget.position : "bottom"
      if (dragIndex !== index) moveSectionWithinSkill(dragIndex, index, position)
      setDragIndex(null)
      setDropTarget(null)
    },
    [dragIndex, dropTarget, moveSectionWithinSkill]
  )

  const handleDragEnd = React.useCallback(() => {
    setDragIndex(null)
    setDropTarget(null)
  }, [])

  return {
    dragIndex,
    dropTarget,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDropSection,
    handleDragEnd,
  }
}
