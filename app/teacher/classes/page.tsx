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
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatCard } from "@/components/shared/stat-card"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ApiError } from "@/lib/api/client"
import type { ClassSummary } from "@/lib/api/types"
import { useClassesQuery, useDeleteClassMutation } from "@/hooks/use-classes"
import { computeClassListStats, filterClasses } from "./class-list-helpers"
import { ClassListMobileCards } from "./_components/class-list-mobile-cards"
import { ClassListTable } from "./_components/class-list-table"
import { CreateClassDialog } from "./_components/create-class-dialog"
import {
  DeleteClassBlockedDialog,
  DeleteClassDialog,
} from "./_components/delete-class-dialogs"
import { EditClassDialog } from "./_components/edit-class-dialog"

export default function TeacherClassesPage() {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [copiedCode, setCopiedCode] = React.useState<string | null>(null)
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  // Data sources
  const classesQuery = useClassesQuery()

  // Dialog states
  const [action, setAction] = useQueryState("action", parseAsString.withDefault(""))
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)
  const lastHandledActionRef = React.useRef("")

  React.useEffect(() => {
    if (action !== "create") {
      lastHandledActionRef.current = ""
      return
    }
    if (lastHandledActionRef.current === "create") return
    lastHandledActionRef.current = "create"
    setIsCreateOpen(true)
    void setAction(null, { history: "replace" })
  }, [action, setAction])

  const [editingClass, setEditingClass] = React.useState<ClassSummary | null>(null)
  const [deletingClass, setDeletingClass] = React.useState<ClassSummary | null>(null)
  const [deleteBlocked, setDeleteBlocked] = React.useState<ClassSummary | null>(null)
  const deleteMutation = useDeleteClassMutation()

  const classes: ClassSummary[] = classesQuery.data ?? []
  const isLoading = classesQuery.isLoading
  const isError = classesQuery.isError

  // Copy code to clipboard with visual feedback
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

  // Delete class handler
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
      } else if (err instanceof ApiError) {
        toast.error(err.message)
      } else {
        toast.error("Không thể xóa lớp học. Vui lòng thử lại.")
      }
    }
  }

  const { totalClasses, totalStudents, totalAssignments, avgStudentsPerClass } =
    computeClassListStats(classes)
  const filteredClasses = filterClasses(classes, searchQuery)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Lớp học" },
        ]}
        title="Quản lý Lớp học"
        description="Quản lý danh sách lớp, chia sẻ mã mời học sinh và theo dõi kết quả đào tạo"
        actions={
          <Button
            variant="default"
            size="sm"
            className="gap-2 font-semibold"
            onClick={() => setIsCreateOpen(true)}
          >
            <IconPlus size={16} />
            <span>Tạo lớp học mới</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {isLoading ? (
          <>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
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
        <div className="relative flex-1 max-w-md">
          <IconSearch
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên lớp, mã mời hoặc mô tả..."
            className="h-9 pl-9 pr-8 text-xs bg-card"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
              aria-label="Xóa tìm kiếm"
            >
              ✕
            </button>
          )}
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          Hiển thị{" "}
          <span className="font-semibold text-foreground">{filteredClasses.length}</span> /{" "}
          {classes.length} lớp học
        </p>
      </div>

      {isLoading ? (
        <>
          <Card className="border-border hidden md:block overflow-hidden p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </Card>
          <div className="space-y-3 md:hidden">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="border-border p-4 space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-9 w-full" />
              </Card>
            ))}
          </div>
        </>
      ) : isError ? (
        <EmptyState
          icon={IconSchool}
          title="Không thể tải danh sách lớp học"
          description={
            classesQuery.error instanceof ApiError
              ? classesQuery.error.message
              : "Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại."
          }
          action={
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => classesQuery.refetch()}
            >
              <IconRefresh size={15} />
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
              : "Tạo lớp đầu tiên để mời học sinh."
          }
          action={
            searchQuery ? (
              <Button variant="outline" size="sm" onClick={() => setSearchQuery("")}>
                Xóa tìm kiếm
              </Button>
            ) : (
              <Button
                variant="default"
                size="sm"
                onClick={() => setIsCreateOpen(true)}
                className="gap-2 font-semibold"
              >
                <IconPlus size={15} />
                <span>Tạo lớp học mới</span>
              </Button>
            )
          }
        />
      ) : (
        <>
          <ClassListTable
            classes={filteredClasses}
            copiedCode={copiedCode}
            onCopyCode={copyCode}
            onEdit={setEditingClass}
            onDelete={setDeletingClass}
          />
          <ClassListMobileCards
            classes={filteredClasses}
            copiedCode={copiedCode}
            onCopyCode={copyCode}
            onEdit={setEditingClass}
            onDelete={setDeletingClass}
          />
        </>
      )}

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
    </div>
  )
}
