"use client"

import * as React from "react"
import { IconCrown, IconSchool, IconUser } from "@tabler/icons-react"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useGrantProMutation } from "@/hooks/use-billing"
import { getClassesApi } from "@/lib/api/classes"
import { formatApiError } from "@/lib/api/error-messages"
import { queryKeys } from "@/lib/api/query-keys"
import { getUsersApi } from "@/lib/api/users"

export interface GrantProDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function GrantProDialog({ open, onOpenChange }: GrantProDialogProps) {
  const grantMutation = useGrantProMutation()

  const [scope, setScope] = React.useState<"student" | "class">("student")
  const [selectedUserId, setSelectedUserId] = React.useState("")
  const [selectedClassId, setSelectedClassId] = React.useState("")
  const [mode, setMode] = React.useState<"trial" | "duration" | "lifetime">("trial")
  const [days, setDays] = React.useState("7")
  const [note, setNote] = React.useState("")
  const [studentSearch, setStudentSearch] = React.useState("")

  const studentsQuery = useQuery({
    queryKey: queryKeys.users.list({
      role: "student",
      search: studentSearch.trim() || undefined,
      limit: 50,
    }),
    queryFn: () =>
      getUsersApi({
        role: "student",
        search: studentSearch.trim() || undefined,
        limit: 50,
      }),
    enabled: open && scope === "student",
    staleTime: 30_000,
  })

  const classesQuery = useQuery({
    queryKey: queryKeys.classes.list(),
    queryFn: getClassesApi,
    enabled: open && scope === "class",
    staleTime: 30_000,
  })

  const students = React.useMemo(
    () => studentsQuery.data?.items ?? [],
    [studentsQuery.data?.items]
  )
  const classes = React.useMemo(
    () => classesQuery.data ?? [],
    [classesQuery.data]
  )

  const effectiveUserId =
    students.some((s) => s.id === selectedUserId)
      ? selectedUserId
      : (students[0]?.id ?? "")

  const effectiveClassId =
    classes.some((c) => c.id === selectedClassId)
      ? selectedClassId
      : (classes[0]?.id ?? "")

  const handleModeChange = (nextMode: "trial" | "duration" | "lifetime") => {
    setMode(nextMode)
    if (nextMode === "trial") setDays("7")
    if (nextMode === "duration") setDays("30")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (scope === "student" && !effectiveUserId) {
      toast.error("Vui lòng chọn học viên cần cấp PRO.")
      return
    }
    if (scope === "class" && !effectiveClassId) {
      toast.error("Vui lòng chọn lớp học cần cấp PRO.")
      return
    }

    const numericDays = Math.max(1, Number(days) || 7)

    try {
      const targetId = scope === "class" ? "bulk" : effectiveUserId
      const res = await grantMutation.mutateAsync({
        userId: targetId,
        payload: {
          mode,
          ...(mode === "trial" ? { trialDays: numericDays } : {}),
          ...(mode === "duration" ? { durationDays: numericDays } : {}),
          ...(scope === "class" ? { classId: effectiveClassId } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
        },
      })
      toast.success(
        `Đã cấp gói PRO thành công cho ${res.grantedCount} tài khoản.`
      )
      setNote("")
      onOpenChange(false)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể cấp gói PRO."))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-md bg-[var(--brand-brass-light)] text-[var(--brand-brass)]">
              <IconCrown size={18} aria-hidden />
            </div>
            <DialogTitle className="font-heading text-lg font-semibold">
              Cấp gói PRO hoặc Dùng thử
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs">
            Cấp quyền truy cập PRO dùng thử, theo số ngày hoặc trọn đời cho một
            học viên hoặc toàn bộ lớp học.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
          {/* Scope toggle */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              size="sm"
              variant={scope === "student" ? "default" : "outline"}
              onClick={() => setScope("student")}
            >
              <IconUser data-icon="inline-start" aria-hidden />
              <span>Theo học viên</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={scope === "class" ? "default" : "outline"}
              onClick={() => setScope("class")}
            >
              <IconSchool data-icon="inline-start" aria-hidden />
              <span>Theo lớp học</span>
            </Button>
          </div>

          {scope === "student" ? (
            <div className="flex flex-col gap-2">
              <Input
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Lọc học viên theo tên hoặc email…"
                aria-label="Lọc học viên"
                className="h-8 text-xs"
              />
              <Select value={effectiveUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger className="w-full text-xs" aria-label="Chọn học viên">
                  <SelectValue placeholder="Chọn học viên" />
                </SelectTrigger>
                <SelectContent>
                  {students.map((stu) => (
                    <SelectItem key={stu.id} value={stu.id}>
                      {stu.fullName} ({stu.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-foreground">
                Chọn lớp học
              </label>
              <Select value={effectiveClassId} onValueChange={setSelectedClassId}>
                <SelectTrigger className="w-full text-xs" aria-label="Chọn lớp học">
                  <SelectValue placeholder="Chọn lớp học" />
                </SelectTrigger>
                <SelectContent>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name} ({cls.code}) · {cls.studentsCount} học viên
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Mode & Days */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-foreground">
                Hình thức cấp
              </label>
              <Select
                value={mode}
                onValueChange={(v) =>
                  handleModeChange(v as "trial" | "duration" | "lifetime")
                }
              >
                <SelectTrigger className="w-full text-xs" aria-label="Hình thức cấp">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="trial">Dùng thử PRO</SelectItem>
                  <SelectItem value="duration">Cấp PRO theo ngày</SelectItem>
                  <SelectItem value="lifetime">Cấp PRO trọn đời</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {mode !== "lifetime" && (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="grant-pro-days"
                  className="text-xs font-medium text-foreground"
                >
                  {mode === "trial" ? "Số ngày dùng thử" : "Số ngày PRO"}
                </label>
                <Input
                  id="grant-pro-days"
                  type="number"
                  min={1}
                  max={mode === "trial" ? 365 : 3650}
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  className="font-mono text-xs tabular-nums"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="grant-pro-note"
              className="text-xs font-medium text-foreground"
            >
              Ghi chú nội bộ (tuỳ chọn)
            </label>
            <Textarea
              id="grant-pro-note"
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Học viên lớp IELTS 6.5 khóa K12…"
              className="text-xs"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" size="sm" disabled={grantMutation.isPending}>
              {grantMutation.isPending ? "Đang xử lý…" : "Xác nhận cấp gói"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
