"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import type { DragEndEvent } from "@dnd-kit/core"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { computeReorder } from "@/features/collections/lib/compute-reorder"
import {
  useAddExamsToCollectionMutation,
  useCollectionDetailQuery,
  useCollectionTreeQuery,
  useCreateCollectionMutation,
  useDeleteCollectionMutation,
  useMoveExamsBetweenCollectionsMutation,
  useRemoveExamFromCollectionMutation,
  useUpdateCollectionMutation,
  useUpdateExamInCollectionMutation,
} from "@/hooks/use-collections"
import { useCurriculumReorderMutation } from "@/app/teacher/collections/_components/use-curriculum-reorder"
import { formatApiError } from "@/lib/api/error-messages"
import { queryKeys } from "@/lib/api/query-keys"
import type { CollectionDetailExam, SkillType } from "@/lib/api/types"
import type { EditingCollectionNode } from "@/app/teacher/collections/_components/collection-form-dialog"
import type { DeletingCollectionTarget } from "@/app/teacher/collections/_components/collection-tree-panel"
import {
  filterCollectionTree,
  flattenCollectionTree,
  getMoveTargetCollections,
  groupCollectionExamsByTest,
  resolveActiveCollectionId,
} from "@/app/teacher/collections/collection-helpers"

export function useCollectionsActions() {
  const queryClient = useQueryClient()
  const searchParams = useSearchParams()
  const router = useRouter()
  const selectedIdFromUrl = searchParams.get("c")

  const treeQuery = useCollectionTreeQuery()
  const tree = React.useMemo(() => treeQuery.data ?? [], [treeQuery.data])
  const [treeSearch, setTreeSearch] = React.useState("")
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false)

  const allNodesFlat = React.useMemo(() => flattenCollectionTree(tree), [tree])
  const activeColId = React.useMemo(
    () => resolveActiveCollectionId(selectedIdFromUrl, allNodesFlat),
    [selectedIdFromUrl, allNodesFlat]
  )

  const handleSelectCollection = (id: string) => {
    setSelectedColExamIds([])
    router.replace(`/teacher/materials/exams?tab=collections&c=${id}`)
    setMobileSheetOpen(false)
  }

  const detailQuery = useCollectionDetailQuery(activeColId || "", !!activeColId)
  const activeCol = detailQuery.data?.collection
  const exams = React.useMemo(
    () => detailQuery.data?.exams || [],
    [detailQuery.data?.exams]
  )
  const activeRootNode = tree.find((r) => r._id === activeColId)
  const hasChildren = (activeRootNode?.children?.length ?? 0) > 0

  const createMutation = useCreateCollectionMutation()
  const updateMutation = useUpdateCollectionMutation()
  const deleteMutation = useDeleteCollectionMutation()
  const addExamsMutation = useAddExamsToCollectionMutation()
  const curriculumReorderMutation = useCurriculumReorderMutation()
  const updateExamMutation = useUpdateExamInCollectionMutation()
  const removeExamMutation = useRemoveExamFromCollectionMutation()
  const moveExamsMutation = useMoveExamsBetweenCollectionsMutation()

  const [colDialogOpen, setColDialogOpen] = React.useState(false)
  const [editingNode, setEditingNode] =
    React.useState<EditingCollectionNode | null>(null)
  const [formColName, setFormColName] = React.useState("")
  const [formColParentId, setFormColParentId] = React.useState<string>("root")
  const [formColDesc, setFormColDesc] = React.useState("")
  const [formColIsPremium, setFormColIsPremium] = React.useState(false)
  const [formColSkills, setFormColSkills] = React.useState<SkillType[]>([])

  const [selectedColExamIds, setSelectedColExamIds] = React.useState<string[]>([])
  const [moveDialogOpen, setMoveDialogOpen] = React.useState(false)
  const [moveTargetColId, setMoveTargetColId] = React.useState("")

  const [deletingCol, setDeletingCol] =
    React.useState<DeletingCollectionTarget | null>(null)
  const [addDialogOpen, setAddDialogOpen] = React.useState(false)

  const [editingExam, setEditingExam] =
    React.useState<CollectionDetailExam | null>(null)
  const [editTestNumber, setEditTestNumber] = React.useState("1")
  const [editPart, setEditPart] = React.useState("1")
  const [editOrderIndex, setEditOrderIndex] = React.useState("0")
  const [removingExam, setRemovingExam] =
    React.useState<CollectionDetailExam | null>(null)

  const groupedExams = React.useMemo(() => groupCollectionExamsByTest(exams), [exams])
  const moveTargets = React.useMemo(
    () => getMoveTargetCollections(tree, activeColId),
    [tree, activeColId]
  )
  const filteredTree = React.useMemo(
    () => filterCollectionTree(tree, treeSearch),
    [tree, treeSearch]
  )

  const handleDragEnd = async (event: DragEndEvent, testNumber: number) => {
    const { active, over } = event
    if (!over || active.id === over.id || !activeColId) return
    const reordered = computeReorder(exams, String(active.id), String(over.id), testNumber)
    if (reordered.length === 0) return
    try {
      await curriculumReorderMutation.mutateAsync(
        reordered.map((item) => ({
          examId: item.examId,
          orderIndex: item.orderIndex,
          ...(activeCol?.name ? { collectionName: activeCol.name } : {}),
        }))
      )
      toast.success("Đã lưu thứ tự đề thi")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể cập nhật thứ tự đề thi"))
    }
  }

  const handleOpenCreate = (defaultParentId?: string) => {
    setEditingNode(null)
    setFormColName("")
    setFormColParentId(defaultParentId || "root")
    setFormColDesc("")
    setFormColIsPremium(false)
    const parentNode = defaultParentId ? tree.find((n) => n._id === defaultParentId) : undefined
    setFormColSkills(parentNode?.skills ? [...parentNode.skills] : [])
    setColDialogOpen(true)
  }

  const handleOpenEdit = (
    id: string,
    name: string,
    parentId?: string | null,
    description?: string,
    isPremium?: boolean,
    skills?: SkillType[]
  ) => {
    setEditingNode({ id, name, parentId, description, isPremium, skills })
    setFormColName(name)
    setFormColParentId(parentId || "root")
    setFormColDesc(description || "")
    setFormColIsPremium(Boolean(isPremium))
    setFormColSkills(skills ? [...skills] : [])
    setColDialogOpen(true)
  }

  const handleSaveCollection = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formColName.trim()) {
      toast.error("Vui lòng nhập tên bộ đề")
      return
    }
    const parentId = formColParentId === "root" ? null : formColParentId
    try {
      if (editingNode?.id) {
        await updateMutation.mutateAsync({
          id: editingNode.id,
          payload: {
            name: formColName.trim(),
            parentId,
            description: formColDesc.trim() || null,
            isPremium: formColIsPremium,
            skills: formColSkills,
          },
        })
        toast.success("Cập nhật bộ đề thành công")
      } else {
        const created = await createMutation.mutateAsync({
          name: formColName.trim(),
          parentId,
          description: formColDesc.trim() || undefined,
          isPremium: formColIsPremium,
          skills: formColSkills,
        })
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
        toast.success("Tạo bộ đề thành công")
        handleSelectCollection(created._id)
      }
      setColDialogOpen(false)
    } catch (err) {
      toast.error(formatApiError(err, "Thao tác thất bại"))
    }
  }

  const openMoveDialog = (examIds: string[]) => {
    setSelectedColExamIds(examIds)
    const preferredChild = activeRootNode?.children?.[0]?._id ?? moveTargets[0]?.id ?? ""
    setMoveTargetColId(preferredChild)
    setMoveDialogOpen(true)
  }

  const handleConfirmMoveExams = async () => {
    if (!activeColId || !moveTargetColId || selectedColExamIds.length === 0) return
    try {
      const res = await moveExamsMutation.mutateAsync({
        sourceCollectionId: activeColId,
        payload: { targetCollectionId: moveTargetColId, examIds: selectedColExamIds },
      })
      toast.success(res.message || `Đã chuyển ${res.count} đề thi sang bộ đề mới`)
      setMoveDialogOpen(false)
      setSelectedColExamIds([])
    } catch (err) {
      toast.error(formatApiError(err, "Không thể chuyển đề thi"))
    }
  }

  const handleDeleteCollection = async () => {
    if (!deletingCol) return
    try {
      await deleteMutation.mutateAsync(deletingCol.id)
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
      toast.success("Đã xoá bộ đề thành công")
      setDeletingCol(null)
      router.replace("/teacher/materials/exams?tab=collections")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể xoá bộ đề"))
    }
  }

  const handleAddExams = async (payload: {
    examIds: string[]
    testNumber: number
    part: number
  }): Promise<boolean> => {
    if (payload.examIds.length === 0 || !activeColId) return false
    try {
      await addExamsMutation.mutateAsync({ id: activeColId, payload })
      toast.success(`Đã thêm ${payload.examIds.length} bài thi vào bộ đề`)
      return true
    } catch (err) {
      toast.error(formatApiError(err, "Không thể thêm đề"))
      return false
    }
  }

  const handleSaveExamPosition = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingExam || !activeColId) return
    try {
      await updateExamMutation.mutateAsync({
        id: activeColId,
        examId: editingExam._id,
        payload: {
          testNumber: parseInt(editTestNumber, 10) || 1,
          part: parseInt(editPart, 10) || 1,
          orderIndex: parseInt(editOrderIndex, 10) || 0,
        },
      })
      toast.success("Cập nhật vị trí bài thi thành công")
      setEditingExam(null)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể cập nhật bài thi"))
    }
  }

  const handleRemoveExam = async () => {
    if (!removingExam || !activeColId) return
    try {
      await removeExamMutation.mutateAsync({
        id: activeColId,
        examId: removingExam._id,
      })
      toast.success("Đã gỡ bài thi khỏi bộ đề")
      setRemovingExam(null)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể gỡ bài thi"))
    }
  }

  return {
    tree,
    treeQuery,
    treeSearch,
    setTreeSearch,
    mobileSheetOpen,
    setMobileSheetOpen,
    filteredTree,
    activeColId,
    activeCol,
    activeRootNode,
    hasChildren,
    exams,
    groupedExams,
    detailQuery,
    selectedColExamIds,
    setSelectedColExamIds,
    moveTargets,
    moveDialogOpen,
    setMoveDialogOpen,
    moveTargetColId,
    setMoveTargetColId,
    colDialogOpen,
    setColDialogOpen,
    editingNode,
    formColName,
    setFormColName,
    formColParentId,
    setFormColParentId,
    formColDesc,
    setFormColDesc,
    formColIsPremium,
    setFormColIsPremium,
    formColSkills,
    setFormColSkills,
    deletingCol,
    setDeletingCol,
    addDialogOpen,
    setAddDialogOpen,
    editingExam,
    setEditingExam,
    editTestNumber,
    setEditTestNumber,
    editPart,
    setEditPart,
    editOrderIndex,
    setEditOrderIndex,
    removingExam,
    setRemovingExam,
    createMutation,
    updateMutation,
    deleteMutation,
    addExamsMutation,
    updateExamMutation,
    removeExamMutation,
    moveExamsMutation,
    handleSelectCollection,
    handleDragEnd,
    handleOpenCreate,
    handleOpenEdit,
    handleSaveCollection,
    openMoveDialog,
    handleConfirmMoveExams,
    handleDeleteCollection,
    handleAddExams,
    handleSaveExamPosition,
    handleRemoveExam,
  }
}
