"use client"

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import {
  IconBook,
  IconChevronRight,
  IconFolder,
  IconPencil,
  IconPlus,
  IconRefresh,
} from "@tabler/icons-react"
import { EmptyState } from "@/components/shared/empty-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ApiError } from "@/lib/api/client"
import type {
  CollectionDetailExam,
  CollectionDetailResponse,
  CollectionTreeNode,
} from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { CollectionExamGroup } from "../collection-helpers"
import { SortableExamRow } from "./sortable-exam-row"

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
    isPremium?: boolean
  ) => void
  onOpenAddExams: () => void
  onOpenMoveDialog: (examIds: string[]) => void
  onEditExamPosition: (exam: CollectionDetailExam) => void
  onRemoveExam: (exam: CollectionDetailExam) => void
  onDragEnd: (event: DragEndEvent, testNumber: number) => void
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
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  if (loadingDetail) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (isDetailError) {
    return (
      <Card className="p-8 border border-border/80 text-center space-y-3">
        <p className="text-sm font-semibold text-foreground">
          Không tải được chi tiết bộ đề
        </p>
        <p className="text-xs text-muted-foreground">
          {detailError instanceof ApiError
            ? detailError.message
            : "Đã xảy ra lỗi khi kết nối máy chủ. Vui lòng thử lại."}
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
      <Card className="p-5 border border-border/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {activeCol.parentId ? "Bộ đề con" : "Bộ đề gốc"}
              </span>
              {ENABLE_PREMIUM_TIERS && activeCol.isPremium && (
                <Badge
                  variant="default"
                  className="px-1.5 py-0 text-[10px] font-bold"
                >
                  PRO
                </Badge>
              )}
            </div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">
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
              <Button onClick={onOpenAddExams} className="gap-1.5 h-8 text-xs">
                <IconPlus className="size-4" />
                Thêm đề vào bộ
              </Button>
            )}
            {!activeCol.parentId && (
              <Button
                variant={hasChildren || exams.length > 0 ? "default" : "outline"}
                onClick={() => onOpenCreate(activeCol._id)}
                className="gap-1.5 h-8 text-xs"
              >
                <IconPlus className="size-4" />
                Thêm bộ đề con
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() =>
                onOpenEdit(
                  activeCol._id,
                  activeCol.name,
                  activeCol.parentId,
                  activeCol.description,
                  activeCol.isPremium
                )
              }
            >
              <IconPencil className="size-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {hasChildren ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              Các bộ đề con ({activeRootNode?.children.length})
            </h3>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeRootNode?.children.map((child) => (
              <Card
                key={child._id}
                onClick={() => onSelectCollection(child._id)}
                className="p-4 cursor-pointer hover:border-primary/50 transition-all hover:shadow-xs group flex flex-col justify-between"
              >
                <div className="space-y-1">
                  <div className="font-semibold text-sm group-hover:text-primary transition-colors flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="truncate">{child.name}</span>
                      {ENABLE_PREMIUM_TIERS && child.isPremium && (
                        <Badge
                          variant="outline"
                          className="px-1 py-0 text-[9px] font-bold"
                        >
                          PRO
                        </Badge>
                      )}
                    </span>
                    <IconChevronRight className="size-3.5 shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  {child.description && (
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {child.description}
                    </p>
                  )}
                </div>

                <div className="mt-3 pt-2.5 border-t flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {child.examCount} bài thi
                  </span>
                  <div className="flex gap-1 text-[11px]">
                    {child.readingCount > 0 && (
                      <span>{child.readingCount}R</span>
                    )}
                    {child.listeningCount > 0 && (
                      <span>{child.listeningCount}L</span>
                    )}
                    {child.writingCount > 0 && (
                      <span>{child.writingCount}W</span>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {exams.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 p-3.5 text-xs text-amber-800 dark:text-amber-300">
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
                className="h-7 text-xs bg-background"
                onClick={() => onOpenMoveDialog(exams.map((ex) => ex._id))}
              >
                Chuyển tất cả vào bộ con...
              </Button>
            </div>
          )}
        </div>
      ) : null}

      {(!hasChildren || exams.length > 0) && (
        <div className="space-y-4">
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
                    className="h-7 text-xs gap-1"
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
                <Button onClick={onOpenAddExams} className="gap-1.5 h-8 text-xs">
                  <IconPlus className="size-4" />
                  Thêm đề vào bộ
                </Button>
              }
            />
          ) : (
            groupedExams.map((group) => (
              <Card
                key={group.testNumber}
                className="overflow-hidden border border-border/80"
              >
                <CardHeader className="bg-muted/30 py-2.5 px-4 border-b flex flex-row items-center justify-between">
                  <CardTitle className="text-xs font-semibold flex items-center gap-2">
                    <span className="inline-block size-2 rounded-full bg-primary" />
                    Test {group.testNumber}
                    <Badge
                      variant="outline"
                      className="text-[10px] font-normal py-0"
                    >
                      {group.items.length} bài
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0 divide-y divide-border/60">
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={(e) => onDragEnd(e, group.testNumber)}
                  >
                    <SortableContext
                      items={group.items.map((i) => i._id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {group.items.map((exam) => (
                        <SortableExamRow
                          key={exam._id}
                          exam={exam}
                          selected={selectedColExamIds.includes(exam._id)}
                          onToggleSelect={onToggleExamSelect}
                          onEditPosition={onEditExamPosition}
                          onMove={(ex) => onOpenMoveDialog([ex._id])}
                          onRemove={onRemoveExam}
                        />
                      ))}
                    </SortableContext>
                  </DndContext>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </>
  )
}
