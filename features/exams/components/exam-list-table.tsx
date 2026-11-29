"use client"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { PaginatedMeta } from "@/lib/api/assignments"
import type { ExamListItem } from "@/lib/api/types"
import { ExamListRow } from "./exam-list-row"

export interface ExamListTableProps {
  items: ExamListItem[]
  meta: PaginatedMeta | undefined
  page: number
  totalPages: number
  selectedIds: ReadonlySet<string>
  allSelected: boolean
  someSelected: boolean
  isAdmin: boolean
  onToggleAll: () => void
  onToggleOne: (id: string) => void
  onAssign: (id: string) => void
  onDelete: (exam: ExamListItem) => void
  onClone: (id: string) => void
  onPageChange: (nextPage: number) => void
}

export function ExamListTable({
  items,
  meta,
  page,
  totalPages,
  selectedIds,
  allSelected,
  someSelected,
  isAdmin,
  onToggleAll,
  onToggleOne,
  onAssign,
  onDelete,
  onClone,
  onPageChange,
}: ExamListTableProps) {
  return (
    <>
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-9 px-2 text-center sm:w-10 sm:px-3">
                <Checkbox
                  checked={
                    allSelected
                      ? true
                      : someSelected
                        ? "indeterminate"
                        : false
                  }
                  onCheckedChange={onToggleAll}
                  aria-label="Chọn tất cả đề thi trên trang"
                />
              </TableHead>
              <TableHead>Tên đề thi</TableHead>
              <TableHead className="hidden md:table-cell">Kỹ năng</TableHead>
              <TableHead className="hidden lg:table-cell">Thời lượng</TableHead>
              <TableHead className="hidden sm:table-cell">Trạng thái</TableHead>
              <TableHead className="hidden lg:table-cell">Lượt làm</TableHead>
              <TableHead className="hidden xl:table-cell">Ngày tạo</TableHead>
              <TableHead className="px-2 text-right sm:px-3">Hành động</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((ex) => (
              <ExamListRow
                key={ex.id}
                exam={ex}
                isSelected={selectedIds.has(ex.id)}
                isAdmin={isAdmin}
                onToggleSelect={() => onToggleOne(ex.id)}
                onAssign={() => onAssign(ex.id)}
                onDelete={() => onDelete(ex)}
                onClone={() => onClone(ex.id)}
              />
            ))}
          </TableBody>
        </Table>
      </div>

      {meta && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs tabular-nums text-muted-foreground">
            Trang {meta.page}/{totalPages} · {meta.total} đề thi
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Trang trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Trang sau
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
