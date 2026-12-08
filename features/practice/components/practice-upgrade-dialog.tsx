"use client"

import Link from "next/link"
import { IconArrowRight, IconCheck, IconCrown, IconLock } from "@tabler/icons-react"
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
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"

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
          <div className="mx-auto flex size-10 items-center justify-center rounded-lg bg-[var(--pending-bg)] text-[var(--pending)]">
            <IconCrown size={20} aria-hidden />
          </div>
          <DialogTitle className="text-center font-heading text-lg font-semibold">
            So sánh Tài khoản Cơ bản &amp; Nâng cao
          </DialogTitle>
          <DialogDescription className="text-center text-xs">
            Mở khóa toàn bộ bộ đề chuyên sâu, bản chép lời Listening, bài mẫu &amp;
            tài liệu giải chi tiết.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-3 py-1 text-xs sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-bg-subtle/50 p-3.5">
            <p className="font-heading font-semibold text-foreground">
              Tài khoản Cơ bản
            </p>
            <ul className="flex flex-col gap-1.5 text-muted-foreground">
              <li className="flex items-start gap-1.5">
                <IconCheck size={14} className="mt-0.5 shrink-0 text-[var(--success)]" />
                <span>Làm toàn bộ bộ đề cơ bản</span>
              </li>
              <li className="flex items-start gap-1.5">
                <IconCheck size={14} className="mt-0.5 shrink-0 text-[var(--success)]" />
                <span>Xem điểm số &amp; đáp án đúng/sai ngay</span>
              </li>
              <li className="flex items-start gap-1.5">
                <IconLock size={14} className="mt-0.5 shrink-0 text-muted-foreground" />
                <span>Khóa bản chép lời &amp; giải thích chi tiết</span>
              </li>
              <li className="flex items-start gap-1.5">
                <IconLock size={14} className="mt-0.5 shrink-0 text-muted-foreground" />
                <span>Khóa bộ đề Nâng cao &amp; Speaking</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-2 rounded-lg border border-[var(--pending-border)] bg-[var(--pending-bg)] p-3.5">
            <div className="flex items-center gap-1.5">
              <p className="font-heading font-semibold text-foreground">
                Tài khoản Nâng cao
              </p>
              <Badge variant="pending">Nâng cao</Badge>
            </div>
            <ul className="flex flex-col gap-1.5 text-foreground">
              <li className="flex items-start gap-1.5">
                <IconCheck size={14} className="mt-0.5 shrink-0 text-[var(--pending)]" />
                <span>Toàn bộ kho đề Nâng cao độc quyền</span>
              </li>
              <li className="flex items-start gap-1.5">
                <IconCheck size={14} className="mt-0.5 shrink-0 text-[var(--pending)]" />
                <span>Xem bản chép lời &amp; giải thích từng câu</span>
              </li>
              <li className="flex items-start gap-1.5">
                <IconCheck size={14} className="mt-0.5 shrink-0 text-[var(--pending)]" />
                <span>Video chữa bài, tài liệu &amp; từ vựng mở rộng</span>
              </li>
              <li className="flex items-start gap-1.5">
                <IconCheck size={14} className="mt-0.5 shrink-0 text-[var(--pending)]" />
                <span>Mở khóa bài mẫu Writing &amp; Speaking</span>
              </li>
            </ul>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          {ENABLE_PREMIUM_TIERS ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                Để sau
              </Button>
              <Button size="sm" asChild onClick={() => onOpenChange(false)}>
                <Link href="/student/upgrade">
                  <span>Nâng cấp PRO ngay</span>
                  <IconArrowRight data-icon="inline-end" aria-hidden />
                </Link>
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => onOpenChange(false)}>
              Đã hiểu
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
