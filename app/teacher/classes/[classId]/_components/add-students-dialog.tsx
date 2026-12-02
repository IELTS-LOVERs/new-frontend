"use client"

import * as React from "react"
import { IconCheck, IconMail, IconSearch, IconUserPlus, IconUsers } from "@tabler/icons-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { useBatchAddStudentsMutation } from "@/hooks/use-classes"
import { useRegisteredStudentsQuery } from "@/hooks/use-students"
import { formatApiError } from "@/lib/api/error-messages"
import { cn } from "@/lib/utils"

export interface AddStudentsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  classId: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function parseEmailList(raw: string): { valid: string[]; invalid: string[] } {
  const tokens = raw
    .split(/[\s,;]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
  const unique = Array.from(new Set(tokens))
  const valid: string[] = []
  const invalid: string[] = []
  for (const token of unique) {
    if (EMAIL_PATTERN.test(token)) valid.push(token)
    else invalid.push(token)
  }
  return { valid, invalid }
}

function AddStudentsDialogBody({
  classId,
  onClose,
}: {
  classId: string
  onClose: () => void
}) {
  const [tab, setTab] = React.useState<"picker" | "email">("picker")
  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [unassignedOnly, setUnassignedOnly] = React.useState(false)
  const [page, setPage] = React.useState(1)
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(() => new Set())
  const [bulkEmails, setBulkEmails] = React.useState("")
  const [notFoundList, setNotFoundList] = React.useState<string[]>([])

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchInput.trim()
      if (next !== debouncedSearch) {
        setDebouncedSearch(next)
        setPage(1)
      }
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput, debouncedSearch])

  const studentsQuery = useRegisteredStudentsQuery({
    forClassPicker: true,
    excludeClassId: classId,
    status: "active",
    unassigned: unassignedOnly || undefined,
    search: debouncedSearch || undefined,
    page,
    limit: 25,
  })
  const batchAddMutation = useBatchAddStudentsMutation(classId)

  const students = studentsQuery.data?.items ?? []
  const meta = studentsQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1
  const totalCount = meta?.total ?? students.length

  const visibleIds = students.map((s) => s.id)
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id))
  const someVisibleSelected =
    !allVisibleSelected && visibleIds.some((id) => selectedIds.has(id))

  const toggleStudent = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allVisibleSelected) {
        for (const id of visibleIds) next.delete(id)
      } else {
        for (const id of visibleIds) next.add(id)
      }
      return next
    })
  }

  const parsedEmails = React.useMemo(() => parseEmailList(bulkEmails), [bulkEmails])

  const handleSubmitPicker = async () => {
    if (selectedIds.size === 0) return
    try {
      const res = await batchAddMutation.mutateAsync({
        studentIds: Array.from(selectedIds),
      })
      const parts = [`Đã thêm ${res.addedCount} học sinh vào lớp`]
      if (res.alreadyEnrolledCount > 0) {
        parts.push(`${res.alreadyEnrolledCount} bạn đã có trong lớp`)
      }
      toast.success(parts.join(" · "))
      onClose()
    } catch (err) {
      toast.error(formatApiError(err, "Không thể thêm học sinh. Vui lòng thử lại."))
    }
  }

  const handleSubmitEmails = async (e: React.FormEvent) => {
    e.preventDefault()
    if (parsedEmails.valid.length === 0) {
      toast.error("Vui lòng nhập ít nhất một email hợp lệ.")
      return
    }
    if (parsedEmails.invalid.length > 0) {
      toast.error(`Email không đúng định dạng: ${parsedEmails.invalid.slice(0, 3).join(", ")}`)
      return
    }

    setNotFoundList([])
    try {
      const res = await batchAddMutation.mutateAsync({
        emails: parsedEmails.valid,
      })
      if (res.notFoundEmails.length > 0) {
        setNotFoundList(res.notFoundEmails)
        if (res.addedCount > 0) {
          toast.success(
            `Đã thêm ${res.addedCount} học sinh · ${res.notFoundEmails.length} email chưa có tài khoản.`
          )
        } else {
          toast.error("Không tìm thấy tài khoản học sinh nào khớp với danh sách email.")
        }
        return
      }
      const parts = [`Đã thêm ${res.addedCount} học sinh vào lớp`]
      if (res.alreadyEnrolledCount > 0) {
        parts.push(`${res.alreadyEnrolledCount} email đã có trong lớp`)
      }
      toast.success(parts.join(" · "))
      onClose()
    } catch (err) {
      toast.error(formatApiError(err, "Không thể thêm học sinh. Vui lòng thử lại."))
    }
  }

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => setTab(next as "picker" | "email")}
      className="flex flex-col gap-3"
    >
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="picker" className="gap-1.5 text-xs">
          <IconUsers size={14} aria-hidden />
          <span>Chọn từ danh sách</span>
        </TabsTrigger>
        <TabsTrigger value="email" className="gap-1.5 text-xs">
          <IconMail size={14} aria-hidden />
          <span>Nhập Email</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="picker" className="m-0 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <IconSearch
              size={14}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm theo tên, email hoặc số điện thoại..."
              className="h-9 pl-8 text-xs"
              aria-label="Tìm kiếm học sinh để thêm vào lớp"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={unassignedOnly}
            onClick={() => {
              setUnassignedOnly((v) => !v)
              setPage(1)
            }}
            className={cn(
              "h-9 text-xs",
              unassignedOnly &&
                "border-primary/40 bg-primary-soft text-primary hover:bg-primary-soft/80"
            )}
          >
            Chưa có lớp
          </Button>
        </div>

        <div className="flex items-center justify-between rounded-md border border-border bg-subtle px-3 py-2 text-xs">
          <label className="flex cursor-pointer items-center gap-2 font-medium text-foreground">
            <Checkbox
              checked={
                allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false
              }
              onCheckedChange={toggleAllVisible}
              disabled={students.length === 0}
              aria-label="Chọn tất cả học sinh đang hiển thị"
            />
            <span>Chọn tất cả trang này</span>
          </label>
          <span className="font-mono text-muted-foreground tabular-nums">
            Đã chọn {selectedIds.size} · {totalCount} học sinh
          </span>
        </div>

        <div className="max-h-72 overflow-y-auto rounded-lg border border-border bg-surface">
          {studentsQuery.isLoading ? (
            <div className="flex flex-col gap-2 p-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-11 w-full rounded-md" />
              ))}
            </div>
          ) : studentsQuery.isError ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              <p className="mb-2">Không tải được danh sách học sinh.</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => studentsQuery.refetch()}
              >
                Thử lại
              </Button>
            </div>
          ) : students.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              {debouncedSearch || unassignedOnly
                ? "Không có học sinh nào phù hợp với bộ lọc (hoặc tất cả đã ở trong lớp này)."
                : "Tất cả học sinh hoạt động đã tham gia lớp này."}
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {students.map((student) => {
                const checked = selectedIds.has(student.id)
                return (
                  <li key={student.id}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors hover:bg-muted/40",
                        checked && "bg-primary-soft/45"
                      )}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleStudent(student.id)}
                        aria-label={`Chọn ${student.fullName}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-foreground">
                            {student.fullName}
                          </span>
                          {student.classLevelLabel && (
                            <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                              {student.classLevelLabel}
                            </Badge>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                          <span className="truncate font-mono">{student.email}</span>
                          {student.phone && (
                            <span className="font-mono tabular-nums">· {student.phone}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                        {student.classes.length === 0 ? (
                          <Badge variant="warning" className="text-[10px]">
                            Chưa vào lớp
                          </Badge>
                        ) : (
                          student.classes.slice(0, 2).map((cls) => (
                            <Badge key={cls.id} variant="neutral" className="text-[10px]">
                              {cls.name}
                            </Badge>
                          ))
                        )}
                      </div>
                    </label>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-mono tabular-nums">
              Trang {page}/{totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Trước
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Sau
              </Button>
            </div>
          </div>
        )}

        <DialogFooter className="mt-1">
          <Button type="button" variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button
            type="button"
            variant="default"
            disabled={selectedIds.size === 0 || batchAddMutation.isPending}
            onClick={handleSubmitPicker}
            className="gap-1.5"
          >
            <IconCheck size={14} aria-hidden />
            <span>
              {batchAddMutation.isPending
                ? "Đang thêm..."
                : selectedIds.size > 0
                  ? `Thêm ${selectedIds.size} học sinh`
                  : "Chọn học sinh để thêm"}
            </span>
          </Button>
        </DialogFooter>
      </TabsContent>

      <TabsContent value="email" className="m-0">
        <form onSubmit={handleSubmitEmails} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="bulk-student-emails">
              Danh sách email học sinh (mỗi dòng hoặc cách bằng dấu phẩy)
            </Label>
            <Textarea
              id="bulk-student-emails"
              rows={5}
              value={bulkEmails}
              onChange={(e) => {
                setBulkEmails(e.target.value)
                if (notFoundList.length > 0) setNotFoundList([])
              }}
              placeholder={"hocvien1@example.com\nhocvien2@example.com"}
              className="font-mono text-xs"
            />
            <p className="text-[11px] text-muted-foreground tabular-nums">
              Nhận diện {parsedEmails.valid.length} email hợp lệ
              {parsedEmails.invalid.length > 0 && (
                <span className="text-[var(--error-text)]">
                  {" "}
                  · {parsedEmails.invalid.length} chưa đúng định dạng
                </span>
              )}
              .
            </p>
          </div>

          {notFoundList.length > 0 && (
            <div className="rounded-md border border-[var(--error-border)] bg-[var(--error-bg)] px-3 py-2 text-xs text-[var(--error-text)]">
              <p className="font-semibold">
                {notFoundList.length} email chưa đăng ký tài khoản học sinh:
              </p>
              <p className="mt-0.5 font-mono text-[11px] break-all">
                {notFoundList.join(", ")}
              </p>
            </div>
          )}

          <DialogFooter className="mt-1">
            <Button type="button" variant="outline" onClick={onClose}>
              Huỷ
            </Button>
            <Button
              type="submit"
              variant="default"
              disabled={parsedEmails.valid.length === 0 || batchAddMutation.isPending}
              className="gap-1.5"
            >
              <IconUserPlus size={14} aria-hidden />
              <span>
                {batchAddMutation.isPending
                  ? "Đang thêm..."
                  : `Thêm (${parsedEmails.valid.length})`}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </TabsContent>
    </Tabs>
  )
}

export function AddStudentsDialog({
  open,
  onOpenChange,
  classId,
}: AddStudentsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Thêm học sinh vào lớp</DialogTitle>
          <DialogDescription>
            Chọn trực tiếp nhiều học sinh từ danh sách đã đăng ký hoặc dán danh sách email.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <AddStudentsDialogBody classId={classId} onClose={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  )
}
