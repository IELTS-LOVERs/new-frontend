"use client"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

export interface ExamDisplaySheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  fontScale: number
  theme: "white" | "cream"
  onDecreaseFont: () => void
  onIncreaseFont: () => void
  onResetFont: () => void
  onSelectTheme: (theme: "white" | "cream") => void
}

export function ExamDisplaySheet({
  open,
  onOpenChange,
  fontScale,
  theme,
  onDecreaseFont,
  onIncreaseFont,
  onResetFont,
  onSelectTheme,
}: ExamDisplaySheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="rounded-t-3xl pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="p-4 pb-2">
          <SheetTitle className="text-base">Hiển thị bài thi</SheetTitle>
          <SheetDescription className="text-xs">
            Điều chỉnh cỡ chữ và màu nền cho dễ đọc hơn.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-4 pb-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Cỡ chữ</Label>
              <button
                type="button"
                onClick={onResetFont}
                className="h-11 px-2 text-xs font-medium text-primary hover:underline"
              >
                Đặt lại
              </button>
            </div>
            <div className="grid grid-cols-[44px_1fr_44px] items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={onDecreaseFont}
                disabled={fontScale <= 0.85}
                className="h-11 w-11 p-0 text-base font-bold"
                aria-label="Giảm cỡ chữ"
              >
                −
              </Button>
              <div className="flex h-11 items-center justify-center rounded-lg border border-border bg-muted/20 font-mono text-sm font-semibold tabular-nums">
                {Math.round(fontScale * 100)}%
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={onIncreaseFont}
                disabled={fontScale >= 1.4}
                className="h-11 w-11 p-0 text-base font-bold"
                aria-label="Tăng cỡ chữ"
              >
                +
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium">Màu nền</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                aria-pressed={theme === "white"}
                onClick={() => onSelectTheme("white")}
                className={cn(
                  "h-11",
                  theme === "white" &&
                    "border-primary bg-primary/10 font-semibold text-primary"
                )}
              >
                Trắng
              </Button>
              <Button
                type="button"
                variant="outline"
                aria-pressed={theme === "cream"}
                onClick={() => onSelectTheme("cream")}
                className={cn(
                  "h-11",
                  theme === "cream" &&
                    "border-primary bg-primary/10 font-semibold text-primary"
                )}
              >
                Ngà
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
