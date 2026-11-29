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
import { TableCell, TableRow } from "@/components/ui/table"
import { useCloseExamMutation, useReopenExamMutation } from "@/hooks/use-exams"
import { formatApiError } from "@/lib/api/error-messages"
import type { ExamListItem } from "@/lib/api/types"
import { formatDateShort } from "@/lib/format"
import { cn } from "@/lib/utils"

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
      toast.error(formatApiError(err, "Không thể đóng đề."))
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
      toast.error(formatApiError(err, "Không thể mở lại đề."))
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
        className="w-9 px-2 text-center sm:w-10 sm:px-3"
        onClick={(e) => e.stopPropagation()}
      >
        <Checkbox
          checked={isSelected}
          onCheckedChange={onToggleSelect}
          aria-label={`Chọn đề thi ${exam.title}`}
        />
      </TableCell>
      <TableCell className="min-w-0 whitespace-normal font-medium text-foreground">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link
            href={`/teacher/exams/${exam.id}`}
            onClick={(e) => e.stopPropagation()}
            className="line-clamp-2 hover:text-primary hover:underline sm:line-clamp-none"
          >
            {exam.title}
          </Link>
          {exam.kind === "practice" && (
            <Badge variant="categoryPurple" className="text-[10px] font-medium">
              Luyện tập
            </Badge>
          )}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground sm:hidden">
          <ExamStatusBadge status={exam.status} />
          <span className="tabular-nums">{exam.durationMinutes} phút</span>
          <SkillBadges skills={exam.skills} />
        </div>
      </TableCell>
      <TableCell className="hidden md:table-cell">
        <SkillBadges skills={exam.skills} />
      </TableCell>
      <TableCell className="hidden font-sans text-xs text-muted-foreground tabular-nums lg:table-cell">
        {exam.durationMinutes} phút
      </TableCell>
      <TableCell className="hidden sm:table-cell">
        <ExamStatusBadge status={exam.status} />
      </TableCell>
      <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
        <AttemptsCell
          attemptsCount={exam.attemptsCount ?? 0}
          activeAttemptsCount={exam.activeAttemptsCount ?? 0}
        />
      </TableCell>
      <TableCell className="hidden font-sans text-xs text-muted-foreground tabular-nums xl:table-cell">
        {formatDateShort(exam.createdAt)}
      </TableCell>
      <TableCell className="px-2 text-right sm:px-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-end gap-1">
          {exam.status === "draft" ? (
            <Button
              size="sm"
              variant="outline"
              className="h-7 border-primary/25 bg-primary-soft/60 px-2.5 text-xs font-medium text-primary hover:bg-primary-soft hover:text-primary"
              asChild
            >
              <Link href={`/teacher/exams/${exam.id}/edit`}>
                <IconPencil size={13} className="mr-1" aria-hidden />
                Sửa đề
              </Link>
            </Button>
          ) : exam.status === "published" && exam.kind !== "practice" ? (
            <Button
              size="sm"
              variant="outline"
              className="h-7 border-primary/25 bg-primary-soft/60 px-2.5 text-xs font-medium text-primary hover:bg-primary-soft hover:text-primary"
              onClick={onAssign}
            >
              <IconChecklist size={13} className="mr-1" aria-hidden />
              Giao lớp
            </Button>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              asChild
            >
              <Link href={`/teacher/exams/${exam.id}/edit`}>
                Sửa đề
              </Link>
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" disabled={actionBusy} aria-label="Thao tác">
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
                      <Link href="/teacher/materials/exams?tab=collections">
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
                  {exam.kind !== "practice" && (
                    <DropdownMenuItem asChild>
                      <Link href={`/teacher/exams/${exam.id}/edit`}>
                        <IconPencil size={15} /> Sửa đề
                      </Link>
                    </DropdownMenuItem>
                  )}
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
                      <Link href="/teacher/materials/exams?tab=collections">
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
                      <Link href="/teacher/materials/exams?tab=collections">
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
