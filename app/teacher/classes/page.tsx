"use client"

import * as React from "react"
import { parseAsString, useQueryState } from "nuqs"
import {
  IconChecklist,
  IconPlus,
  IconRefresh,
  IconSchool,
  IconSearch,
  IconUsers,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { AssignDialog } from "@/components/shared/assign-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { StatCard } from "@/components/shared/stat-card"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { useClassesQuery, useDeleteClassMutation } from "@/hooks/use-classes"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import { isGraderModeUser } from "@/lib/api/grading"
import type { ClassSummary } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"
import { ClassListMobileCards } from "./_components/class-list-mobile-cards"
import { ClassListTable } from "./_components/class-list-table"
import { CreateClassDialog } from "./_components/create-class-dialog"
import {
  DeleteClassBlockedDialog,
  DeleteClassDialog,
} from "./_components/delete-class-dialogs"
import { EditClassDialog } from "./_components/edit-class-dialog"
import { computeClassListStats, filterClasses } from "./class-list-helpers"

export default function TeacherClassesPage() {
  const user = useAuthStore((s) => s.user)
  const isGrader = isGraderModeUser(user)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [copiedCode, setCopiedCode] = React.useState<string | null>(null)
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  const classesQuery = useClassesQuery()

  const [action, setAction] = useQueryState("action", parseAsString.withDefault(""))
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)
  const lastHandledActionRef = React.useRef("")

  React.useEffect(() => {
    if (isGrader || action !== "create") {
      lastHandledActionRef.current = ""
      return
    }
    if (lastHandledActionRef.current === "create") return
    lastHandledActionRef.current = "create"
    setIsCreateOpen(true)
    void setAction(null, { history: "replace" })
  }, [action, isGrader, setAction])

  const [assigningClassId, setAssigningClassId] = React.useState<string | null>(null)
  const [editingClass, setEditingClass] = React.useState<ClassSummary | null>(null)
  const [deletingClass, setDeletingClass] = React.useState<ClassSummary | null>(null)
  const [deleteBlocked, setDeleteBlocked] = React.useState<ClassSummary | null>(null)
  const deleteMutation = useDeleteClassMutation()

  const classes: ClassSummary[] = classesQuery.data ?? []
  const isLoading = classesQuery.isLoading
  const isError = classesQuery.isError

  const copyCode = (classCode: string) => {
    const writeText = navigator.clipboard?.writeText
    if (!writeText) {
      toast.error("Trình duyệt không hỗ trợ sao chép tự động.")
      return
    }
    void Promise.resolve(writeText.call(navigator.clipboard, classCode)).then(
      () => {
        setCopiedCode(classCode)
        toast.success(`Đã sao chép mã lớp ${classCode} vào clipboard!`)
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
        copyTimerRef.current = setTimeout(() => {
          setCopiedCode((prev) => (prev === classCode ? null : prev))
        }, 2000)
      },
      (err: unknown) => {
        console.warn("Failed to copy class code:", err)
        toast.error("Không thể sao chép mã lớp. Vui lòng thử lại.")
      }
    )
  }

  const handleConfirmDelete = async () => {
    if (!deletingClass) return
    try {
      await deleteMutation.mutateAsync(deletingClass.id)
      toast.success(`Đã xóa lớp học "${deletingClass.name}"`)
      setDeletingClass(null)
    } catch (err) {
      if (err instanceof ApiError && err.code === "CLASS_HAS_ACTIVE_ASSIGNMENTS") {
        setDeleteBlocked(deletingClass)
        setDeletingClass(null)
      } else {
        toast.error(formatApiError(err, "Không thể xóa lớp học. Vui lòng thử lại."))
      }
    }
  }

  const { totalClasses, totalStudents, totalAssignments, avgStudentsPerClass } =
    computeClassListStats(classes)
  const filteredClasses = filterClasses(classes, searchQuery)

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Lớp học" },
        ]}
        title={isGrader ? "Lớp học được phân công" : "Quản lý Lớp học"}
        description={
          isGrader
            ? "Xem danh sách lớp và tiến độ học viên trong phạm vi phân công chấm bài."
            : "Quản lý danh sách lớp, chia sẻ mã mời học sinh và theo dõi kết quả đào tạo"
        }
        actions={
          !isGrader ? (
            <Button
              variant="default"
              size="sm"
              className="font-semibold"
              onClick={() => setIsCreateOpen(true)}
            >
              <IconPlus data-icon="inline-start" aria-hidden />
              <span>Tạo lớp học mới</span>
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {isLoading ? (
          <>
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </>
        ) : (
          <>
            <StatCard
              label="Tổng số lớp học"
              value={totalClasses}
              hint="Đang hoạt động trong kỳ"
              icon={IconSchool}
              accent
            />
            <StatCard
              label="Tổng học sinh"
              value={totalStudents}
              hint={`Trung bình ${avgStudentsPerClass} học sinh / lớp`}
              icon={IconUsers}
            />
            <StatCard
              label="Đợt giao bài tập"
              value={totalAssignments}
              hint="Trên tất cả các lớp học"
              icon={IconChecklist}
            />
          </>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <InputGroup className="max-w-md flex-1 bg-surface">
          <InputGroupAddon align="inline-start">
            <IconSearch size={15} className="text-muted-foreground" aria-hidden />
          </InputGroupAddon>
          <InputGroupInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên lớp, mã mời hoặc mô tả..."
            className="text-xs"
          />
          {searchQuery && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                onClick={() => setSearchQuery("")}
                aria-label="Xóa tìm kiếm"
              >
                ✕
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <p className="font-mono text-xs text-muted-foreground tabular-nums">
          Hiển thị{" "}
          <span className="font-semibold text-foreground">{filteredClasses.length}</span> /{" "}
          {classes.length} lớp học
        </p>
      </div>

      {isLoading ? (
        <>
          <div className="hidden flex-col gap-3 rounded-lg border border-border bg-surface p-4 md:flex">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-md" />
            ))}
          </div>
          <div className="flex flex-col gap-3 md:hidden">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="flex flex-col gap-3">
                  <Skeleton className="h-10 w-full rounded-md" />
                  <Skeleton className="h-8 w-full rounded-md" />
                  <Skeleton className="h-9 w-full rounded-md" />
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      ) : isError ? (
        <EmptyState
          icon={IconSchool}
          title="Không thể tải danh sách lớp học"
          description={formatApiError(
            classesQuery.error,
            "Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại."
          )}
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => classesQuery.refetch()}
            >
              <IconRefresh data-icon="inline-start" aria-hidden />
              Thử lại
            </Button>
          }
        />
      ) : filteredClasses.length === 0 ? (
        <EmptyState
          icon={IconSchool}
          title={searchQuery ? "Không tìm thấy lớp học" : "Chưa có lớp học nào"}
          description={
            searchQuery
              ? `Không tìm thấy lớp học nào khớp với từ khóa "${searchQuery}".`
              : isGrader
                ? "Chưa có lớp học nào được phân công cho bạn."
                : "Tạo lớp đầu tiên để mời học sinh."
          }
          action={
            searchQuery ? (
              <Button variant="outline" size="sm" onClick={() => setSearchQuery("")}>
                Xóa tìm kiếm
              </Button>
            ) : !isGrader ? (
              <Button
                variant="default"
                size="sm"
                onClick={() => setIsCreateOpen(true)}
                className="font-semibold"
              >
                <IconPlus data-icon="inline-start" aria-hidden />
                <span>Tạo lớp học mới</span>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <ClassListTable
            classes={filteredClasses}
            copiedCode={copiedCode}
            onCopyCode={copyCode}
            onAssign={(cls) => setAssigningClassId(cls.id)}
            onEdit={setEditingClass}
            onDelete={setDeletingClass}
            readOnly={isGrader}
          />
          <ClassListMobileCards
            classes={filteredClasses}
            copiedCode={copiedCode}
            onCopyCode={copyCode}
            onAssign={(cls) => setAssigningClassId(cls.id)}
            onEdit={setEditingClass}
            onDelete={setDeletingClass}
            readOnly={isGrader}
          />
        </>
      )}

      {!isGrader && (
        <>
          <AssignDialog
            open={assigningClassId !== null}
            onOpenChange={(open) => {
              if (!open) setAssigningClassId(null)
            }}
            initialClassId={assigningClassId ?? undefined}
          />

          <CreateClassDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />

          <EditClassDialog editingClass={editingClass} onClose={() => setEditingClass(null)} />

          <DeleteClassDialog
            deletingClass={deletingClass}
            isPending={deleteMutation.isPending}
            onClose={() => setDeletingClass(null)}
            onConfirm={handleConfirmDelete}
          />

          <DeleteClassBlockedDialog
            deleteBlocked={deleteBlocked}
            onClose={() => setDeleteBlocked(null)}
          />
        </>
      )}
    </div>
  )
}
