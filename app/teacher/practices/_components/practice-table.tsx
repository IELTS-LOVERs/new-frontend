"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconAdjustmentsHorizontal,
  IconBook,
  IconCircleCheck,
  IconCopy,
  IconDots,
  IconLock,
  IconPencil,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react"
import { AttemptsCell } from "@/components/shared/attempts-cell"
import { EditExamButton } from "@/components/shared/edit-exam-button"
import { SkillBadges } from "@/components/shared/skill-badges"
import { ExamStatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { PracticeBookSection } from "@/features/practice/lib/practice-grouping"
import type { ExamListItem } from "@/lib/api/types"
import { formatDateShort } from "@/lib/format"

interface PracticeExamRowProps {
  item: ExamListItem
  isAdmin: boolean
  onClone: (item: ExamListItem) => void
  onEditCurriculum: (item: ExamListItem) => void
  onPublish: (item: ExamListItem) => void
  onRequestClose: (item: ExamListItem) => void
  onReopen: (item: ExamListItem) => void
  onRequestDelete: (item: ExamListItem) => void
}

function PracticeExamRow({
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
          className="font-semibold text-foreground hover:text-primary transition-colors block truncate max-w-[300px]"
        >
          {item.title}
        </Link>
      </TableCell>

      <TableCell className="py-3 text-muted-foreground">
        {item.curriculum?.collectionName ? (
          <div className="flex flex-col gap-0.5">
            <Link
              href="/teacher/collections"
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

      <TableCell className="py-3 text-center font-mono">
        {item.durationMinutes}p
      </TableCell>

      <TableCell className="py-3 font-mono text-muted-foreground">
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
        <div className="flex items-center justify-end gap-2">
          {(item.status === "published" || item.status === "closed") && (
            <EditExamButton
              examId={item.id}
              status={item.status}
              size="sm"
              variant={item.status === "closed" ? "default" : "outline"}
              className="h-8 text-xs font-semibold"
            />
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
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

export interface PracticeTableProps {
  grouped: boolean
  sortedItems: ExamListItem[]
  groupedSections: Array<PracticeBookSection<ExamListItem>>
  isAdmin: boolean
  page: number
  totalPages: number
  onPageChange: (nextPage: number) => void
  onClone: (item: ExamListItem) => void
  onEditCurriculum: (item: ExamListItem) => void
  onPublish: (item: ExamListItem) => void
  onRequestClose: (item: ExamListItem) => void
  onReopen: (item: ExamListItem) => void
  onRequestDelete: (item: ExamListItem) => void
}

export function PracticeTable({
  grouped,
  sortedItems,
  groupedSections,
  isAdmin,
  page,
  totalPages,
  onPageChange,
  onClone,
  onEditCurriculum,
  onPublish,
  onRequestClose,
  onReopen,
  onRequestDelete,
}: PracticeTableProps) {
  const rowProps = {
    isAdmin,
    onClone,
    onEditCurriculum,
    onPublish,
    onRequestClose,
    onReopen,
    onRequestDelete,
  }

  return (
    <Card className="border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="border-border/60 hover:bg-transparent">
            <TableHead className="w-[300px] text-xs font-semibold">
              Tên bài luyện tập
            </TableHead>
            <TableHead className="text-xs font-semibold">
              Bộ đề & Phần thi
            </TableHead>
            <TableHead className="w-[140px] text-xs font-semibold">
              Kỹ năng
            </TableHead>
            <TableHead className="w-[100px] text-xs font-semibold text-center">
              Thời lượng
            </TableHead>
            <TableHead className="w-[110px] text-xs font-semibold">
              Ngày đăng
            </TableHead>
            <TableHead className="w-[120px] text-xs font-semibold">
              Trạng thái
            </TableHead>
            <TableHead className="w-[120px] text-xs font-semibold">
              Lượt làm
            </TableHead>
            <TableHead className="w-[170px] text-right text-xs font-semibold">
              Thao tác
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {grouped
            ? groupedSections.map((section) => (
                <React.Fragment key={section.group.key}>
                  <TableRow className="border-border/60 bg-muted/40 hover:bg-muted/40">
                    <TableCell colSpan={8} className="py-2">
                      <div className="flex items-center gap-2">
                        <IconBook size={14} className="text-primary" />
                        <span className="text-xs font-bold text-foreground">
                          {section.group.label}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[10px] font-medium"
                        >
                          {section.items.length} bài
                        </Badge>
                      </div>
                    </TableCell>
                  </TableRow>
                  {section.items.map((item) => (
                    <PracticeExamRow key={item.id} item={item} {...rowProps} />
                  ))}
                </React.Fragment>
              ))
            : sortedItems.map((item) => (
                <PracticeExamRow key={item.id} item={item} {...rowProps} />
              ))}
        </TableBody>
      </Table>

      {totalPages > 1 && (
        <div className="flex items-center justify-between p-4 border-t border-border/60 text-xs text-muted-foreground">
          <span>
            Trang {page} / {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="h-8 text-xs"
            >
              Trang trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="h-8 text-xs"
            >
              Trang sau
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}
