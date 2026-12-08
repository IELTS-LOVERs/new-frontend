"use client"

import type { DragEndEvent } from "@dnd-kit/core"
import { toast } from "sonner"
import { computeReorder } from "@/features/collections/lib/compute-reorder"
import { useCurriculumReorderMutation } from "./use-curriculum-reorder"
import {
  IconBook,
  IconFolder,
  IconPencil,
  IconPlus,
  IconRefresh,
} from "@tabler/icons-react"
import { EmptyState } from "@/components/shared/empty-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  CollectionDetailExam,
  CollectionDetailResponse,
  CollectionTreeNode,
  SkillType,
} from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { SKILL_LABEL } from "@/lib/format"
import type { CollectionExamGroup } from "../collection-helpers"
import { CollectionChildrenGrid } from "./collection-children-grid"
import { CollectionExamListCard } from "./collection-exam-list-card"

export interface CollectionDetailPanelProps {
  activeCol: CollectionDetailResponse["collection"] | undefined
  activeRootNode: CollectionTreeNode | undefined
  hasChildren: boolean
  exams: CollectionDetailExam[]
  groupedExams: CollectionExamGroup[]
  loadingDetail: boolean
  isDetailError: boolean
  detailError: unknown
  onRetryDetail: () => void
  selectedColExamIds: string[]
  onToggleExamSelect: (examId: string) => void
  onClearSelection: () => void
  moveTargetsCount: number
  onSelectCollection: (id: string) => void
  onOpenCreate: (defaultParentId?: string) => void
  onOpenEdit: (
    id: string,
    name: string,
    parentId?: string | null,
    description?: string,
    isPremium?: boolean,
    skills?: SkillType[]
  ) => void
  onOpenAddExams: () => void
  onOpenMoveDialog: (examIds: string[]) => void
  onEditExamPosition: (exam: CollectionDetailExam) => void
  onRemoveExam: (exam: CollectionDetailExam) => void
  onDragEnd?: (event: DragEndEvent, testNumber: number) => void
}

export function CollectionDetailPanel({
  activeCol,
  activeRootNode,
  hasChildren,
  exams,
  groupedExams,
  loadingDetail,
  isDetailError,
  detailError,
  onRetryDetail,
  selectedColExamIds,
  onToggleExamSelect,
  onClearSelection,
  moveTargetsCount,
  onSelectCollection,
  onOpenCreate,
  onOpenEdit,
  onOpenAddExams,
  onOpenMoveDialog,
  onEditExamPosition,
  onRemoveExam,
  onDragEnd,
}: CollectionDetailPanelProps) {
  const curriculumReorderMutation = useCurriculumReorderMutation()

  const handleExamDragEnd = async (event: DragEndEvent, testNumber: number) => {
    if (onDragEnd) {
      onDragEnd(event, testNumber)
      return
    }
    const { active, over } = event
    if (!over || active.id === over.id || !activeCol) return
    const reordered = computeReorder(exams, String(active.id), String(over.id), testNumber)
    if (reordered.length === 0) return
    try {
      await curriculumReorderMutation.mutateAsync(
        reordered.map((item) => ({
          examId: item.examId,
          orderIndex: item.orderIndex,
          collectionName: activeCol.name,
        }))
      )
      toast.success("Đã lưu thứ tự đề thi")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể cập nhật thứ tự đề thi"))
    }
  }

  if (loadingDetail) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (isDetailError) {
    return (
      <Card padding="default" className="items-center gap-3 text-center">
        <p className="text-sm font-semibold text-foreground">
          Không tải được chi tiết bộ đề
        </p>
        <p className="text-xs text-muted-foreground">
          {formatApiError(
            detailError,
            "Đã xảy ra lỗi khi kết nối máy chủ. Vui lòng thử lại."
          )}
        </p>
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={onRetryDetail}
          >
            <IconRefresh className="size-3.5" />
            Thử lại
          </Button>
        </div>
      </Card>
    )
  }

  if (!activeCol) {
    return (
      <EmptyState
        icon={IconFolder}
        title="Chưa chọn bộ đề nào"
        description="Chọn một bộ đề từ cây bên trái hoặc bấm tạo mới."
        action={
          <Button onClick={() => onOpenCreate()} className="gap-2">
            <IconPlus className="size-4" />
            Tạo bộ đề gốc mới
          </Button>
        }
      />
    )
  }

  return (
    <>
      <div className="border-b border-border pb-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {activeCol.parentId ? "Bộ đề con" : "Bộ đề gốc"}
              </span>
              {activeCol.skills && activeCol.skills.length > 0 && (
                <Badge variant="neutral" className="px-1.5 py-0 text-[10px] font-semibold">
                  {activeCol.skills.map((sk) => SKILL_LABEL[sk]).join(" · ")}
                </Badge>
              )}
              {ENABLE_PREMIUM_TIERS && activeCol.isPremium && (
                <Badge
                  variant="categoryBlue"
                  className="px-1.5 py-0 text-[10px] font-semibold"
                >
                  Nâng cao
                </Badge>
              )}
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {activeCol.name}
            </h2>
            {activeCol.description && (
              <p className="text-xs text-muted-foreground">
                {activeCol.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!hasChildren && (
              <Button onClick={onOpenAddExams} className="h-8 gap-1.5 text-xs">
                <IconPlus className="size-4" />
                Thêm đề vào bộ
              </Button>
            )}
            {!activeCol.parentId && (
              <Button
                variant={hasChildren || exams.length > 0 ? "default" : "outline"}
                onClick={() => onOpenCreate(activeCol._id)}
                className="h-8 gap-1.5 text-xs"
              >
                <IconPlus className="size-4" />
                Thêm bộ đề con
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              aria-label="Chỉnh sửa bộ đề"
              className="size-8"
              onClick={() =>
                  onOpenEdit(
                  activeCol._id,
                  activeCol.name,
                  activeCol.parentId,
                  activeCol.description,
                  activeCol.isPremium,
                  activeCol.skills
                )
              }
            >
              <IconPencil className="size-3.5" aria-hidden />
            </Button>
          </div>
        </div>
      </div>

      {hasChildren ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              Các bộ đề con ({activeRootNode?.children.length})
            </h3>
          </div>

          <CollectionChildrenGrid
            childrenNodes={activeRootNode?.children ?? []}
            onSelectCollection={onSelectCollection}
          />

          {exams.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 p-3.5 text-xs text-foreground">
              <span>
                <strong>Lưu ý:</strong> Bộ đề gốc này hiện còn{" "}
                <strong>{exams.length} bài thi trực tiếp</strong> chưa được xếp
                vào các quyển con. Tick chọn các bài thi bên dưới hoặc bấm
                chuyển nhanh vào quyển con.
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 bg-background text-xs"
                onClick={() => onOpenMoveDialog(exams.map((ex) => ex._id))}
              >
                Chuyển tất cả vào bộ con...
              </Button>
            </div>
          )}
        </div>
      ) : null}

      {(!hasChildren || exams.length > 0) && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-foreground">
              Cơ cấu bài thi ({exams.length} bài)
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              {selectedColExamIds.length > 0 ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    className="h-7 gap-1.5 text-xs"
                    disabled={moveTargetsCount === 0}
                    onClick={() => onOpenMoveDialog(selectedColExamIds)}
                  >
                    <IconFolder className="size-3.5" />
                    Chuyển {selectedColExamIds.length} đề sang bộ khác...
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs"
                    onClick={onClearSelection}
                  >
                    Bỏ chọn
                  </Button>
                </>
              ) : (
                !activeCol.parentId &&
                exams.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 gap-1 text-xs"
                    onClick={() => onOpenCreate(activeCol._id)}
                  >
                    <IconPlus className="size-3.5" />
                    Chia nhóm con cho bộ này
                  </Button>
                )
              )}
              <span className="text-[11px] text-muted-foreground">
                Kéo thả biểu tượng ⠿ để đổi vị trí
              </span>
            </div>
          </div>

          {groupedExams.length === 0 ? (
            <EmptyState
              icon={IconBook}
              title="Chưa có đề thi nào trong bộ đề này"
              description="Nhấn 'Thêm đề vào bộ' để đưa bài thi vào quyển này."
              action={
                <Button onClick={onOpenAddExams} className="h-8 gap-1.5 text-xs">
                  <IconPlus className="size-4" />
                  Thêm đề vào bộ
                </Button>
              }
            />
          ) : (
            groupedExams.map((group) => (
              <CollectionExamListCard
                key={group.testNumber}
                group={group}
                selectedColExamIds={selectedColExamIds}
                onToggleExamSelect={onToggleExamSelect}
                onEditExamPosition={onEditExamPosition}
                onOpenMoveDialog={onOpenMoveDialog}
                onRemoveExam={onRemoveExam}
                onDragEnd={handleExamDragEnd}
              />
            ))
          )}
        </div>
      )}
    </>
  )
}
