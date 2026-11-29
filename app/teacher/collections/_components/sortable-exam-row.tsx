"use client"

import Link from "next/link"
import {
  IconDots,
  IconEye,
  IconFolder,
  IconGripVertical,
  IconPencil,
  IconTrash,
} from "@tabler/icons-react"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { SkillBadges } from "@/components/shared/skill-badges"
import { ExamStatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { CollectionDetailExam, SkillType } from "@/lib/api/types"

export interface SortableExamRowProps {
  exam: CollectionDetailExam
  selected: boolean
  onToggleSelect: (examId: string) => void
  onEditPosition: (exam: CollectionDetailExam) => void
  onMove: (exam: CollectionDetailExam) => void
  onRemove: (exam: CollectionDetailExam) => void
}

export function SortableExamRow({
  exam,
  selected,
  onToggleSelect,
  onEditPosition,
  onMove,
  onRemove,
}: SortableExamRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: exam._id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  const skills = Array.from(
    new Set(exam.sections.map((s) => s.skill))
  ) as SkillType[]
  const partNum = exam.curriculum?.part

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between gap-3 p-3.5 hover:bg-muted/20 transition-colors bg-card"
    >
      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        <Checkbox
          checked={selected}
          onCheckedChange={() => onToggleSelect(exam._id)}
          aria-label={`Chọn ${exam.title}`}
        />
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing p-1 text-muted-foreground hover:text-foreground rounded"
          title="Kéo để đổi thứ tự"
        >
          <IconGripVertical className="size-4" />
        </button>

        <div className="flex flex-col gap-1 flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge
              variant={exam.kind === "practice" ? "categoryPurple" : "categoryGray"}
              className="text-[10px] font-medium"
            >
              {exam.kind === "practice" ? "Luyện tập" : "Đề thi"}
            </Badge>
            <SkillBadges skills={skills} />
            {partNum !== undefined && (
              <Badge variant="categoryGray" className="font-sans text-[11px] font-medium tabular-nums">
                {skills.includes("reading") ? `Passage ${partNum}` : `Part ${partNum}`}
              </Badge>
            )}
            <ExamStatusBadge status={exam.status} />
            <span className="font-sans text-xs tabular-nums text-muted-foreground">
              {exam.durationMinutes}p
            </span>
          </div>
          <Link
            href={
              exam.status === "draft"
                ? `/teacher/exams/${exam._id}/edit`
                : `/teacher/exams/${exam._id}`
            }
            className="font-medium text-foreground text-sm truncate hover:text-primary hover:underline"
          >
            {exam.title}
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Thao tác"
              className="size-8 text-muted-foreground hover:text-foreground"
            >
              <IconDots className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`/teacher/exams/${exam._id}`}>
                <IconEye className="mr-2 size-4" />
                Xem chi tiết đề
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`/teacher/exams/${exam._id}/edit`}>
                <IconPencil className="mr-2 size-4" />
                Soạn đề
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onEditPosition(exam)}>
              <IconPencil className="mr-2 size-4" />
              Đổi vị trí (Đề số / Phần / Thứ tự)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onMove(exam)}>
              <IconFolder className="mr-2 size-4" />
              Chuyển sang bộ đề / quyển con khác
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onRemove(exam)}
              className="text-destructive focus:text-destructive"
            >
              <IconTrash className="mr-2 size-4" />
              Gỡ khỏi bộ đề
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
