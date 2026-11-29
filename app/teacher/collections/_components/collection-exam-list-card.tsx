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
import { Badge } from "@/components/ui/badge"
import type { CollectionDetailExam } from "@/lib/api/types"
import type { CollectionExamGroup } from "../collection-helpers"
import { SortableExamRow } from "./sortable-exam-row"

export interface CollectionExamListCardProps {
  group: CollectionExamGroup
  selectedColExamIds: string[]
  onToggleExamSelect: (examId: string) => void
  onEditExamPosition: (exam: CollectionDetailExam) => void
  onOpenMoveDialog: (examIds: string[]) => void
  onRemoveExam: (exam: CollectionDetailExam) => void
  onDragEnd: (event: DragEndEvent, testNumber: number) => void
}

export function CollectionExamListCard({
  group,
  selectedColExamIds,
  onToggleExamSelect,
  onEditExamPosition,
  onOpenMoveDialog,
  onRemoveExam,
  onDragEnd,
}: CollectionExamListCardProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-xs font-semibold text-foreground">
        <span className="inline-block size-2 rounded-xs bg-primary" aria-hidden />
        <span>Đề số {group.testNumber}</span>
        <Badge
          variant="categoryGray"
          className="py-0 font-sans text-[10px] font-medium tabular-nums"
        >
          {group.items.length} bài
        </Badge>
      </div>
      <div className="divide-y divide-border/60">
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
      </div>
    </div>
  )
}
