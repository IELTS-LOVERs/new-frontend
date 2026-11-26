"use client"

import * as React from "react"
import {
  IconAlertTriangle,
  IconCheck,
  IconTrash,
  IconX,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { formatApiError } from "@/lib/api/error-messages"
import { formatDateShort } from "@/lib/format"
import {
  useDeleteStudentWarningMutation,
  useDeleteUserMutation,
  useIssueStudentWarningMutation,
  useRejectUserMutation,
  useStudentWarningsQuery,
} from "@/hooks/use-students"

export interface LifecycleTargetUser {
  id: string
  fullName: string
  email?: string
  role?: string
}

const WARNING_PRESETS = [
  "Không làm bài tập được giao đúng hạn",
  "Chưa hoàn thành bài luyện tập tuần này",
  "Cần tập trung nghiêm túc hơn khi làm bài thi",
]

export function RejectUserDialog({
  user,
  onOpenChange,
}: {
  user: LifecycleTargetUser | null
  onOpenChange: (open: boolean) => void
}) {
  const [reason, setReason] = React.useState("")
  const rejectMutation = useRejectUserMutation()

  const handleOpenChange = (open: boolean) => {
    if (!open && rejectMutation.isPending) return
    if (!open) setReason("")
    onOpenChange(open)
  }

  const handleConfirm = () => {
    if (!user) return
    rejectMutation.mutate(
      { id: user.id, reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(`Đã từ chối đăng ký của ${user.fullName}`)
          setReason("")
          onOpenChange(false)
        },
        onError: (err) => {
          toast.error(formatApiError(err, "Không thể từ chối tài khoản."))
        },
      }
    )
  }

  return (
    <AlertDialog open={!!user} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        className="sm:max-w-md"
        onEscapeKeyDown={(e) => {
          if (rejectMutation.isPending) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-[var(--danger-bg)] text-[var(--danger)] sm:mx-0">
            <IconX size={20} aria-hidden />
          </div>
          <AlertDialogTitle className="font-heading text-base font-bold">
            Từ chối tài khoản đăng ký
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            Tài khoản <span className="font-semibold text-foreground">{user?.fullName}</span>
            {user?.email ? ` (${user.email})` : ""} sẽ không thể đăng nhập sau khi bị từ chối.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-1.5 py-1">
          <Label htmlFor="reject-reason" className="text-xs">
            Lý do từ chối (không bắt buộc)
          </Label>
          <Textarea
            id="reject-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="VD: Chưa đăng ký khoá học tại trung tâm..."
            maxLength={300}
            rows={3}
            disabled={rejectMutation.isPending}
            className="text-xs"
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel size="sm" disabled={rejectMutation.isPending}>
            Huỷ
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="sm"
            disabled={rejectMutation.isPending}
            onClick={(e) => {
              e.preventDefault()
              handleConfirm()
            }}
          >
            {rejectMutation.isPending ? "Đang xử lý..." : "Xác nhận từ chối"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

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
        onError: (err) =>
          toast.error(formatApiError(err, "Không thể xoá cảnh cáo.")),
      }
    )
  }

  const warnings = warningsQuery.data ?? []

  return (
    <Dialog open={!!student} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <IconAlertTriangle size={18} />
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

        <form onSubmit={handleIssue} className="space-y-3 border-b border-border pb-4">
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-muted-foreground">
              Chọn nhanh mẫu cảnh cáo:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {WARNING_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReason(preset)}
                  className="rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11px] text-foreground transition-colors hover:border-amber-500/50 hover:bg-amber-500/10 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="warning-reason" className="text-xs">
              Nội dung cảnh cáo
            </Label>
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
              className="gap-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white"
              disabled={issueMutation.isPending}
            >
              <IconAlertTriangle size={14} />
              {issueMutation.isPending ? "Đang gửi..." : "Gửi cảnh cáo"}
            </Button>
          </div>
        </form>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          <p className="text-xs font-semibold text-foreground">Lịch sử cảnh cáo</p>
          {warningsQuery.isLoading ? (
            <p className="text-xs text-muted-foreground py-3">Đang tải lịch sử...</p>
          ) : warnings.length === 0 ? (
            <p className="text-xs text-muted-foreground py-3">
              Học viên chưa có cảnh cáo nào.
            </p>
          ) : (
            warnings.map((w) => (
              <div
                key={w.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-border bg-muted/20 p-3 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <p className="font-medium text-foreground leading-snug">{w.reason}</p>
                  <div className="flex items-center gap-2 flex-wrap text-[11px] text-muted-foreground">
                    <span>Người gửi: {w.issuedByName || "Giáo viên"}</span>
                    <span>·</span>
                    <span>{formatDateShort(w.createdAt)}</span>
                    {w.acknowledgedAt ? (
                      <Badge variant="success" className="h-4 px-1.5 text-[10px] gap-0.5">
                        <IconCheck size={10} /> Đã xem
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
                  className="size-7 text-muted-foreground hover:text-destructive shrink-0"
                  disabled={deleteMutation.isPending}
                  onClick={() => handleDelete(w.id)}
                  title="Xoá cảnh cáo"
                >
                  <IconTrash size={14} />
                </Button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function DeleteUserAlertDialog({
  user,
  onOpenChange,
}: {
  user: LifecycleTargetUser | null
  onOpenChange: (open: boolean) => void
}) {
  const deleteMutation = useDeleteUserMutation()

  const handleOpenChange = (open: boolean) => {
    if (!open && deleteMutation.isPending) return
    onOpenChange(open)
  }

  const handleDelete = () => {
    if (!user) return
    deleteMutation.mutate(user.id, {
      onSuccess: () => {
        toast.success(`Đã xoá tài khoản ${user.fullName}`)
        onOpenChange(false)
      },
      onError: (err) => {
        toast.error(formatApiError(err, "Không thể xoá tài khoản."))
      },
    })
  }

  return (
    <AlertDialog open={!!user} onOpenChange={handleOpenChange}>
      <AlertDialogContent
        onEscapeKeyDown={(e) => {
          if (deleteMutation.isPending) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Xoá vĩnh viễn tài khoản?</AlertDialogTitle>
          <AlertDialogDescription>
            Bạn có chắc muốn xoá tài khoản{" "}
            <span className="font-semibold text-foreground">{user?.fullName}</span>
            {user?.email ? ` (${user.email})` : ""}? Học viên sẽ bị gỡ khỏi tất cả lớp học và
            không thể đăng nhập lại. Thao tác này không thể hoàn tác.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteMutation.isPending}>Huỷ</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              handleDelete()
            }}
            disabled={deleteMutation.isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleteMutation.isPending ? "Đang xoá..." : "Xoá tài khoản"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
