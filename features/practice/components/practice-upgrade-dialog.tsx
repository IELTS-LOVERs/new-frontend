"use client"

import { IconCheck, IconCrown, IconLock } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export interface PracticeUpgradeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function PracticeUpgradeDialog({
  open,
  onOpenChange,
}: PracticeUpgradeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <IconCrown size={22} />
          </div>
          <DialogTitle className="text-center font-heading text-lg font-bold">
            So sánh gói Luyện đề FREE &amp; Premium
          </DialogTitle>
          <DialogDescription className="text-center text-xs">
            Mở khoá toàn bộ bộ đề chuyên sâu, Transcript Listening, Bài mẫu &amp;
            tài liệu giải chi tiết.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2 text-xs">
          <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2">
            <p className="font-heading font-bold text-foreground">Gói FREE</p>
            <ul className="space-y-1.5 text-muted-foreground">
              <li className="flex items-start gap-1.5">
                <IconCheck size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>Làm toàn bộ bộ đề miễn phí</span>
              </li>
              <li className="flex items-start gap-1.5">
                <IconCheck size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>Xem điểm số &amp; đáp án đúng/sai ngay</span>
              </li>
              <li className="flex items-start gap-1.5">
                <IconLock size={14} className="text-muted-foreground/70 shrink-0 mt-0.5" />
                <span>Khoá Transcript &amp; giải thích chi tiết</span>
              </li>
              <li className="flex items-start gap-1.5">
                <IconLock size={14} className="text-muted-foreground/70 shrink-0 mt-0.5" />
                <span>Khoá bộ đề Premium &amp; Speaking PRO</span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5">
              <p className="font-heading font-bold text-foreground">Gói Premium</p>
              <Badge className="h-4 px-1.5 bg-amber-500 text-white text-[9px]">
                PRO
              </Badge>
            </div>
            <ul className="space-y-1.5 text-foreground">
              <li className="flex items-start gap-1.5">
                <IconCheck size={14} className="text-amber-600 shrink-0 mt-0.5" />
                <span>Toàn bộ kho đề Premium độc quyền</span>
              </li>
              <li className="flex items-start gap-1.5">
                <IconCheck size={14} className="text-amber-600 shrink-0 mt-0.5" />
                <span>Xem Transcript &amp; giải thích chi tiết từng câu</span>
              </li>
              <li className="flex items-start gap-1.5">
                <IconCheck size={14} className="text-amber-600 shrink-0 mt-0.5" />
                <span>Video bài giảng, tài liệu &amp; từ vựng mở rộng</span>
              </li>
              <li className="flex items-start gap-1.5">
                <IconCheck size={14} className="text-amber-600 shrink-0 mt-0.5" />
                <span>Mở khoá bài mẫu Writing &amp; Speaking PRO</span>
              </li>
            </ul>
          </div>
        </div>

        <DialogFooter className="sm:justify-between gap-2">
          <p className="text-[11px] text-muted-foreground self-center">
            Liên hệ giáo viên phụ trách hoặc quản trị viên để nâng cấp tài khoản.
          </p>
          <Button size="sm" onClick={() => onOpenChange(false)}>
            Đã hiểu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
