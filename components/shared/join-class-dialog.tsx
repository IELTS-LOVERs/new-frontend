"use client"

import * as React from "react"
import { IconChevronRight } from "@tabler/icons-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useJoinClassMutation } from "@/hooks/use-classes"
import { ApiError } from "@/lib/api/client"
import type { JoinClassResponse } from "@/lib/api/classes"

export interface JoinClassDialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  trigger?: React.ReactNode
  onJoined?: (result: JoinClassResponse) => void
  title?: string
  description?: string
}

export function JoinClassDialog({
  open,
  onOpenChange,
  trigger,
  onJoined,
  title = "Tham gia lớp học mới",
  description = "Nhập mã mời 6 ký tự do giáo viên cung cấp để tham gia lớp (ví dụ: FOUND1, INTER2).",
}: JoinClassDialogProps) {
  const isControlled = open !== undefined
  const [internalOpen, setInternalOpen] = React.useState(false)
  const isOpen = isControlled ? open : internalOpen

  const [prevOpen, setPrevOpen] = React.useState(isOpen)
  const [code, setCode] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const inputId = React.useId()

  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen)
    if (!isOpen) {
      setCode("")
      setError(null)
    }
  }

  const joinMutation = useJoinClassMutation()
  const submittingRef = React.useRef(false)

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      submittingRef.current = false
      setCode("")
      setError(null)
    }
    if (!isControlled) {
      setInternalOpen(nextOpen)
    }
    onOpenChange?.(nextOpen)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submittingRef.current || joinMutation.isPending) {
      return
    }

    const cleanCode = code.trim().toUpperCase()
    setError(null)

    if (cleanCode.length < 5) {
      setError("Mã lớp có 6 ký tự, do giáo viên cung cấp.")
      return
    }

    submittingRef.current = true
    try {
      const res = await joinMutation.mutateAsync(cleanCode)
      toast.success("Tham gia lớp học thành công!", {
        description: `Đã vào lớp "${res.name}" (Mã: ${cleanCode})`,
      })
      onJoined?.(res)
      handleOpenChange(false)
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "CLASS_CODE_INVALID") {
          setError(err.message || "Mã lớp không đúng. Kiểm tra lại với giáo viên.")
        } else if (err.code === "STUDENT_ALREADY_IN_CLASS") {
          setError(err.message || "Bạn đã tham gia lớp học này rồi!")
        } else {
          setError(err.message || "Không thể tham gia lớp. Thử lại sau.")
        }
      } else {
        setError("Không thể tham gia lớp. Thử lại sau.")
      }
    } finally {
      submittingRef.current = false
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle className="font-heading text-base font-semibold">
              {title}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {description}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <label htmlFor={inputId} className="text-xs font-medium text-foreground">
              Mã lớp học (Class Code)
            </label>
            <Input
              id={inputId}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase().replace(/\s/g, ""))
                if (error) setError(null)
              }}
              placeholder="VD: INTER2"
              maxLength={6}
              className="font-mono text-center text-lg uppercase tracking-widest font-bold h-11"
              autoFocus
              aria-invalid={Boolean(error)}
              disabled={joinMutation.isPending}
            />
            {error ? (
              <p className="text-[11px] text-destructive text-center font-medium">
                {error}
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground text-center">
                Mã gồm 6 chữ cái và chữ số không dấu.
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleOpenChange(false)}
              disabled={joinMutation.isPending}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant="default"
              size="sm"
              className="gap-2 font-semibold"
              disabled={!code.trim() || joinMutation.isPending}
            >
              <span>{joinMutation.isPending ? "Đang tham gia…" : "Tham gia ngay"}</span>
              <IconChevronRight size={15} />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
