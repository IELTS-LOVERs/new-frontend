"use client"

import * as React from "react"
import { IconAlertTriangle, IconCheck, IconTrash } from "@tabler/icons-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  useDeleteStudentWarningMutation,
  useIssueStudentWarningMutation,
  useStudentWarningsQuery,
} from "@/hooks/use-students"
import { formatApiError } from "@/lib/api/error-messages"
import { formatDateShort } from "@/lib/format"
import type { LifecycleTargetUser } from "./user-lifecycle-dialogs"

const WARNING_PRESETS = [
  "Không làm bài tập được giao đúng hạn",
  "Chưa hoàn thành bài luyện tập tuần này",
  "Cần tập trung nghiêm túc hơn khi làm bài thi",
]

export function StudentWarningsDialog({
  student,
  onOpenChange,
}: {
  student: LifecycleTargetUser | null
  onOpenChange: (open: boolean) => void
}) {
  const [reason, setReason] = React.useState("")
  const warningsQuery = useStudentWarningsQuery(student?.id ?? "", !!student)
  const issueMutation = useIssueStudentWarningMutation()
  const deleteMutation = useDeleteStudentWarningMutation()

  const handleOpenChange = (open: boolean) => {
    if (!open) setReason("")
    onOpenChange(open)
  }

  const handleIssue = (e: React.FormEvent) => {
    e.preventDefault()
    if (!student) return
    const trimmed = reason.trim()
    if (trimmed.length < 3) {
      toast.error("Nội dung cảnh cáo tối thiểu 3 ký tự.")
      return
    }
    issueMutation.mutate(
      { studentId: student.id, payload: { reason: trimmed } },
      {
        onSuccess: () => {
          toast.success(`Đã gửi cảnh cáo đến ${student.fullName}`)
          setReason("")
        },
        onError: (err) => {
          toast.error(formatApiError(err, "Không thể gửi cảnh cáo."))
        },
      }
    )
  }

  const handleDelete = (warningId: string) => {
    if (!student) return
    deleteMutation.mutate(
      { studentId: student.id, warningId },
      {
        onSuccess: () => toast.success("Đã xoá cảnh cáo"),
        onError: (err) => toast.error(formatApiError(err, "Không thể xoá cảnh cáo.")),
      }
    )
  }

  const warnings = warningsQuery.data ?? []

  return (
    <Dialog open={!!student} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[85vh] max-w-lg flex-col">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning)]">
              <IconAlertTriangle size={18} aria-hidden />
            </div>
            <div>
              <DialogTitle className="font-heading text-base font-bold">
                Cảnh cáo học viên — {student?.fullName}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Gửi nhắc nhở kỷ luật hoặc xem lịch sử cảnh cáo ({warnings.length})
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleIssue} className="flex flex-col gap-3 border-b border-border pb-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium text-muted-foreground">
              Chọn nhanh mẫu cảnh cáo:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {WARNING_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReason(preset)}
                  className="cursor-pointer rounded-md border border-border bg-muted/40 px-2.5 py-1 text-[11px] text-foreground transition-colors hover:border-[var(--warning-border)] hover:bg-[var(--warning-bg)] hover:text-[var(--warning)]"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="warning-reason" className="text-xs">Nội dung cảnh cáo</Label>
            <Textarea
              id="warning-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập lý do cảnh cáo (VD: Không làm bài tập được giao đúng hạn)..."
              maxLength={500}
              rows={2}
              className="text-xs"
              required
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              variant="outline"
              className="border-[var(--warning-border)] bg-[var(--warning-bg)] text-xs font-semibold text-[var(--warning)] hover:bg-[var(--warning-bg)]/80"
              disabled={issueMutation.isPending}
            >
              <IconAlertTriangle data-icon="inline-start" aria-hidden />
              {issueMutation.isPending ? "Đang gửi..." : "Gửi cảnh cáo"}
            </Button>
          </div>
        </form>

        <div className="flex flex-1 flex-col gap-2 overflow-y-auto pr-1">
          <p className="text-xs font-semibold text-foreground">Lịch sử cảnh cáo</p>
          {warningsQuery.isLoading ? (
            <p className="py-3 text-xs text-muted-foreground">Đang tải lịch sử...</p>
          ) : warnings.length === 0 ? (
            <p className="py-3 text-xs text-muted-foreground">Học viên chưa có cảnh cáo nào.</p>
          ) : (
            warnings.map((w) => (
              <div
                key={w.id}
                className="flex items-start justify-between gap-2 rounded-lg border border-border bg-muted/20 p-3 text-xs"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="leading-snug font-medium text-foreground">{w.reason}</p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    <span>Người gửi: {w.issuedByName || "Giáo viên"}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">{formatDateShort(w.createdAt)}</span>
                    {w.acknowledgedAt ? (
                      <Badge variant="success" className="h-4 gap-0.5 px-1.5 text-[10px]">
                        <IconCheck size={10} aria-hidden /> Đã xem
                      </Badge>
                    ) : (
                      <Badge variant="warning" className="h-4 px-1.5 text-[10px]">
                        Chưa xác nhận
                      </Badge>
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                  disabled={deleteMutation.isPending}
                  onClick={() => handleDelete(w.id)}
                  title="Xoá cảnh cáo"
                  aria-label="Xoá cảnh cáo"
                >
                  <IconTrash size={14} aria-hidden />
                </Button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
