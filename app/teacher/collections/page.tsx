"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import type { DragEndEvent } from "@dnd-kit/core"
import { IconMenu2, IconPlus } from "@tabler/icons-react"
import { toast } from "sonner"
import { PageHeader } from "@/components/shared/page-header"
import { TeacherAuthoringNav } from "@/features/exams/components/teacher-authoring-nav"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { computeReorder } from "@/features/collections/lib/compute-reorder"
import {
  useAddExamsToCollectionMutation,
  useCollectionDetailQuery,
  useCollectionTreeQuery,
  useCreateCollectionMutation,
  useDeleteCollectionMutation,
  useMoveExamsBetweenCollectionsMutation,
  useRemoveExamFromCollectionMutation,
  useReorderExamsMutation,
  useUpdateCollectionMutation,
  useUpdateExamInCollectionMutation,
} from "@/hooks/use-collections"
import { ApiError } from "@/lib/api/client"
import type { CollectionDetailExam } from "@/lib/api/types"
import { AddExamsDialog } from "./_components/add-exams-dialog"
import { CollectionDetailPanel } from "./_components/collection-detail-panel"
import {
  DeleteCollectionAlertDialog,
  EditExamPositionDialog,
  MoveExamsDialog,
  RemoveExamAlertDialog,
} from "./_components/collection-exam-dialogs"
import {
  CollectionFormDialog,
  type EditingCollectionNode,
} from "./_components/collection-form-dialog"
import {
  CollectionTreePanel,
  type DeletingCollectionTarget,
} from "./_components/collection-tree-panel"
import {
  filterCollectionTree,
  flattenCollectionTree,
  getMoveTargetCollections,
  groupCollectionExamsByTest,
  resolveActiveCollectionId,
} from "./collection-helpers"

export default function CollectionsManagementPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const selectedIdFromUrl = searchParams.get("c")

  const treeQuery = useCollectionTreeQuery()
  const tree = React.useMemo(() => treeQuery.data ?? [], [treeQuery.data])
  const [treeSearch, setTreeSearch] = React.useState("")
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false)

  const allNodesFlat = React.useMemo(
    () => flattenCollectionTree(tree),
    [tree]
  )

  const activeColId = React.useMemo(
    () => resolveActiveCollectionId(selectedIdFromUrl, allNodesFlat),
    [selectedIdFromUrl, allNodesFlat]
  )

  const handleSelectCollection = (id: string) => {
    setSelectedColExamIds([])
    router.replace(`/teacher/collections?c=${id}`)
    setMobileSheetOpen(false)
  }

  const detailQuery = useCollectionDetailQuery(
    activeColId || "",
    !!activeColId
  )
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
  const reorderMutation = useReorderExamsMutation()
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

  const [selectedColExamIds, setSelectedColExamIds] = React.useState<string[]>(
    []
  )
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

  const groupedExams = React.useMemo(
    () => groupCollectionExamsByTest(exams),
    [exams]
  )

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

    const reordered = computeReorder(
      exams,
      String(active.id),
      String(over.id),
      testNumber
    )
    if (reordered.length === 0) return

    try {
      await reorderMutation.mutateAsync({
        id: activeColId,
        payload: { items: reordered },
      })
      toast.success("Đã lưu thứ tự đề thi")
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Không thể cập nhật thứ tự đề thi"
      )
    }
  }

  const handleOpenCreate = (defaultParentId?: string) => {
    setEditingNode(null)
    setFormColName("")
    setFormColParentId(defaultParentId || "root")
    setFormColDesc("")
    setFormColIsPremium(false)
    setColDialogOpen(true)
  }

  const handleOpenEdit = (
    id: string,
    name: string,
    parentId?: string | null,
    description?: string,
    isPremium?: boolean
  ) => {
    setEditingNode({ id, name, parentId, description, isPremium })
    setFormColName(name)
    setFormColParentId(parentId || "root")
    setFormColDesc(description || "")
    setFormColIsPremium(Boolean(isPremium))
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
          },
        })
        toast.success("Cập nhật bộ đề thành công")
      } else {
        const created = await createMutation.mutateAsync({
          name: formColName.trim(),
          parentId,
          description: formColDesc.trim() || undefined,
          isPremium: formColIsPremium,
        })
        toast.success("Tạo bộ đề thành công")
        handleSelectCollection(created._id)
      }
      setColDialogOpen(false)
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Thao tác thất bại")
    }
  }

  const openMoveDialog = (examIds: string[]) => {
    setSelectedColExamIds(examIds)
    const preferredChild =
      activeRootNode?.children?.[0]?._id ?? moveTargets[0]?.id ?? ""
    setMoveTargetColId(preferredChild)
    setMoveDialogOpen(true)
  }

  const handleConfirmMoveExams = async () => {
    if (!activeColId || !moveTargetColId || selectedColExamIds.length === 0)
      return
    try {
      const res = await moveExamsMutation.mutateAsync({
        sourceCollectionId: activeColId,
        payload: {
          targetCollectionId: moveTargetColId,
          examIds: selectedColExamIds,
        },
      })
      toast.success(
        res.message || `Đã chuyển ${res.count} đề thi sang bộ đề mới`
      )
      setMoveDialogOpen(false)
      setSelectedColExamIds([])
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Không thể chuyển đề thi"
      )
    }
  }

  const handleDeleteCollection = async () => {
    if (!deletingCol) return
    try {
      await deleteMutation.mutateAsync(deletingCol.id)
      toast.success("Đã xoá bộ đề thành công")
      setDeletingCol(null)
      router.replace("/teacher/collections")
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Không thể xoá bộ đề")
    }
  }

  const handleAddExams = async (payload: {
    examIds: string[]
    testNumber: number
    part: number
  }): Promise<boolean> => {
    if (payload.examIds.length === 0 || !activeColId) return false
    try {
      await addExamsMutation.mutateAsync({
        id: activeColId,
        payload,
      })
      toast.success(`Đã thêm ${payload.examIds.length} bài thi vào bộ đề`)
      return true
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Không thể thêm đề")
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
      toast.error(
        err instanceof ApiError ? err.message : "Không thể cập nhật bài thi"
      )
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
      toast.error(
        err instanceof ApiError ? err.message : "Không thể gỡ bài thi"
      )
    }
  }

  const treePanelProps = {
    filteredTree,
    activeColId,
    treeSearch,
    onTreeSearchChange: setTreeSearch,
    loadingTree: treeQuery.isLoading,
    isTreeError: treeQuery.isError,
    treeError: treeQuery.error,
    onRetryTree: () => {
      void treeQuery.refetch()
    },
    onSelectCollection: handleSelectCollection,
    onOpenCreate: handleOpenCreate,
    onOpenEdit: handleOpenEdit,
    onRequestDelete: setDeletingCol,
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Bộ đề" },
        ]}
        title="Quản lý cây bộ đề (Collections)"
        description="Tổ chức cấu trúc thư mục 2 cấp (Bộ đề gốc → Quyển con), xếp thứ tự Test/Part và liên kết cả Đề thi lẫn Bài luyện tập."
        actions={
          <>
            <div className="md:hidden">
              <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="sm">
                    <IconMenu2 data-icon="inline-start" aria-hidden />
                    Bộ đề
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80 p-4">
                  <SheetHeader className="mb-2">
                    <SheetTitle className="text-left text-base">
                      Danh mục bộ đề
                    </SheetTitle>
                  </SheetHeader>
                  <CollectionTreePanel {...treePanelProps} />
                </SheetContent>
              </Sheet>
            </div>
            <Button
              type="button"
              size="sm"
              className="text-xs font-semibold"
              onClick={() => handleOpenCreate()}
            >
              <IconPlus data-icon="inline-start" aria-hidden />
              <span>Tạo bộ đề gốc</span>
            </Button>
          </>
        }
      />

      <TeacherAuthoringNav activeSection="collections" />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        <Card className="hidden md:block md:col-span-4 lg:col-span-3 p-4 h-[calc(100vh-210px)] sticky top-20 border border-border/80 shadow-none">
          <CollectionTreePanel {...treePanelProps} />
        </Card>

        <div className="col-span-1 md:col-span-8 lg:col-span-9 flex flex-col gap-5">
          <CollectionDetailPanel
            activeCol={activeCol}
            activeRootNode={activeRootNode}
            hasChildren={hasChildren}
            exams={exams}
            groupedExams={groupedExams}
            loadingDetail={detailQuery.isLoading}
            isDetailError={detailQuery.isError}
            detailError={detailQuery.error}
            onRetryDetail={() => {
              void detailQuery.refetch()
            }}
            selectedColExamIds={selectedColExamIds}
            onToggleExamSelect={(examId) =>
              setSelectedColExamIds((prev) =>
                prev.includes(examId)
                  ? prev.filter((id) => id !== examId)
                  : [...prev, examId]
              )
            }
            onClearSelection={() => setSelectedColExamIds([])}
            moveTargetsCount={moveTargets.length}
            onSelectCollection={handleSelectCollection}
            onOpenCreate={handleOpenCreate}
            onOpenEdit={handleOpenEdit}
            onOpenAddExams={() => setAddDialogOpen(true)}
            onOpenMoveDialog={openMoveDialog}
            onEditExamPosition={(ex) => {
              setEditingExam(ex)
              setEditTestNumber(String(ex.curriculum?.testNumber ?? 1))
              setEditPart(String(ex.curriculum?.part ?? 1))
              setEditOrderIndex(String(ex.curriculum?.orderIndex ?? 0))
            }}
            onRemoveExam={setRemovingExam}
            onDragEnd={handleDragEnd}
          />
        </div>
      </div>

      <CollectionFormDialog
        open={colDialogOpen}
        onOpenChange={setColDialogOpen}
        editingNode={editingNode}
        tree={tree}
        name={formColName}
        onNameChange={setFormColName}
        parentId={formColParentId}
        onParentIdChange={setFormColParentId}
        description={formColDesc}
        onDescriptionChange={setFormColDesc}
        isPremium={formColIsPremium}
        onIsPremiumChange={setFormColIsPremium}
        isPending={createMutation.isPending || updateMutation.isPending}
        onSubmit={handleSaveCollection}
      />

      <AddExamsDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        activeCollectionName={activeCol?.name}
        existingExams={exams}
        isPending={addExamsMutation.isPending}
        onSubmit={handleAddExams}
      />

      <EditExamPositionDialog
        editingExam={editingExam}
        onClose={() => setEditingExam(null)}
        testNumber={editTestNumber}
        onTestNumberChange={setEditTestNumber}
        part={editPart}
        onPartChange={setEditPart}
        orderIndex={editOrderIndex}
        onOrderIndexChange={setEditOrderIndex}
        isPending={updateExamMutation.isPending}
        onSubmit={handleSaveExamPosition}
      />

      <RemoveExamAlertDialog
        removingExam={removingExam}
        onClose={() => setRemovingExam(null)}
        isPending={removeExamMutation.isPending}
        onConfirm={handleRemoveExam}
      />

      <DeleteCollectionAlertDialog
        deletingCol={deletingCol}
        onClose={() => setDeletingCol(null)}
        isPending={deleteMutation.isPending}
        onConfirm={handleDeleteCollection}
      />

      <MoveExamsDialog
        open={moveDialogOpen}
        onOpenChange={setMoveDialogOpen}
        activeCollectionName={activeCol?.name}
        selectedCount={selectedColExamIds.length}
        moveTargets={moveTargets}
        moveTargetColId={moveTargetColId}
        onMoveTargetColIdChange={setMoveTargetColId}
        isPending={moveExamsMutation.isPending}
        onConfirm={handleConfirmMoveExams}
      />
    </div>
  )
}
