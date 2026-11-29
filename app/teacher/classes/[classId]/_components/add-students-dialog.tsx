"use client"

import * as React from "react"
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconUserPlus,
} from "@tabler/icons-react"
import { toast } from "sonner"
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
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ApiError } from "@/lib/api/client"
import { useAddStudentMutation } from "@/hooks/use-classes"

export interface AddStudentsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  classId: string
}

// Dialog thêm học sinh (G12: gửi tuần tự từng email + hiển thị tiến trình)
export function AddStudentsDialog({
  open,
  onOpenChange,
  classId,
}: AddStudentsDialogProps) {
  const [raw, setRaw] = React.useState("")
  const [results, setResults] = React.useState<
    Array<{ email: string; status: "added" | "exists" | "invalid" }>
  >([])
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const addStudentMutation = useAddStudentMutation(classId)

  const handleSubmit = async () => {
    const emails = raw
      .split(/[\s,;]+/)
      .map((e) => e.trim())
      .filter(Boolean)
    if (emails.length === 0) {
      toast.error("Vui lòng nhập ít nhất một email")
      return
    }
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    // G12 fallback: gửi tuần tự từng email, cập nhật kết quả theo tiến trình
    setIsSubmitting(true)
    setResults([])
    for (const email of emails) {
      if (!valid.test(email)) {
        setResults((prev) => [...prev, { email, status: "invalid" }])
        continue
      }
      try {
        await addStudentMutation.mutateAsync(email)
        setResults((prev) => [...prev, { email, status: "added" }])
      } catch (err) {
        if (err instanceof ApiError && err.code === "STUDENT_ALREADY_IN_CLASS") {
          setResults((prev) => [...prev, { email, status: "exists" }])
        } else if (err instanceof ApiError && err.code === "NOT_FOUND") {
          setResults((prev) => [...prev, { email, status: "invalid" }])
        } else {
          setResults((prev) => [...prev, { email, status: "invalid" }])
        }
      }
    }
    setIsSubmitting(false)
    toast.success("Đã xử lý xong danh sách email")
  }

  const reset = () => {
    setRaw("")
    setResults([])
    setIsSubmitting(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (isSubmitting) return
        onOpenChange(v)
        if (!v) reset()
      }}
    >
      <DialogContent
        className="max-w-lg"
        showCloseButton={!isSubmitting}
        onEscapeKeyDown={(e) => {
          if (isSubmitting) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (isSubmitting) e.preventDefault()
        }}
      >
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">
            Thêm học sinh bằng email
          </DialogTitle>
          <DialogDescription className="text-xs">
            Nhập nhiều email, cách nhau bởi dấu phẩy hoặc xuống dòng. Hệ thống sẽ thêm từng tài khoản.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Danh sách email</Label>
            <Textarea
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder={"an.nguyen@gmail.com\nminhanh.tran@gmail.com"}
              rows={4}
              className="resize-none text-sm"
              disabled={isSubmitting}
            />
          </div>
          {results.length > 0 && (
            <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto rounded-lg border border-border p-2">
              {results.map((r, i) => (
                <div
                  key={i}
                  className="flex shrink-0 items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs"
                >
                  <span className="truncate font-mono text-muted-foreground">{r.email}</span>
                  {r.status === "added" && (
                    <Badge variant="success" className="gap-1">
                      <IconCircleCheck size={11} /> Đã thêm
                    </Badge>
                  )}
                  {r.status === "exists" && (
                    <Badge variant="outline" className="gap-1">
                      <IconAlertTriangle size={11} /> Đã ở trong lớp
                    </Badge>
                  )}
                  {r.status === "invalid" && (
                    <Badge variant="destructive" className="gap-1">
                      <IconAlertTriangle size={11} /> Chưa có tài khoản
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Đóng
          </Button>
          <Button onClick={handleSubmit} className="gap-2 font-semibold" disabled={isSubmitting}>
            <IconUserPlus size={15} />
            {isSubmitting ? `Đang thêm (${results.length})...` : "Thêm học sinh"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
