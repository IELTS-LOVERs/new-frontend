"use client"

import * as React from "react"
import { IconEye, IconNote, IconPencil, IconTrash } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import type { ExamHighlightItem } from "@/features/exam-engine/lib/highlight"

export function NotesDrawer({
  open,
  onOpenChange,
  notes,
  onFocus,
  onUpdate,
  onDelete,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  notes: ExamHighlightItem[]
  onFocus: (id: string) => void
  onUpdate: (id: string, note: string) => void
  onDelete: (id: string) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-md">
        <SheetHeader className="space-y-1 border-b border-border p-6 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                <IconNote size={18} />
              </div>
              <SheetTitle className="text-base font-bold">Ghi chú của bạn</SheetTitle>
            </div>
            <Badge variant="outline" className="font-mono text-xs">
              {notes.length} ghi chú
            </Badge>
          </div>
          <SheetDescription className="text-xs text-muted-foreground">
            Xem lại và quản lý các ghi chú đã đánh dấu trong phần thi này.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">
          {notes.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center p-4 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <IconNote size={24} />
              </div>
              <p className="text-sm font-semibold text-foreground">Chưa có ghi chú nào</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                Bôi đen bất kỳ đoạn văn bản nào trên bài đọc hoặc câu hỏi, sau đó chọn{" "}
                <strong>Ghi chú</strong> để thêm ghi chú.
              </p>
            </div>
          ) : (
            notes.map((item) => (
              <NoteDrawerCard
                key={item.id}
                item={item}
                onFocus={() => {
                  onFocus(item.id)
                  onOpenChange(false)
                }}
                onUpdate={(newNote) => onUpdate(item.id, newNote)}
                onDelete={() => onDelete(item.id)}
              />
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

export function NoteDrawerCard({
  item,
  onFocus,
  onUpdate,
  onDelete,
}: {
  item: ExamHighlightItem
  onFocus: () => void
  onUpdate: (note: string) => void
  onDelete: () => void
}) {
  const [isEditing, setIsEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(item.note ?? "")

  const locationLabel =
    item.targetId === "passage"
      ? "Bài đọc"
      : item.targetId.startsWith("q-")
        ? "Câu hỏi"
        : item.targetId.startsWith("opt-")
          ? "Lựa chọn đáp án"
          : "Nội dung"

  return (
    <div className="space-y-2.5 rounded-xl border border-border bg-card p-3.5 shadow-2xs transition-all hover:border-amber-400/40">
      <div className="flex items-center justify-between">
        <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
          {locationLabel}
        </span>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onFocus}
            className="h-6 gap-1 px-1.5 text-[11px] text-muted-foreground hover:text-foreground"
            title="Cuộn tới vị trí trên bài"
          >
            <IconEye size={13} />
            <span>Xem</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsEditing((v) => !v)}
            className="h-6 gap-1 px-1.5 text-[11px] text-muted-foreground hover:text-foreground"
            title="Chỉnh sửa ghi chú"
          >
            <IconPencil size={13} />
            <span>Sửa</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onDelete}
            className="h-6 px-1.5 text-[11px] text-destructive hover:text-destructive"
            title="Xóa highlight và ghi chú"
          >
            <IconTrash size={13} />
          </Button>
        </div>
      </div>

      <p className="rounded-md border-l-2 border-amber-400 bg-amber-50/60 p-2 text-xs italic leading-snug text-stone-800 dark:bg-amber-400/10 dark:text-amber-100">
        “{item.text.length > 140 ? `${item.text.slice(0, 140)}…` : item.text}”
      </p>

      {isEditing ? (
        <div className="space-y-2 pt-1">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="min-h-16 resize-none text-xs"
            autoFocus
          />
          <div className="flex items-center justify-end gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setDraft(item.note ?? "")
                setIsEditing(false)
              }}
              className="h-6 px-2 text-xs"
            >
              Hủy
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onUpdate(draft)
                setIsEditing(false)
              }}
              className="h-6 px-2 text-xs font-semibold"
            >
              Lưu
            </Button>
          </div>
        </div>
      ) : (
        <p className="whitespace-pre-wrap text-xs font-medium leading-relaxed text-foreground">
          {item.note}
        </p>
      )}
    </div>
  )
}
