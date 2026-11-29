"use client"

import * as React from "react"
import { IconBook } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { PracticeExamRow } from "./practice-table-row"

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
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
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
              <TableHead className="w-[100px] text-center text-xs font-semibold">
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
                            variant="categoryGray"
                            className="font-sans text-[10px] font-medium tabular-nums"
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
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs tabular-nums text-muted-foreground">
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
    </div>
  )
}
