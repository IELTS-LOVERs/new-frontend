"use client"

import * as React from "react"
import { parseAsString, useQueryState } from "nuqs"
import { toast } from "sonner"
import {
  IconBook,
  IconPlus,
  IconSchool,
  IconSearch,
  IconUser,
} from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { EmptyState } from "@/components/shared/empty-state"
import { JoinClassDialog } from "@/components/shared/join-class-dialog"
import { StatCard } from "@/components/shared/stat-card"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { useClassesQuery } from "@/hooks/use-classes"
import { formatApiError } from "@/lib/api/error-messages"
import { ClassesMobileList } from "./_components/classes-mobile-list"
import { ClassesTable, type ClassListItem } from "./_components/classes-table"

export default function StudentClassesPage() {
  const classesQuery = useClassesQuery()
  const [searchQuery, setSearchQuery] = useQueryState(
    "q",
    parseAsString.withDefault("")
  )
  const [isJoinOpen, setIsJoinOpen] = React.useState(false)
  const [copiedCode, setCopiedCode] = React.useState<string | null>(null)

  const items = React.useMemo<ClassListItem[]>(() => {
    const classes = classesQuery.data ?? []
    return classes.map((cls) => ({
      ...cls,
      teacherName: cls.teacher?.fullName ?? null,
      totalAssignments: cls.assignmentsTotal ?? null,
      completedAssignments: cls.assignmentsSubmitted ?? null,
    }))
  }, [classesQuery.data])

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code)
    setCopiedCode(code)
    toast.success(`Đã sao chép mã lớp "${code}" vào clipboard!`)
    setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? null : prev))
    }, 2000)
  }

  const filteredClasses = items.filter((c) => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return true
    return (
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      (c.teacherName ?? "").toLowerCase().includes(q)
    )
  })

  const totalAssignments = items.reduce(
    (sum, c) => sum + (c.totalAssignments ?? 0),
    0
  )
  const completedAssignments = items.reduce(
    (sum, c) => sum + (c.completedAssignments ?? 0),
    0
  )
  const pendingAssignments = totalAssignments - completedAssignments
  const teacherCount = new Set(items.map((c) => c.teacherName).filter(Boolean)).size

  const header = (
    <WorkspaceHeader
      breadcrumbs={[
        { label: "Tổng quan", href: "/student" },
        { label: "Lớp học" },
      ]}
      title="Lớp học của tôi"
      description="Theo dõi các lớp học đang tham gia, tiến độ bài tập và giáo viên phụ trách"
      actions={
        <Button
          variant="default"
          size="sm"
          onClick={() => setIsJoinOpen(true)}
        >
          <IconPlus data-icon="inline-start" aria-hidden />
          <span>Tham gia lớp học</span>
        </Button>
      }
    />
  )

  if (classesQuery.isLoading) {
    return (
      <div className="mx-auto flex max-w-6xl flex-col gap-5">
        {header}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-9 w-full max-w-sm rounded-md" />
        <Skeleton className="h-72 w-full rounded-lg" />
      </div>
    )
  }

  if (classesQuery.isError) {
    return (
      <div className="mx-auto flex max-w-6xl flex-col gap-5">
        {header}
        <EmptyState
          icon={IconSchool}
          title="Không tải được danh sách lớp"
          description={formatApiError(
            classesQuery.error,
            "Không tải được danh sách lớp học."
          )}
          action={
            <Button
              variant="default"
              size="sm"
              onClick={() => void classesQuery.refetch()}
            >
              Thử lại
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      {header}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Lớp đang tham gia"
          value={items.length}
          hint="Đang học trong kỳ"
          icon={IconSchool}
          accent
        />
        <StatCard
          label="Bài tập cần làm"
          value={pendingAssignments}
          hint={`${completedAssignments}/${totalAssignments} bài đã hoàn thành`}
          icon={IconBook}
        />
        <StatCard
          label="Giáo viên phụ trách"
          value={teacherCount}
          hint="Đồng hành giảng dạy & chấm thi"
          icon={IconUser}
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <InputGroup className="max-w-sm flex-1">
          <InputGroupAddon align="inline-start">
            <IconSearch aria-hidden />
          </InputGroupAddon>
          <InputGroupInput
            value={searchQuery}
            onChange={(e) => void setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên lớp, mã lớp hoặc giáo viên…"
          />
        </InputGroup>
        <p className="text-xs text-muted-foreground tabular-nums">
          Hiển thị{" "}
          <span className="font-mono font-semibold text-foreground">
            {filteredClasses.length}
          </span>{" "}
          lớp học
        </p>
      </div>

      {filteredClasses.length === 0 ? (
        <EmptyState
          icon={IconSchool}
          title="Không tìm thấy lớp học"
          description={
            searchQuery
              ? `Không có lớp học nào khớp với từ khóa "${searchQuery}".`
              : "Bạn chưa tham gia lớp học nào. Hãy nhập mã 6 ký tự do giáo viên cung cấp để bắt đầu."
          }
          action={
            <Button
              variant="default"
              size="sm"
              onClick={() => setIsJoinOpen(true)}
            >
              <IconPlus data-icon="inline-start" aria-hidden />
              <span>Tham gia lớp ngay</span>
            </Button>
          }
        />
      ) : (
        <>
          <ClassesTable
            items={filteredClasses}
            copiedCode={copiedCode}
            onCopyCode={copyCode}
          />
          <ClassesMobileList items={filteredClasses} onCopyCode={copyCode} />
        </>
      )}

      <JoinClassDialog open={isJoinOpen} onOpenChange={setIsJoinOpen} />
    </div>
  )
}
