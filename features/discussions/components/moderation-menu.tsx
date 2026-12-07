"use client"

import * as React from "react"
import {
  IconDots,
  IconEye,
  IconEyeOff,
  IconFlag,
  IconPencil,
  IconPin,
  IconPinnedOff,
  IconTrash,
} from "@tabler/icons-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { CommentDto } from "@/lib/api/types"

export interface ModerationMenuProps {
  comment: CommentDto
  isOwnComment: boolean
  isPending?: boolean
  onStartEdit: () => void
  onDelete: () => Promise<void> | void
  onPin: () => Promise<void> | void
  onUnpin: () => Promise<void> | void
  onHide: (reason: string) => Promise<void> | void
  onRestore: () => Promise<void> | void
  onReport: () => Promise<void> | void
}

export function ModerationMenu({
  comment,
  isOwnComment,
  isPending = false,
  onStartEdit,
  onDelete,
  onPin,
  onUnpin,
  onHide,
  onRestore,
  onReport,
}: ModerationMenuProps) {
  const [hideDialogOpen, setHideDialogOpen] = React.useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false)
  const [hideReason, setHideReason] = React.useState("")
  const reasonInputId = React.useId()

  const isRoot = comment.rootId === null
  const isVisible = comment.status === "visible"
  const isHidden = comment.status === "hidden"
  const isDeleted = comment.status === "deleted"

  const canPinAction = comment.canModerate && isRoot && isVisible
  const canHideAction = comment.canModerate && isVisible
  const canRestoreAction = comment.canModerate && isHidden
  const canReportAction = !isOwnComment && isVisible && !comment.canModerate

  const hasAnyAction =
    comment.canEdit ||
    comment.canDelete ||
    canPinAction ||
    canHideAction ||
    canRestoreAction ||
    canReportAction

  if (!hasAnyAction || isDeleted) {
    return null
  }

  const handleConfirmHide = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = hideReason.trim()
    if (!trimmed) return
    await onHide(trimmed)
    setHideReason("")
    setHideDialogOpen(false)
  }

  const handleConfirmDelete = async () => {
    await onDelete()
    setDeleteDialogOpen(false)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Thao tác bình luận"
            disabled={isPending}
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
          >
            <IconDots className="size-4" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {comment.canEdit && (
            <DropdownMenuItem onSelect={onStartEdit}>
              <IconPencil className="size-4" aria-hidden />
              <span>Chỉnh sửa</span>
            </DropdownMenuItem>
          )}

          {canPinAction && (
            <DropdownMenuItem
              onSelect={() => {
                if (comment.isPinned) {
                  void onUnpin()
                } else {
                  void onPin()
                }
              }}
            >
              {comment.isPinned ? (
                <>
                  <IconPinnedOff className="size-4" aria-hidden />
                  <span>Bỏ ghim lời giải</span>
                </>
              ) : (
                <>
                  <IconPin className="size-4" aria-hidden />
                  <span>Ghim lời giải</span>
                </>
              )}
            </DropdownMenuItem>
          )}

          {canHideAction && (
            <DropdownMenuItem
              onSelect={() => {
                setHideReason("")
                setHideDialogOpen(true)
              }}
            >
              <IconEyeOff className="size-4" aria-hidden />
              <span>Ẩn bình luận</span>
            </DropdownMenuItem>
          )}

          {canRestoreAction && (
            <DropdownMenuItem onSelect={() => void onRestore()}>
              <IconEye className="size-4" aria-hidden />
              <span>Khôi phục bình luận</span>
            </DropdownMenuItem>
          )}

          {canReportAction && (
            <DropdownMenuItem onSelect={() => void onReport()}>
              <IconFlag className="size-4" aria-hidden />
              <span>Báo cáo vi phạm</span>
            </DropdownMenuItem>
          )}

          {comment.canDelete && (
            <>
              {(comment.canEdit ||
                canPinAction ||
                canHideAction ||
                canRestoreAction ||
                canReportAction) && <DropdownMenuSeparator />}
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => setDeleteDialogOpen(true)}
              >
                <IconTrash className="size-4" aria-hidden />
                <span>Xóa bình luận</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={hideDialogOpen} onOpenChange={setHideDialogOpen}>
        <AlertDialogContent>
          <form onSubmit={(e) => void handleConfirmHide(e)} className="flex flex-col gap-4">
            <AlertDialogHeader>
              <AlertDialogTitle>Ẩn bình luận này?</AlertDialogTitle>
              <AlertDialogDescription>
                Bình luận bị ẩn sẽ không hiển thị nội dung với học viên. Vui lòng nhập lý
                do kiểm duyệt.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={reasonInputId} className="text-xs font-medium">
                Lý do ẩn bình luận
              </Label>
              <Input
                id={reasonInputId}
                value={hideReason}
                onChange={(e) => setHideReason(e.target.value)}
                placeholder="Ví dụ: Nội dung không phù hợp hoặc làm lộ đề..."
                maxLength={300}
                autoFocus
                required
              />
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel type="button">Hủy</AlertDialogCancel>
              <Button
                type="submit"
                variant="destructive"
                disabled={!hideReason.trim() || isPending}
              >
                Xác nhận ẩn
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa bình luận này?</AlertDialogTitle>
            <AlertDialogDescription>
              Hành động này không thể hoàn tác. Nếu bình luận đã có phản hồi, nội dung sẽ
              được thay bằng thông báo đã xóa.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
            >
              Xác nhận xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
