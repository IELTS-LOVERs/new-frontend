"use client"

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
import type { MediaListItem } from "@/lib/api/media"

export interface MediaDeleteDialogProps {
  asset: MediaListItem | null
  onClose: () => void
  isPending: boolean
  onConfirm: () => Promise<void>
}

export function MediaDeleteDialog({
  asset,
  onClose,
  isPending,
  onConfirm,
}: MediaDeleteDialogProps) {
  return (
    <AlertDialog
      open={!!asset}
      onOpenChange={(open) => {
        if (!open && !isPending) onClose()
      }}
    >
      <AlertDialogContent
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Xác nhận xoá tệp vĩnh viễn?</AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            Bạn có chắc muốn xoá tệp{" "}
            <strong className="text-foreground">
              &quot;{asset?.originalName || asset?.id}&quot;
            </strong>{" "}
            khỏi thư viện? Hành động này không thể hoàn tác.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Huỷ</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={(e) => {
              e.preventDefault()
              void onConfirm()
            }}
            disabled={isPending}
          >
            {isPending ? "Đang xoá..." : "Xoá tệp"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
