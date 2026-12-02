"use client"

import * as React from "react"
import { IconMenu2, IconPlus } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { AddExamsDialog } from "@/app/teacher/collections/_components/add-exams-dialog"
import { CollectionDetailPanel } from "@/app/teacher/collections/_components/collection-detail-panel"
import {
  DeleteCollectionAlertDialog,
  EditExamPositionDialog,
  MoveExamsDialog,
  RemoveExamAlertDialog,
} from "@/app/teacher/collections/_components/collection-exam-dialogs"
import { CollectionFormDialog } from "@/app/teacher/collections/_components/collection-form-dialog"
import { CollectionTreePanel } from "@/app/teacher/collections/_components/collection-tree-panel"
import { useCollectionsActions } from "./use-collections-actions"

export interface CollectionsPanelProps {
  createRootTrigger?: number
}

export function CollectionsPanel({ createRootTrigger = 0 }: CollectionsPanelProps) {
  const s = useCollectionsActions()
  const openCreateRef = React.useRef(s.handleOpenCreate)
  React.useEffect(() => {
    openCreateRef.current = s.handleOpenCreate
  })

  const prevTriggerRef = React.useRef(createRootTrigger)
  React.useEffect(() => {
    if (createRootTrigger > prevTriggerRef.current) {
      prevTriggerRef.current = createRootTrigger
      openCreateRef.current()
    }
  }, [createRootTrigger])

  const treePanelProps = {
    filteredTree: s.filteredTree,
    activeColId: s.activeColId,
    treeSearch: s.treeSearch,
    onTreeSearchChange: s.setTreeSearch,
    loadingTree: s.treeQuery.isLoading,
    isTreeError: s.treeQuery.isError,
    treeError: s.treeQuery.error,
    onRetryTree: () => {
      void s.treeQuery.refetch()
    },
    onSelectCollection: s.handleSelectCollection,
    onOpenCreate: s.handleOpenCreate,
    onOpenEdit: s.handleOpenEdit,
    onRequestDelete: s.setDeletingCol,
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 md:hidden">
        <Sheet open={s.mobileSheetOpen} onOpenChange={s.setMobileSheetOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm">
              <IconMenu2 data-icon="inline-start" aria-hidden />
              Danh mục bộ đề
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

        <Button
          type="button"
          size="sm"
          className="text-xs font-semibold"
          onClick={() => s.handleOpenCreate()}
        >
          <IconPlus data-icon="inline-start" aria-hidden />
          <span>Tạo bộ đề gốc</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-12">
        <aside className="sticky top-20 hidden h-[calc(100vh-210px)] border-r border-border pr-4 md:col-span-4 md:block lg:col-span-3">
          <CollectionTreePanel {...treePanelProps} />
        </aside>

        <div className="col-span-1 flex flex-col gap-5 md:col-span-8 lg:col-span-9">
          <CollectionDetailPanel
            activeCol={s.activeCol}
            activeRootNode={s.activeRootNode}
            hasChildren={s.hasChildren}
            exams={s.exams}
            groupedExams={s.groupedExams}
            loadingDetail={s.detailQuery.isLoading}
            isDetailError={s.detailQuery.isError}
            detailError={s.detailQuery.error}
            onRetryDetail={() => {
              void s.detailQuery.refetch()
            }}
            selectedColExamIds={s.selectedColExamIds}
            onToggleExamSelect={(examId) =>
              s.setSelectedColExamIds((prev) =>
                prev.includes(examId)
                  ? prev.filter((id) => id !== examId)
                  : [...prev, examId]
              )
            }
            onClearSelection={() => s.setSelectedColExamIds([])}
            moveTargetsCount={s.moveTargets.length}
            onSelectCollection={s.handleSelectCollection}
            onOpenCreate={s.handleOpenCreate}
            onOpenEdit={s.handleOpenEdit}
            onOpenAddExams={() => s.setAddDialogOpen(true)}
            onOpenMoveDialog={s.openMoveDialog}
            onEditExamPosition={(ex) => {
              s.setEditingExam(ex)
              s.setEditTestNumber(String(ex.curriculum?.testNumber ?? 1))
              s.setEditPart(String(ex.curriculum?.part ?? 1))
              s.setEditOrderIndex(String(ex.curriculum?.orderIndex ?? 0))
            }}
            onRemoveExam={s.setRemovingExam}
            onDragEnd={s.handleDragEnd}
          />
        </div>
      </div>

      <CollectionFormDialog
        open={s.colDialogOpen}
        onOpenChange={s.setColDialogOpen}
        editingNode={s.editingNode}
        tree={s.tree}
        name={s.formColName}
        onNameChange={s.setFormColName}
        parentId={s.formColParentId}
        onParentIdChange={s.setFormColParentId}
        description={s.formColDesc}
        onDescriptionChange={s.setFormColDesc}
        isPremium={s.formColIsPremium}
        onIsPremiumChange={s.setFormColIsPremium}
        skills={s.formColSkills}
        onSkillsChange={s.setFormColSkills}
        isPending={s.createMutation.isPending || s.updateMutation.isPending}
        onSubmit={s.handleSaveCollection}
      />

      <AddExamsDialog
        open={s.addDialogOpen}
        onOpenChange={s.setAddDialogOpen}
        activeCollectionName={s.activeCol?.name}
        existingExams={s.exams}
        isPending={s.addExamsMutation.isPending}
        onSubmit={s.handleAddExams}
      />

      <EditExamPositionDialog
        editingExam={s.editingExam}
        onClose={() => s.setEditingExam(null)}
        testNumber={s.editTestNumber}
        onTestNumberChange={s.setEditTestNumber}
        part={s.editPart}
        onPartChange={s.setEditPart}
        orderIndex={s.editOrderIndex}
        onOrderIndexChange={s.setEditOrderIndex}
        isPending={s.updateExamMutation.isPending}
        onSubmit={s.handleSaveExamPosition}
      />

      <RemoveExamAlertDialog
        removingExam={s.removingExam}
        onClose={() => s.setRemovingExam(null)}
        isPending={s.removeExamMutation.isPending}
        onConfirm={s.handleRemoveExam}
      />

      <DeleteCollectionAlertDialog
        deletingCol={s.deletingCol}
        onClose={() => s.setDeletingCol(null)}
        isPending={s.deleteMutation.isPending}
        onConfirm={s.handleDeleteCollection}
      />

      <MoveExamsDialog
        open={s.moveDialogOpen}
        onOpenChange={s.setMoveDialogOpen}
        activeCollectionName={s.activeCol?.name}
        selectedCount={s.selectedColExamIds.length}
        moveTargets={s.moveTargets}
        moveTargetColId={s.moveTargetColId}
        onMoveTargetColIdChange={s.setMoveTargetColId}
        isPending={s.moveExamsMutation.isPending}
        onConfirm={s.handleConfirmMoveExams}
      />
    </div>
  )
}
