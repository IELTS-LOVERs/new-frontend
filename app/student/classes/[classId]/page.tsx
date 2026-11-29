"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import { toast } from "sonner"
import {
  IconBook,
  IconChevronLeft,
  IconCircleCheck,
  IconClockHour4,
  IconLogout,
  IconSchool,
  IconUsers,
} from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { EmptyState } from "@/components/shared/empty-state"
import { StartExamDialog, type StartExamDialogTarget } from "@/components/shared/start-exam-dialog"
import { StatCard } from "@/components/shared/stat-card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useMyAssignmentsQuery } from "@/hooks/use-assignments"
import { useClassDetailQuery, useLeaveClassMutation } from "@/hooks/use-classes"
import { formatApiError } from "@/lib/api/error-messages"
import type { ClassDetail, MyAssignment } from "@/lib/api/types"
import { useAuthStore } from "@/stores/auth.store"
import { ClassAssignmentsTab } from "./_components/class-assignments-tab"
import { ClassLeaveDialog } from "./_components/class-leave-dialog"
import { ClassMembersTab } from "./_components/class-members-tab"
import { ClassSummaryBanner } from "./_components/class-summary-banner"

export default function StudentClassDetailPage() {
  const { classId } = useParams<{ classId: string }>()
  const classQuery = useClassDetailQuery(classId)
  const assignmentsQuery = useMyAssignmentsQuery({ classId })

  if (classQuery.isLoading || assignmentsQuery.isLoading) {
    return (
      <div className="mx-auto flex max-w-6xl flex-col gap-5">
        <Skeleton className="h-10 w-72 rounded-md" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-lg" />)}
        </div>
        <Skeleton className="h-28 w-full rounded-lg" />
        <Skeleton className="h-80 w-full rounded-lg" />
      </div>
    )
  }

  const error = classQuery.isError || assignmentsQuery.isError ? (classQuery.error ?? assignmentsQuery.error) : null

  if (error || !classQuery.data) {
    return (
      <div className="mx-auto flex max-w-6xl flex-col gap-5">
        <WorkspaceHeader breadcrumbs={[{ label: "Tổng quan", href: "/student" }, { label: "Lớp học", href: "/student/classes" }, { label: "Chi tiết lớp" }]} title="Chi tiết lớp học" />
        <EmptyState
          icon={IconSchool}
          title="Không tải được lớp học"
          description={formatApiError(error, "Không tải được thông tin lớp học.")}
          action={
            <div className="flex items-center gap-2">
              <Button variant="default" size="sm" onClick={() => { void classQuery.refetch(); void assignmentsQuery.refetch() }}>Thử lại</Button>
              <Button variant="outline" size="sm" asChild><Link href="/student/classes">Về danh sách lớp</Link></Button>
            </div>
          }
        />
      </div>
    )
  }

  return <ClassDetailView classDetail={classQuery.data} classAssignments={assignmentsQuery.data ?? []} />
}

function ClassDetailView({ classDetail, classAssignments }: { classDetail: ClassDetail; classAssignments: MyAssignment[] }) {
  const { user } = useAuthStore()
  const router = useRouter()
  const [tab, setTab] = useQueryState("tab", parseAsString.withDefault("assignments"))
  const [filterStatus, setFilterStatus] = useQueryState("status", parseAsString.withDefault("all"))
  const activeTab = tab === "members" ? "members" : "assignments"
  const [copiedCode, setCopiedCode] = React.useState(false)
  const [isLeaveOpen, setIsLeaveOpen] = React.useState(false)
  const [startTarget, setStartTarget] = React.useState<StartExamDialogTarget | null>(null)
  const leaveMutation = useLeaveClassMutation(classDetail.id)

  const handleLeaveClass = async () => {
    try {
      await leaveMutation.mutateAsync()
      toast.success("Đã rời lớp học", { description: `Bạn không còn là thành viên của lớp "${classDetail.name}".` })
      setIsLeaveOpen(false)
      router.push("/student/classes")
    } catch (err) {
      toast.error("Rời lớp thất bại", { description: formatApiError(err, "Không thể rời lớp. Thử lại sau.") })
    }
  }

  const copyCode = () => {
    navigator.clipboard?.writeText(classDetail.code)
    setCopiedCode(true)
    toast.success(`Đã sao chép mã lớp "${classDetail.code}"!`)
    setTimeout(() => setCopiedCode(false), 2000)
  }

  const completedCount = classAssignments.filter((a) => a.submissionStatus === "submitted").length
  const inProgressCount = classAssignments.filter((a) => a.submissionStatus === "in_progress").length
  const notStartedCount = classAssignments.filter((a) => a.submissionStatus === "not_started").length
  const expiredCount = classAssignments.filter((a) => a.submissionStatus === "expired").length
  const totalCount = classAssignments.length
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
  const filteredAssignments = classAssignments.filter((a) => (filterStatus === "all" ? true : a.submissionStatus === filterStatus))

  const filterOptions = [
    { id: "all", label: "Tất cả" },
    { id: "not_started", label: `Cần làm (${notStartedCount})` },
    { id: "in_progress", label: `Đang làm (${inProgressCount})` },
    { id: "submitted", label: `Đã nộp (${completedCount})` },
    { id: "expired", label: `Quá hạn (${expiredCount})` },
  ]

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      <WorkspaceHeader
        breadcrumbs={[{ label: "Tổng quan", href: "/student" }, { label: "Lớp học", href: "/student/classes" }, { label: classDetail.name }]}
        title={classDetail.name}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/student/classes">
                <IconChevronLeft data-icon="inline-start" aria-hidden />
                <span>Danh sách lớp</span>
              </Link>
            </Button>
            <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setIsLeaveOpen(true)}>
              <IconLogout data-icon="inline-start" aria-hidden />
              <span>Rời lớp</span>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Tổng số bài tập" value={totalCount} hint="Đã được giao cho lớp" icon={IconBook} />
        <StatCard label="Đã hoàn thành" value={`${completedCount}/${totalCount}`} hint={`${progressPct}% tỷ lệ hoàn thành`} accent icon={IconCircleCheck} />
        <StatCard label="Bài đang làm dở" value={inProgressCount} hint="Cần tiếp tục hoàn thiện" icon={IconClockHour4} />
        <StatCard label="Sĩ số lớp" value={`${classDetail.studentsCount} bạn`} hint="Cùng luyện tập" icon={IconUsers} />
      </div>

      <ClassSummaryBanner
        classDetail={classDetail}
        completedCount={completedCount}
        pendingCount={notStartedCount + inProgressCount}
        progressPct={progressPct}
        copiedCode={copiedCode}
        onCopyCode={copyCode}
      />

      <Tabs value={activeTab} onValueChange={(v) => void setTab(v)} className="gap-4">
        <div className="flex flex-col justify-between gap-3 border-b border-border pb-2 sm:flex-row sm:items-center">
          <TabsList>
            <TabsTrigger value="assignments" className="gap-1.5 text-xs tabular-nums">
              <IconBook className="size-3.5" aria-hidden />
              <span>Bài tập & Đề thi ({classAssignments.length})</span>
            </TabsTrigger>
            <TabsTrigger value="members" className="gap-1.5 text-xs tabular-nums">
              <IconUsers className="size-3.5" aria-hidden />
              <span>Thành viên ({classDetail.students.length})</span>
            </TabsTrigger>
          </TabsList>

          {activeTab === "assignments" && (
            <ToggleGroup
              type="multiple"
              variant="outline"
              size="sm"
              spacing={1}
              value={[filterStatus]}
              onValueChange={(vals) => {
                const next = vals.find((v) => v !== filterStatus)
                if (next) void setFilterStatus(next)
              }}
              aria-label="Lọc trạng thái bài tập"
              className="flex-wrap"
            >
              {filterOptions.map((f) => (
                <ToggleGroupItem key={f.id} value={f.id} className="text-xs tabular-nums">
                  {f.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
        </div>

        <TabsContent value="assignments" className="m-0">
          <ClassAssignmentsTab assignments={filteredAssignments} onOpenStartDialog={(assignment) => setStartTarget({ kind: "assignment", assignment })} />
        </TabsContent>
        <TabsContent value="members" className="m-0">
          <ClassMembersTab students={classDetail.students} currentUserId={user?.id} />
        </TabsContent>
      </Tabs>

      <StartExamDialog open={Boolean(startTarget)} onOpenChange={(open) => { if (!open) setStartTarget(null) }} target={startTarget} />
      <ClassLeaveDialog open={isLeaveOpen} onOpenChange={setIsLeaveOpen} classNameLabel={classDetail.name} classCode={classDetail.code} isPending={leaveMutation.isPending} onConfirm={() => void handleLeaveClass()} />
    </div>
  )
}
