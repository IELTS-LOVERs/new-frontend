"use client"

import Link from "next/link"
import {
  IconChartBar,
  IconChecklist,
  IconCopy,
  IconDots,
  IconEye,
  IconFolders,
  IconLock,
  IconPencil,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { AttemptsCell } from "@/components/shared/attempts-cell"
import { EditExamButton } from "@/components/shared/edit-exam-button"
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
import { TableCell, TableRow } from "@/components/ui/table"
import { useCloseExamMutation, useReopenExamMutation } from "@/hooks/use-exams"
import { ApiError } from "@/lib/api/client"
import type { ExamListItem, SkillType } from "@/lib/api/types"
import { SKILL_LABEL, formatDateShort } from "@/lib/format"
import { cn } from "@/lib/utils"

function SkillsCell({ skills }: { skills?: SkillType[] }) {
  if (!skills || skills.length === 0) {
    return <span className="text-xs text-muted-foreground">—</span>
  }
  return (
    <div className="flex flex-wrap gap-1">
      {skills.map((s) => (
        <span
          key={s}
          className="inline-flex items-center rounded-md border border-border bg-muted/40 px-1.5 py-0 text-[10px] font-normal text-muted-foreground"
        >
          {SKILL_LABEL[s]}
        </span>
      ))}
    </div>
  )
}

export interface ExamListRowProps {
  exam: ExamListItem
  isSelected: boolean
  isAdmin: boolean
  onToggleSelect: () => void
  onAssign: () => void
  onDelete: () => void
  onClone: () => void
}

export function ExamListRow({
  exam,
  isSelected,
  isAdmin,
  onToggleSelect,
  onAssign,
  onDelete,
  onClone,
}: ExamListRowProps) {
  const closeMutation = useCloseExamMutation(exam.id)
  const reopenMutation = useReopenExamMutation(exam.id)

  const handleClose = async () => {
    try {
      await closeMutation.mutateAsync()
      toast.success("Đã đóng đề thi")
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Không thể đóng đề.")
    }
  }

  const handleReopen = async () => {
    try {
      const result = await reopenMutation.mutateAsync()
      toast.success("Đã mở lại đề thi")
      if (result.clearedCloseAt) {
        toast.info("Thời gian đóng đã qua nên đã được xoá. Đề hiện đang mở.")
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Không thể mở lại đề."
      )
    }
  }

  const actionBusy = closeMutation.isPending || reopenMutation.isPending

  return (
    <TableRow
      className={cn(
        "cursor-pointer transition-colors",
        isSelected && "bg-primary/5 hover:bg-primary/10"
      )}
      onClick={onToggleSelect}
    >
      <TableCell
        className="w-10 px-3 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <Checkbox
          checked={isSelected}
          onCheckedChange={onToggleSelect}
          aria-label={`Chọn đề thi ${exam.title}`}
        />
      </TableCell>
      <TableCell className="font-medium text-foreground">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/teacher/exams/${exam.id}`}
            onClick={(e) => e.stopPropagation()}
            className="hover:text-primary hover:underline"
          >
            {exam.title}
          </Link>
          {exam.kind === "practice" && (
            <Badge variant="secondary" className="text-[10px] font-medium">
              Luyện tập
            </Badge>
          )}
        </div>
      </TableCell>
      <TableCell>
        <SkillsCell skills={exam.skills} />
      </TableCell>
      <TableCell className="font-mono text-xs text-muted-foreground">
        {exam.durationMinutes} phút
      </TableCell>
      <TableCell>
        <ExamStatusBadge status={exam.status} />
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">
        <AttemptsCell
          attemptsCount={exam.attemptsCount ?? 0}
          activeAttemptsCount={exam.activeAttemptsCount ?? 0}
        />
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">
        {formatDateShort(exam.createdAt)}
      </TableCell>
      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-end gap-2">
          {exam.status === "draft" && (
            <Button size="sm" className="h-8 text-xs font-semibold" asChild>
              <Link href={`/teacher/exams/${exam.id}/edit`}>
                <IconPencil size={13} className="mr-1" />
                Tiếp tục soạn
              </Link>
            </Button>
          )}
          {(exam.status === "published" || exam.status === "closed") && (
            <EditExamButton
              examId={exam.id}
              status={exam.status}
              variant={exam.status === "closed" ? "default" : "outline"}
              size="sm"
              className="h-8 text-xs font-semibold"
            />
          )}
          {exam.status === "published" && exam.kind !== "practice" && (
            <Button
              size="sm"
              className="h-8 text-xs font-semibold"
              onClick={onAssign}
            >
              <IconChecklist size={13} className="mr-1" />
              Giao bài
            </Button>
          )}
          {exam.status === "closed" && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs font-semibold"
              asChild
            >
              <Link href={`/teacher/exams/${exam.id}?tab=analytics`}>
                <IconChartBar size={13} className="mr-1" />
                Thống kê
              </Link>
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" disabled={actionBusy}>
                <IconDots size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {exam.status === "draft" && (
                <>
                  <DropdownMenuItem asChild>
                    <Link href={`/teacher/exams/${exam.id}/preview`}>
                      <IconEye size={15} /> Xem trước
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onClone}>
                    <IconCopy size={15} /> Nhân bản
                  </DropdownMenuItem>
                  {exam.kind === "practice" && (
                    <DropdownMenuItem asChild>
                      <Link href="/teacher/collections">
                        <IconFolders size={15} /> Xếp vào Bộ đề
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={onDelete}>
                    <IconTrash size={15} /> Xoá
                  </DropdownMenuItem>
                </>
              )}
              {exam.status === "published" && (
                <>
                  <DropdownMenuItem asChild>
                    <Link href={`/teacher/exams/${exam.id}`}>
                      <IconEye size={15} /> Xem chi tiết
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={`/teacher/exams/${exam.id}/preview`}>
                      <IconEye size={15} /> Xem trước
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={`/teacher/exams/${exam.id}?tab=analytics`}>
                      <IconChartBar size={15} /> Thống kê
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onClone}>
                    <IconCopy size={15} /> Nhân bản
                  </DropdownMenuItem>
                  {exam.kind === "practice" && (
                    <DropdownMenuItem asChild>
                      <Link href="/teacher/collections">
                        <IconFolders size={15} /> Xếp vào Bộ đề
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleClose}
                    disabled={closeMutation.isPending}
                  >
                    <IconLock size={15} /> Đóng đề
                  </DropdownMenuItem>
                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onClick={onDelete}>
                        <IconTrash size={15} /> Xoá
                      </DropdownMenuItem>
                    </>
                  )}
                </>
              )}
              {exam.status === "closed" && (
                <>
                  <DropdownMenuItem asChild>
                    <Link href={`/teacher/exams/${exam.id}?tab=analytics`}>
                      <IconChartBar size={15} /> Thống kê
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={`/teacher/exams/${exam.id}/preview`}>
                      <IconEye size={15} /> Xem trước
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onClone}>
                    <IconCopy size={15} /> Nhân bản
                  </DropdownMenuItem>
                  {exam.kind === "practice" && (
                    <DropdownMenuItem asChild>
                      <Link href="/teacher/collections">
                        <IconFolders size={15} /> Xếp vào Bộ đề
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleReopen}
                    disabled={reopenMutation.isPending}
                  >
                    <IconRefresh size={15} /> Mở lại
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onClick={onDelete}>
                    <IconTrash size={15} /> Xoá
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}
