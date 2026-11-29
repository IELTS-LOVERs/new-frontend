"use client"

import Link from "next/link"
import {
  IconAdjustmentsHorizontal,
  IconCircleCheck,
  IconCopy,
  IconDots,
  IconLock,
  IconPencil,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react"
import { AttemptsCell } from "@/components/shared/attempts-cell"
import { SkillBadges } from "@/components/shared/skill-badges"
import { ExamStatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { TableCell, TableRow } from "@/components/ui/table"
import type { ExamListItem } from "@/lib/api/types"
import { formatDateShort } from "@/lib/format"

export interface PracticeExamRowProps {
  item: ExamListItem
  isAdmin: boolean
  onClone: (item: ExamListItem) => void
  onEditCurriculum: (item: ExamListItem) => void
  onPublish: (item: ExamListItem) => void
  onRequestClose: (item: ExamListItem) => void
  onReopen: (item: ExamListItem) => void
  onRequestDelete: (item: ExamListItem) => void
}

export function PracticeExamRow({
  item,
  isAdmin,
  onClone,
  onEditCurriculum,
  onPublish,
  onRequestClose,
  onReopen,
  onRequestDelete,
}: PracticeExamRowProps) {
  return (
    <TableRow className="border-border/50 text-xs">
      <TableCell className="py-3">
        <Link
          href={
            item.status === "draft"
              ? `/teacher/exams/${item.id}/edit`
              : `/teacher/exams/${item.id}`
          }
          className="block max-w-[300px] truncate font-semibold text-foreground transition-colors hover:text-primary"
        >
          {item.title}
        </Link>
      </TableCell>

      <TableCell className="py-3 text-muted-foreground">
        {item.curriculum?.collectionName ? (
          <div className="flex flex-col gap-0.5">
            <Link
              href="/teacher/materials/exams?tab=collections"
              className="font-medium text-foreground hover:text-primary hover:underline"
            >
              {item.curriculum.collectionName}
            </Link>
            <div className="text-[11px] text-muted-foreground">
              {item.curriculum.testNumber
                ? `Test ${item.curriculum.testNumber}`
                : ""}
              {item.curriculum.part ? ` • Part ${item.curriculum.part}` : ""}
            </div>
          </div>
        ) : (
          <span>—</span>
        )}
      </TableCell>

      <TableCell className="py-3">
        <SkillBadges skills={item.skills} emptyLabel="Chưa có phần thi" />
      </TableCell>

      <TableCell className="py-3 text-center font-sans tabular-nums text-muted-foreground">
        {item.durationMinutes}p
      </TableCell>

      <TableCell className="py-3 font-sans tabular-nums text-muted-foreground">
        {formatDateShort(item.createdAt)}
      </TableCell>

      <TableCell className="py-3">
        <ExamStatusBadge status={item.status} />
      </TableCell>

      <TableCell className="py-3 text-muted-foreground">
        <AttemptsCell
          attemptsCount={item.attemptsCount ?? 0}
          activeAttemptsCount={item.activeAttemptsCount ?? 0}
        />
      </TableCell>

      <TableCell className="py-3">
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <Link href={`/teacher/exams/${item.id}/edit`}>
              {item.status === "draft" ? "Soạn tiếp" : "Sửa"}
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="size-7">
                <IconDots size={16} />
                <span className="sr-only">Mở menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="text-xs">
              <DropdownMenuItem asChild>
                <Link
                  href={
                    item.status === "draft"
                      ? `/teacher/exams/${item.id}/edit`
                      : `/teacher/exams/${item.id}`
                  }
                  className="gap-2"
                >
                  <IconPencil size={14} />
                  <span>
                    {item.status === "draft" ? "Sửa / Soạn tiếp" : "Xem chi tiết"}
                  </span>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => onClone(item)} className="gap-2">
                <IconCopy size={14} />
                <span>Nhân bản bài này</span>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => onEditCurriculum(item)}
                className="gap-2"
              >
                <IconAdjustmentsHorizontal size={14} />
                <span>Xếp vị trí Bộ đề (Metadata)</span>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {item.status === "draft" && (
                <DropdownMenuItem
                  onClick={() => onPublish(item)}
                  className="gap-2 text-primary"
                >
                  <IconCircleCheck size={14} />
                  <span>Xuất bản ngay</span>
                </DropdownMenuItem>
              )}

              {item.status === "published" && (
                <DropdownMenuItem
                  onClick={() => onRequestClose(item)}
                  className="gap-2 text-destructive"
                >
                  <IconLock size={14} />
                  <span>Đóng bài luyện tập</span>
                </DropdownMenuItem>
              )}

              {item.status === "closed" && (
                <DropdownMenuItem
                  onClick={() => onReopen(item)}
                  className="gap-2 text-primary"
                >
                  <IconRefresh size={14} />
                  <span>Mở lại</span>
                </DropdownMenuItem>
              )}

              {(item.status !== "published" || isAdmin) && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onRequestDelete(item)}
                    className="gap-2 text-destructive"
                  >
                    <IconTrash size={14} />
                    <span>Xóa vĩnh viễn</span>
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
