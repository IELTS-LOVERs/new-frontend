"use client"

import {
  IconCopy,
  IconDots,
  IconMusic,
  IconPencil,
  IconPhoto,
  IconTrash,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { richDocToPlainText } from "@/features/rich-text/plain-text"
import type { PaginatedMeta } from "@/lib/api/assignments"
import type { BankQuestionGroup } from "@/lib/api/types"
import { QUESTION_GROUP_TYPE_LABEL, SKILL_LABEL, formatRelative } from "@/lib/format"

export interface QuestionBankTableProps {
  groups: BankQuestionGroup[]
  meta: PaginatedMeta | undefined
  page: number
  totalPages: number
  isDuplicatePending: boolean
  isDeletePending: boolean
  onOpenGroup: (id: string) => void
  onDuplicate: (group: BankQuestionGroup) => void
  onRequestDelete: (group: BankQuestionGroup) => void
  onPageChange: (nextPage: number) => void
}

export function QuestionBankTable({
  groups,
  meta,
  page,
  totalPages,
  isDuplicatePending,
  isDeletePending,
  onOpenGroup,
  onDuplicate,
  onRequestDelete,
  onPageChange,
}: QuestionBankTableProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="sm:min-w-72">Nhóm câu hỏi</TableHead>
              <TableHead className="hidden sm:table-cell">Kỹ năng</TableHead>
              <TableHead className="hidden md:table-cell">Phần thi</TableHead>
              <TableHead className="hidden md:table-cell">Dạng</TableHead>
              <TableHead className="hidden text-center lg:table-cell">Số câu</TableHead>
              <TableHead className="hidden text-center lg:table-cell">Tư liệu</TableHead>
              <TableHead className="hidden xl:table-cell">Cập nhật</TableHead>
              <TableHead className="w-10 px-2 sm:px-3" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.map((g) => {
              const hasMedia = g.questions.some((q) => (q.mediaIds?.length ?? 0) > 0)
              const plainInstructions =
                (g.instructionsDoc ? richDocToPlainText(g.instructionsDoc).trim() : "") ||
                g.instructions?.trim() ||
                ""

              return (
                <TableRow
                  key={g.id}
                  className="cursor-pointer"
                  onClick={() => onOpenGroup(g.id)}
                >
                  <TableCell className="min-w-0 whitespace-normal sm:max-w-md">
                    <p className="line-clamp-2 text-sm font-medium text-foreground sm:truncate">
                      {plainInstructions.split("\n")[0]?.trim() || "—"}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground sm:hidden">
                      <Badge
                        variant={
                          g.skill === "listening"
                            ? "categoryBlue"
                            : g.skill === "reading"
                              ? "categoryTeal"
                              : "categoryOrange"
                        }
                        className="font-medium"
                      >
                        {SKILL_LABEL[g.skill]}
                      </Badge>
                      <span>{QUESTION_GROUP_TYPE_LABEL[g.groupType] || g.groupType}</span>
                      <span className="tabular-nums">· {g.questions.length} câu</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge
                      variant={
                        g.skill === "listening"
                          ? "categoryBlue"
                          : g.skill === "reading"
                            ? "categoryTeal"
                            : "categoryOrange"
                      }
                      className="font-medium"
                    >
                      {SKILL_LABEL[g.skill]}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden font-sans text-xs tabular-nums text-muted-foreground md:table-cell">
                    {g.part}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                    {QUESTION_GROUP_TYPE_LABEL[g.groupType] || g.groupType}
                  </TableCell>
                  <TableCell className="hidden text-center font-sans text-xs tabular-nums text-muted-foreground lg:table-cell">
                    {g.questions.length}
                  </TableCell>
                  <TableCell className="hidden text-center lg:table-cell">
                    {hasMedia ? (
                      g.skill === "listening" ? (
                        <IconMusic size={15} className="mx-auto text-primary" />
                      ) : (
                        <IconPhoto size={15} className="mx-auto text-primary" />
                      )
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted-foreground xl:table-cell">
                    {formatRelative(g.updatedAt ?? g.createdAt)}
                  </TableCell>
                  <TableCell className="px-2 sm:px-3" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label="Thao tác">
                          <IconDots size={16} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onOpenGroup(g.id)}>
                          <IconPencil size={15} /> Sửa nhóm
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDuplicate(g)}
                          disabled={isDuplicatePending}
                        >
                          <IconCopy size={15} /> Nhân bản
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => onRequestDelete(g)}
                          disabled={isDeletePending}
                        >
                          <IconTrash size={15} /> Xoá
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      {meta && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs tabular-nums text-muted-foreground">
            Trang {meta.page}/{totalPages} · {meta.total} nhóm câu hỏi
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
    </div>
  )
}
