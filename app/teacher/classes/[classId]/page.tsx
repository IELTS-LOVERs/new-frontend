"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import { IconChartBar, IconRefresh, IconSchool, IconUser } from "@tabler/icons-react"
import { toast } from "sonner"
import { AssignDialog } from "@/components/shared/assign-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { StatCard } from "@/components/shared/stat-card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { StudentProgressSheet } from "@/features/analytics/components/student-progress-sheet"
import { useClassAnalyticsQuery } from "@/hooks/use-analytics"
import { useTeacherAssignmentsQuery } from "@/hooks/use-assignments"
import { useClassDetailQuery, useRemoveStudentMutation } from "@/hooks/use-classes"
import { ApiError } from "@/lib/api/client"
import type { ClassRosterStudent } from "@/lib/api/types"
import { formatBand } from "@/lib/format"
import {
  buildClassCsvContent,
  buildClassInviteText,
  computeBandDistribution,
  computeTargetAchievement,
  sortRosterByOverall,
} from "./class-detail-helpers"
import { AddStudentsDialog } from "./_components/add-students-dialog"
import { ClassAnalyticsTab } from "./_components/class-analytics-tab"
import { ClassAssignmentsTab } from "./_components/class-assignments-tab"
import { ClassDetailHeader } from "./_components/class-detail-header"
import { ClassRosterTable } from "./_components/class-roster-table"
import { RemoveStudentDialog } from "./_components/remove-student-dialog"

const SKILL_BANDS: Array<{ key: "listening" | "reading" | "writing"; label: string }> = [
  { key: "listening", label: "Listening" },
  { key: "reading", label: "Reading" },
  { key: "writing", label: "Writing" },
]

export default function ClassDetailPage() {
  const params = useParams<{ classId: string }>()
  const classId = params.classId
  const [tab, setTab] = useQueryState("tab", parseAsString.withDefault("students"))

  // ── Data sources ──────────────────────────────────────────────────────────
  const classQuery = useClassDetailQuery(classId)
  const analyticsQuery = useClassAnalyticsQuery(classId)
  // G3: không có stats tiến độ trong GET /assignments → tab Bài tập ẩn cột tiến độ
  const assignmentsQuery = useTeacherAssignmentsQuery({ classId })

  const klass = classQuery.data

  // Merge roster + analytics
  const roster: ClassRosterStudent[] = React.useMemo(() => {
    const students = classQuery.data?.students ?? []
    const analyticsStudents = analyticsQuery.data?.students ?? []
    const byId = new Map(analyticsStudents.map((s) => [s.student.id, s]))
    return students.map((s) => {
      const stats = byId.get(s.id)
      return {
        id: s.id,
        fullName: s.fullName,
        email: s.email,
        targetBand: s.targetBand ?? null,
        attemptsCount: stats?.attempts ?? 0,
        listening: stats?.listening ?? null,
        reading: stats?.reading ?? null,
        writing: stats?.writing ?? null,
        overall: stats?.overall ?? null,
      }
    })
  }, [classQuery.data, analyticsQuery.data])

  const analytics = {
    classId: analyticsQuery.data?.classId ?? classId,
    className: analyticsQuery.data?.className ?? klass?.name ?? "",
    studentsCount: analyticsQuery.data?.studentsCount ?? roster.length,
    average: analyticsQuery.data?.average ?? {},
    needSupport: analyticsQuery.data?.needSupport ?? [],
  }

  const assignments = assignmentsQuery.data?.items ?? []

  const isLoading = classQuery.isLoading
  const isError = classQuery.isError

  // ── UI state ──────────────────────────────────────────────────────────────
  const [addOpen, setAddOpen] = React.useState(false)
  const [assignOpen, setAssignOpen] = React.useState(false)
  const [assignTarget, setAssignTarget] = React.useState<string | undefined>(undefined)
  const [progressStudent, setProgressStudent] = React.useState<ClassRosterStudent | null>(null)
  const [removeTarget, setRemoveTarget] = React.useState<ClassRosterStudent | null>(null)

  const removeMutation = useRemoveStudentMutation(classId)

  const copy = (text: string, message: string) => {
    const writeText = navigator.clipboard?.writeText
    if (!writeText) {
      toast.error("Trình duyệt không hỗ trợ sao chép tự động.")
      return
    }
    void Promise.resolve(writeText.call(navigator.clipboard, text)).then(
      () => {
        toast.success(message)
      },
      (err: unknown) => {
        console.warn("Failed to copy text to clipboard:", err)
        toast.error("Không thể sao chép. Vui lòng thử lại.")
      }
    )
  }

  // CSV Export logic (client-side từ data đã có)
  const handleExportCSV = () => {
    if (!klass) return
    const csvContent = buildClassCsvContent(roster)
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.setAttribute("href", url)
    link.setAttribute(
      "download",
      `bang-diem-${klass.name.toLowerCase().replace(/\s+/g, "-")}.csv`
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success("Đã xuất bảng điểm lớp học ra file CSV!")
  }

  const ranking = sortRosterByOverall(roster)

  // Radar data for average class skill strengths
  const radarData = [
    { label: "Listening", value: analytics.average.listening ?? 0, max: 9 },
    { label: "Reading", value: analytics.average.reading ?? 0, max: 9 },
    { label: "Writing", value: analytics.average.writing ?? 0, max: 9 },
    { label: "Overall", value: analytics.average.overall ?? 0, max: 9 },
  ]

  // Distribution by band brackets (loại bỏ học sinh chưa có điểm Overall)
  const bandDistributionData = computeBandDistribution(roster)

  // Target achievement stats (chỉ tính học sinh đã có điểm Overall)
  const targetAchievement = computeTargetAchievement(roster)
  const targetDonutData = [
    { label: "Đạt mục tiêu", value: targetAchievement.achieved, colorVar: "var(--primary)" },
    { label: "Dưới mục tiêu", value: targetAchievement.below, colorVar: "var(--muted)" },
  ]

  const handleConfirmRemove = async () => {
    if (!removeTarget) return
    try {
      await removeMutation.mutateAsync(removeTarget.id)
      toast.success(`Đã xoá ${removeTarget.fullName} khỏi lớp`)
      setRemoveTarget(null)
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message)
      } else {
        toast.error("Không thể xoá học sinh. Vui lòng thử lại.")
      }
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-8 w-96" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    )
  }

  if (isError || !klass) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          breadcrumbs={[
            { label: "Lớp học", href: "/teacher/classes" },
            { label: "Chi tiết lớp" },
          ]}
          title="Chi tiết lớp học"
        />
        <EmptyState
          icon={IconSchool}
          title="Không thể tải thông tin lớp học"
          description={
            classQuery.error instanceof ApiError
              ? classQuery.error.message
              : "Lớp học không tồn tại hoặc bạn không có quyền truy cập."
          }
          action={
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => classQuery.refetch()}
            >
              <IconRefresh size={15} />
              Thử lại
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <ClassDetailHeader
        klass={klass}
        onCopyCode={() => copy(klass.code, `Đã sao chép mã lớp ${klass.code}`)}
        onExportCsv={handleExportCSV}
        onCopyInvite={() => {
          const origin = typeof window !== "undefined" ? window.location.origin : ""
          copy(
            buildClassInviteText(klass.name, klass.code, origin),
            "Đã sao chép lời mời tham gia lớp"
          )
        }}
        onOpenAddStudents={() => setAddOpen(true)}
        onOpenAssignClass={() => {
          setAssignTarget(undefined)
          setAssignOpen(true)
        }}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        <StatCard label="Sĩ số" value={roster.length} icon={IconUser} hint="Học sinh trong lớp" />
        {SKILL_BANDS.slice(0, 2).map((s) => (
          <StatCard
            key={s.key}
            label={s.label}
            value={formatBand(analytics.average[s.key])}
            icon={IconChartBar}
            hint="Band trung bình"
          />
        ))}
        <StatCard
          label="Overall TB"
          value={formatBand(analytics.average.overall)}
          icon={IconSchool}
          accent
          hint="Điểm trung bình cả lớp"
        />
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v)} className="space-y-4">
        <TabsList className="bg-muted/50 p-1">
          <TabsTrigger value="students" className="text-xs">
            Học sinh ({roster.length})
          </TabsTrigger>
          <TabsTrigger value="assignments" className="text-xs">
            Bài tập ({assignments.length})
          </TabsTrigger>
          <TabsTrigger value="analytics" className="text-xs">
            Thống kê lớp
          </TabsTrigger>
        </TabsList>

        <TabsContent value="students">
          <ClassRosterTable
            roster={roster}
            onOpenAddStudents={() => setAddOpen(true)}
            onSelectStudent={setProgressStudent}
            onAssignStudent={(studentId) => {
              setAssignTarget(studentId)
              setAssignOpen(true)
            }}
            onRequestRemove={setRemoveTarget}
          />
        </TabsContent>

        <TabsContent value="assignments" className="space-y-3">
          <ClassAssignmentsTab
            assignments={assignments}
            isLoading={assignmentsQuery.isLoading}
            onOpenAssign={() => setAssignOpen(true)}
          />
        </TabsContent>

        {/* Tab Analytics: Contextual Class Analytics */}
        <TabsContent value="analytics" className="space-y-6">
          <ClassAnalyticsTab
            isLoading={analyticsQuery.isLoading}
            radarData={radarData}
            bandDistributionData={bandDistributionData}
            targetDonutData={targetDonutData}
            targetAchievement={targetAchievement}
            ranking={ranking}
          />
        </TabsContent>
      </Tabs>

      <AddStudentsDialog open={addOpen} onOpenChange={setAddOpen} classId={classId} />

      <AssignDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        initialClassId={classId}
        initialStudentId={assignTarget}
      />

      {/* Sheet Tiến độ cá nhân học sinh: Radial, Area, Radar Charts */}
      <StudentProgressSheet
        student={progressStudent}
        onClose={() => setProgressStudent(null)}
      />

      <RemoveStudentDialog
        target={removeTarget}
        isPending={removeMutation.isPending}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
      />
    </div>
  )
}
