"use client"

import * as React from "react"
import { IconEye, IconPencil, IconTrash } from "@tabler/icons-react"
import { NotebookPen } from "kubai-icons-react"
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
import { cn } from "@/lib/utils"
import type { ExamHighlightItem } from "@/features/exam-engine/lib/highlight"
import { getExamThemeClass, useExamSessionStore } from "@/stores/exam-session.store"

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
  const uiTheme = useExamSessionStore((s) => s.ui.theme)
  const themeClass = getExamThemeClass(uiTheme)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn("flex w-full flex-col p-0 sm:max-w-md", themeClass)}
      >
        <SheetHeader className="space-y-1 border-b border-border px-5 py-4">
          <div className="flex items-center justify-between gap-2 pr-8">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg border border-border bg-bg-subtle">
                <NotebookPen
                  variant="color"
                  color="#B83B14"
                  className="size-4.5 shrink-0"
                  aria-hidden
                />
              </div>
              <SheetTitle className="text-base font-semibold">
                Ghi chú của bạn
              </SheetTitle>
            </div>
            <Badge variant="outline" className="font-mono text-[11px] tabular-nums">
              {notes.length} ghi chú
            </Badge>
          </div>
          <SheetDescription className="text-xs text-muted-foreground">
            Xem lại và quản lý các ghi chú đã đánh dấu trong phần thi này.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {notes.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-bg-subtle/40 p-6 text-center">
              <div className="mb-3 flex size-11 items-center justify-center rounded-xl border border-border bg-surface">
                <NotebookPen
                  variant="color"
                  color="#B83B14"
                  className="size-5"
                  aria-hidden
                />
              </div>
              <p className="text-sm font-semibold text-foreground">
                Chưa có ghi chú nào
              </p>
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

  const locationMeta =
    item.targetId === "passage"
      ? { label: "Bài đọc", variant: "categoryTeal" as const }
      : item.targetId.startsWith("q-")
        ? { label: "Câu hỏi", variant: "categoryBlue" as const }
        : item.targetId.startsWith("opt-")
          ? { label: "Lựa chọn đáp án", variant: "categoryGray" as const }
          : { label: "Nội dung", variant: "categoryGray" as const }

  const trimmedExcerpt = item.text.trim()
  const excerpt =
    trimmedExcerpt.length > 140
      ? `${trimmedExcerpt.slice(0, 140)}…`
      : trimmedExcerpt

  return (
    <article className="space-y-2.5 rounded-xl border border-border bg-card p-3.5 shadow-[var(--elevation-card)] transition-colors hover:border-border-strong">
      <div className="flex items-center justify-between gap-2">
        <Badge variant={locationMeta.variant}>{locationMeta.label}</Badge>
        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onFocus}
            className="h-7 gap-1 px-2 text-[11px] text-muted-foreground hover:text-foreground"
            title="Cuộn tới vị trí trên bài"
          >
            <IconEye size={13} aria-hidden />
            <span>Xem</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsEditing((v) => !v)}
            className="h-7 gap-1 px-2 text-[11px] text-muted-foreground hover:text-foreground"
            title="Chỉnh sửa ghi chú"
          >
            <IconPencil size={13} aria-hidden />
            <span>Sửa</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onDelete}
            aria-label="Xóa ghi chú"
            className="h-7 px-2 text-[11px] text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            title="Xóa highlight và ghi chú"
          >
            <IconTrash size={13} aria-hidden />
          </Button>
        </div>
      </div>

      <button
        type="button"
        onClick={onFocus}
        className="block w-full rounded-lg border border-amber-500/20 bg-amber-500/8 px-3 py-2 text-left text-xs italic leading-relaxed text-text-secondary transition-colors hover:border-amber-500/35 hover:bg-amber-500/12"
      >
        “{excerpt}”
      </button>

      {isEditing ? (
        <div className="space-y-2 pt-0.5">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault()
                onUpdate(draft)
                setIsEditing(false)
              } else if (e.key === "Escape") {
                e.preventDefault()
                setDraft(item.note ?? "")
                setIsEditing(false)
              }
            }}
            className="min-h-16 resize-none rounded-lg text-xs leading-relaxed"
            autoFocus
          />
          <div className="flex items-center justify-end gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setDraft(item.note ?? "")
                setIsEditing(false)
              }}
              className="h-7 px-2.5 text-xs"
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => {
                onUpdate(draft)
                setIsEditing(false)
              }}
              className="h-7 px-3 text-xs font-semibold"
            >
              Lưu
            </Button>
          </div>
        </div>
      ) : (
        <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-foreground">
          {item.note}
        </p>
      )}
    </article>
  )
}
