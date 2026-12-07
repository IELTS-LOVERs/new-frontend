"use client"

import { useState } from "react"
import { useParams } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import { IconMicrophone, IconRefresh, IconSchool, IconSettings } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { AssignDialog } from "@/components/shared/assign-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { StudentProgressSheet } from "@/features/analytics/components/student-progress-sheet"
import { StudentFoundationSpreadsheet } from "@/features/students/components/student-foundation-spreadsheet"
import { formatApiError } from "@/lib/api/error-messages"
import { formatBand } from "@/lib/format"
import { AddStudentsDialog } from "./_components/add-students-dialog"
import { ClassAnalyticsTab } from "./_components/class-analytics-tab"
import { ClassAssignmentsTab } from "./_components/class-assignments-tab"
import { ClassMetadataDialog, formatClassScheduleSummary } from "./_components/class-metadata-dialog"
import { ClassSpeakingDialog } from "./_components/class-speaking-dialog"
import { ClassDetailHeader } from "./_components/class-detail-header"
import { ClassRosterTable } from "./_components/class-roster-table"
import { RemoveStudentDialog } from "./_components/remove-student-dialog"
import { useClassDetailState } from "./_components/use-class-detail-state"
import { buildClassInviteText } from "./class-detail-helpers"

const SKILL_BANDS: Array<{ key: "listening" | "reading" | "writing"; label: string }> = [
  { key: "listening", label: "Listening" },
  { key: "reading", label: "Reading" },
  { key: "writing", label: "Writing" },
]

export default function ClassDetailPage() {
  const params = useParams<{ classId: string }>()
  const classId = params.classId
  const [tab, setTab] = useQueryState("tab", parseAsString.withDefault("students"))
  const s = useClassDetailState(classId)
  const [openDialog, setOpenDialog] = useState<"settings" | "speaking" | null>(null)

  if (s.classQuery.isLoading) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-56 rounded-md" />
          <Skeleton className="h-8 w-80 rounded-md" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
        <Skeleton className="h-72 w-full rounded-lg" />
      </div>
    )
  }

  if (s.classQuery.isError || !s.klass) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <WorkspaceHeader
          breadcrumbs={[
            { label: "Lớp học", href: "/teacher/classes" },
            { label: "Chi tiết lớp" },
          ]}
          title="Chi tiết lớp học"
        />
        <EmptyState
          icon={IconSchool}
          title="Không thể tải thông tin lớp học"
          description={formatApiError(
            s.classQuery.error,
            "Lớp học không tồn tại hoặc bạn không có quyền truy cập."
          )}
          action={
            <Button variant="outline" size="sm" onClick={() => s.classQuery.refetch()}>
              <IconRefresh data-icon="inline-start" aria-hidden />
              Thử lại
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5">
      <ClassDetailHeader
        klass={s.klass}
        readOnly={s.isGrader}
        onCopyCode={() => s.copy(s.klass!.code, `Đã sao chép mã lớp ${s.klass!.code}`)}
        onExportCsv={s.handleExportCSV}
        onCopyInvite={() => {
          const origin = typeof window !== "undefined" ? window.location.origin : ""
          s.copy(
            buildClassInviteText(s.klass!.name, s.klass!.code, origin),
            "Đã sao chép lời mời tham gia lớp"
          )
        }}
        onOpenAddStudents={() => s.setAddOpen(true)}
        onOpenAssignClass={() => {
          s.setAssignTarget(undefined)
          s.setAssignOpen(true)
        }}
      />

      <section className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <p className="text-sm tabular-nums text-muted-foreground">
          {s.klass.level ? `${s.klass.level} · ` : ""}Mục tiêu Band {formatBand(s.klass.targetBand)}
          {(() => {
            const scheduleText = formatClassScheduleSummary(s.klass.schedule)
            return scheduleText ? ` · ${scheduleText}` : ""
          })()}
        </p>
        {!s.isGrader && (
          <div className="flex flex-wrap gap-1.5">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpenDialog("settings")}><IconSettings aria-hidden /> Cài đặt lớp</Button>
            <Button type="button" variant="outline" size="sm" disabled={!s.roster.length} onClick={() => setOpenDialog("speaking")}><IconMicrophone aria-hidden /> Ghi nhận điểm Speaking</Button>
          </div>
        )}
      </section>

      <dl className="grid grid-cols-2 overflow-hidden rounded-lg border sm:grid-cols-3 xl:flex xl:divide-x">
        {[
          { key: "students", label: "Sĩ số", value: s.roster.length },
          ...SKILL_BANDS.map((skill) => ({ key: skill.key, label: skill.label, value: formatBand(s.average[skill.key]) })),
          ...(s.analyticsQuery.data?.speakingAverage != null ? [{ key: "speaking", label: "Speaking", value: formatBand(s.analyticsQuery.data.speakingAverage) }] : []),
          { key: "overall", label: "Band trung bình tổng", value: formatBand(s.average.overall) },
        ].map((metric) => (
          <div key={metric.key} className="min-w-0 grow border-b px-3 py-2.5 xl:border-b-0">
            <dt className="text-xs font-medium text-muted-foreground">{metric.label}</dt>
            <dd className="text-2xl font-semibold tracking-[-0.03em] tabular-nums">{metric.value}</dd>
          </div>
        ))}
      </dl>

      {!s.isGrader && openDialog === "settings" && <ClassMetadataDialog klass={s.klass} onClose={() => setOpenDialog(null)} />}
      {!s.isGrader && openDialog === "speaking" && <ClassSpeakingDialog klass={s.klass} onClose={() => setOpenDialog(null)} />}

      <Tabs
        value={s.isGrader && (tab === "assignments" || tab === "tracking") ? "students" : tab}
        onValueChange={(v) => setTab(v)}
        className="flex flex-col gap-4"
      >
        <TabsList className="h-auto w-fit max-w-full flex-wrap">
          <TabsTrigger value="students" className="text-xs tabular-nums">
            Học sinh ({s.roster.length})
          </TabsTrigger>
          {!s.isGrader && (
            <TabsTrigger value="assignments" className="text-xs tabular-nums">
              Bài tập ({s.assignments.length})
            </TabsTrigger>
          )}
          {!s.isGrader && (
            <TabsTrigger value="tracking" className="text-xs">
              Bảng điểm
            </TabsTrigger>
          )}
          <TabsTrigger value="analytics" className="text-xs">
            Thống kê lớp
          </TabsTrigger>
        </TabsList>

        <TabsContent value="students">
          <ClassRosterTable
            roster={s.roster}
            readOnly={s.isGrader}
            onOpenAddStudents={() => s.setAddOpen(true)}
            onSelectStudent={s.setProgressStudent}
            onAssignStudent={(studentId) => {
              s.setAssignTarget(studentId)
              s.setAssignOpen(true)
            }}
            onRequestRemove={s.setRemoveTarget}
          />
        </TabsContent>

        {!s.isGrader && (
          <TabsContent value="assignments">
            <ClassAssignmentsTab
              assignments={s.assignments}
              isLoading={s.assignmentsQuery.isLoading}
              onOpenAssign={() => s.setAssignOpen(true)}
            />
          </TabsContent>
        )}

        {!s.isGrader && (
          <TabsContent value="tracking">
            <StudentFoundationSpreadsheet
              students={(s.klass.students ?? []).map((st) => ({
                id: st.id,
                fullName: st.fullName,
                email: st.email,
                phone: st.phone ?? null,
                parentPhone: st.parentPhone ?? null,
                classLevelLabel: st.classLevelLabel ?? null,
                targetBand: st.targetBand ?? null,
                examDate: st.examDate ?? null,
                daysToExam: st.daysToExam ?? null,
                isExamWithinTwoMonths: st.isExamWithinTwoMonths ?? false,
                tuitionFee: st.tuitionFee ?? null,
                academicNotes: st.academicNotes ?? null,
                milestoneTests: st.milestoneTests ?? [],
              }))}
              emptyMessage="Lớp chưa có học sinh để hiển thị bảng điểm mốc."
            />
          </TabsContent>
        )}

        <TabsContent value="analytics">
          <ClassAnalyticsTab
            isLoading={s.analyticsQuery.isLoading}
            skillItems={s.skillItems}
            bandDistributionData={s.bandDistributionData}
            targetDonutData={s.targetDonutData}
            targetAchievement={s.targetAchievement}
            ranking={s.ranking}
          />
        </TabsContent>
      </Tabs>

      {!s.isGrader && (
        <>
          <AddStudentsDialog open={s.addOpen} onOpenChange={s.setAddOpen} classId={classId} />

          <AssignDialog
            open={s.assignOpen}
            onOpenChange={s.setAssignOpen}
            initialClassId={classId}
            initialStudentId={s.assignTarget}
          />
        </>
      )}

      <StudentProgressSheet
        student={s.progressStudent}
        onClose={() => s.setProgressStudent(null)}
      />

      {!s.isGrader && (
        <RemoveStudentDialog
          target={s.removeTarget}
          isPending={s.removeMutation.isPending}
          onClose={() => s.setRemoveTarget(null)}
          onConfirm={s.handleConfirmRemove}
        />
      )}
    </div>
  )
}
