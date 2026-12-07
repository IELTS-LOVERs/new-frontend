"use client"

import * as React from "react"
import Link from "next/link"
import { Target } from "kubai-icons-react"
import {
  IconCheck,
  IconRefresh,
  IconSearch,
  IconSend,
  IconUsers,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { ErrorBoundaryCard } from "@/components/shared/error-boundary-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useCreatePlacementInvitationsMutation,
  usePlacementExamsQuery,
  useTeacherPlacementInvitationsQuery,
  useUpdatePlacementInvitationMutation,
} from "@/features/placement/hooks/use-placement"
import { useClassesQuery } from "@/hooks/use-classes"
import { useRegisteredStudentsQuery } from "@/hooks/use-students"
import { formatApiError } from "@/lib/api/error-messages"
import type { PlacementInvitationStatus, TeacherPlacementInvitationItem } from "@/lib/api/types"
import { formatBand, formatDateShort } from "@/lib/format"

const INVITATION_STATUS_OPTIONS: Array<{ value: "all" | PlacementInvitationStatus; label: string }> = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "assigned", label: "Chưa làm" },
  { value: "in_progress", label: "Đang làm" },
  { value: "completed", label: "Đã hoàn thành" },
  { value: "revoked", label: "Đã thu hồi" },
]

function renderInvitationStatusBadge(inv: TeacherPlacementInvitationItem) {
  if (inv.status === "assigned") {
    return <Badge variant="secondary">Chưa làm</Badge>
  }
  if (inv.status === "in_progress") {
    return <Badge variant="categoryBlue">Đang làm</Badge>
  }
  if (inv.status === "revoked") {
    return <Badge variant="destructive">Đã thu hồi</Badge>
  }
  const hasWriting = inv.student?.entranceScores?.writing != null
  if (!hasWriting) {
    return <Badge variant="warning">Đã nộp L/R (Chờ chấm W)</Badge>
  }
  return <Badge variant="success">Đã hoàn tất đủ điểm</Badge>
}

export default function TeacherPlacementPage() {
  const [selectedExamIdState, setSelectedExamIdState] = React.useState("")
  const [targetClassId, setTargetClassId] = React.useState("__none__")
  const [showScoreAfterSubmit, setShowScoreAfterSubmit] = React.useState(true)
  const [note, setNote] = React.useState("")
  const [studentSearch, setStudentSearch] = React.useState("")
  const [onlyUnassignedStudents, setOnlyUnassignedStudents] = React.useState(false)
  const [selectedStudentIds, setSelectedStudentIds] = React.useState<string[]>([])

  const [invSearch, setInvSearch] = React.useState("")
  const [invStatus, setInvStatus] = React.useState<"all" | PlacementInvitationStatus>("all")
  const [invClassId, setInvClassId] = React.useState("all")

  const examsQuery = usePlacementExamsQuery()
  const classesQuery = useClassesQuery()
  const studentsQuery = useRegisteredStudentsQuery({
    status: "active",
    search: studentSearch.trim() || undefined,
    unassigned: onlyUnassignedStudents || undefined,
    limit: 50,
  })
  const invitationsQuery = useTeacherPlacementInvitationsQuery({
    status: invStatus === "all" ? undefined : invStatus,
    classId: invClassId === "all" ? undefined : invClassId,
    search: invSearch.trim() || undefined,
    limit: 50,
  })

  const createMutation = useCreatePlacementInvitationsMutation()
  const updateMutation = useUpdatePlacementInvitationMutation()

  const placementExams = React.useMemo(() => examsQuery.data ?? [], [examsQuery.data])
  const selectedExamId = selectedExamIdState || placementExams[0]?.id || ""
  const classes = classesQuery.data ?? []
  const students = studentsQuery.data?.items ?? []
  const invitations = invitationsQuery.data?.items ?? []

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedExamId) {
      toast.error("Vui lòng chọn đề kiểm tra đầu vào")
      return
    }
    if (selectedStudentIds.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 học viên")
      return
    }

    try {
      const res = await createMutation.mutateAsync({
        studentIds: selectedStudentIds,
        examId: selectedExamId,
        targetClassId: targetClassId === "__none__" ? null : targetClassId,
        showScoreAfterSubmit,
        note: note.trim() ? note.trim() : null,
      })
      toast.success(
        `Đã cấp quyền cho ${res.created} học viên${res.skipped > 0 ? ` (bỏ qua ${res.skipped} học viên đã có lượt active)` : ""}`
      )
      setSelectedStudentIds([])
      setNote("")
    } catch (err) {
      toast.error("Không thể cấp quyền làm Test đầu vào", {
        description: formatApiError(err, "Vui lòng thử lại."),
      })
    }
  }

  const handleAction = async (id: string, action: "revoke" | "reopen") => {
    try {
      await updateMutation.mutateAsync({ id, payload: { action } })
      toast.success(action === "revoke" ? "Đã thu hồi lượt làm bài" : "Đã mở lại lượt làm bài")
    } catch (err) {
      toast.error("Không thể cập nhật trạng thái", {
        description: formatApiError(err, "Vui lòng thử lại."),
      })
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-16">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/teacher" },
          { label: "Test đầu vào" },
        ]}
        title="Quản lý & Chỉ định Test đầu vào"
        description="Cấp quyền làm bài kiểm tra đầu vào cho từng học viên, tự động thêm vào lớp đích và đồng bộ điểm đầu vào L/R/W/S."
      />

      {/* Section 1: Assign Placement Test */}
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border/80 pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <IconUsers className="size-4 text-primary" aria-hidden />
            <span>Chỉ định học viên làm Test đầu vào</span>
          </CardTitle>
          <CardDescription>
            Chỉ học viên được cấp quyền mới thấy và truy cập được trang Test đầu vào. Nếu chọn lớp đích, học viên sẽ tự động được thêm vào lớp.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          {examsQuery.isLoading ? (
            <Skeleton className="h-56 w-full rounded-lg" />
          ) : examsQuery.isError ? (
            <ErrorBoundaryCard
              error={examsQuery.error}
              onRetry={() => void examsQuery.refetch()}
              title="Không tải được danh sách đề kiểm tra đầu vào"
              homeHref="/teacher"
              homeLabel="Về tổng quan"
            />
          ) : placementExams.length === 0 ? (
            <Empty className="border border-dashed border-border bg-surface/60 px-6 py-12">
              <EmptyHeader>
                <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
                  <Target size={22} aria-hidden />
                </EmptyMedia>
                <EmptyTitle className="font-heading text-base font-semibold text-foreground">
                  Chưa có đề kiểm tra đầu vào nào
                </EmptyTitle>
                <EmptyDescription>
                  Vui lòng tạo đề thi Mock và đặt mục đích (purpose) là Kiểm tra đầu vào trước khi cấp quyền cho học viên.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button size="sm" asChild>
                  <Link href="/teacher/exams/new">Tạo đề thi mới</Link>
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <form onSubmit={handleAssignSubmit} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="placement-exam-select">Đề kiểm tra đầu vào</Label>
                  <Select value={selectedExamId} onValueChange={setSelectedExamIdState}>
                    <SelectTrigger id="placement-exam-select" className="w-full">
                      <SelectValue placeholder="Chọn đề kiểm tra đầu vào" />
                    </SelectTrigger>
                    <SelectContent>
                      {placementExams.map((exam) => (
                        <SelectItem key={exam.id} value={exam.id}>
                          {exam.title} ({exam.durationMinutes} phút)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="placement-class-select">Lớp đích (tùy chọn)</Label>
                  <Select value={targetClassId} onValueChange={setTargetClassId}>
                    <SelectTrigger id="placement-class-select" className="w-full">
                      <SelectValue placeholder="Không gán lớp" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Không gán lớp</SelectItem>
                      {classes.map((cls) => (
                        <SelectItem key={cls.id} value={cls.id}>
                          {cls.name} ({cls.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="placement-note">Ghi chú (tùy chọn)</Label>
                  <Input
                    id="placement-note"
                    maxLength={300}
                    placeholder="Ghi chú cho học viên hoặc giáo vụ..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  id="placement-show-score"
                  checked={showScoreAfterSubmit}
                  onCheckedChange={(checked) => setShowScoreAfterSubmit(Boolean(checked))}
                />
                <Label htmlFor="placement-show-score" className="cursor-pointer text-sm font-normal">
                  Hiển thị kết quả & phân tích cho học viên ngay sau khi nộp bài
                </Label>
              </div>

              <div className="space-y-3 rounded-lg border border-border bg-bg-subtle/35 p-3.5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1 sm:max-w-sm">
                    <IconSearch
                      className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                    <Input
                      aria-label="Tìm học viên"
                      placeholder="Tìm học viên theo tên hoặc email..."
                      className="pl-8"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={onlyUnassignedStudents ? "default" : "outline"}
                      onClick={() => setOnlyUnassignedStudents((v) => !v)}
                    >
                      Chưa xếp lớp
                    </Button>
                    {selectedStudentIds.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedStudentIds([])}
                      >
                        Bỏ chọn ({selectedStudentIds.length})
                      </Button>
                    )}
                  </div>
                </div>

                {studentsQuery.isLoading ? (
                  <Skeleton className="h-32 w-full rounded-md" />
                ) : studentsQuery.isError ? (
                  <ErrorBoundaryCard
                    error={studentsQuery.error}
                    onRetry={() => void studentsQuery.refetch()}
                    title="Không tải được danh sách học viên"
                    homeHref="/teacher"
                    homeLabel="Về tổng quan"
                  />
                ) : students.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    Không tìm thấy học viên phù hợp.
                  </p>
                ) : (
                  <ul className="grid max-h-60 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                    {students.map((student) => {
                      const checked = selectedStudentIds.includes(student.id)
                      return (
                        <li key={student.id}>
                          <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border bg-surface p-2.5 text-xs transition-colors hover:bg-item-hover">
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleStudent(student.id)}
                              aria-label={`Chọn học viên ${student.fullName}`}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-medium text-foreground">
                                {student.fullName}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {student.email}
                              </p>
                            </div>
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground tabular-nums">
                  Đã chọn {selectedStudentIds.length} học viên
                </span>
                <Button type="submit" disabled={createMutation.isPending}>
                  <IconSend data-icon="inline-start" aria-hidden />
                  <span>
                    {createMutation.isPending
                      ? "Đang cấp quyền..."
                      : "Cấp quyền làm Test đầu vào"}
                  </span>
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Section 2: Tracking table */}
      <Card className="border-border bg-surface">
        <CardHeader className="border-b border-border/80 pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold">
                Danh sách theo dõi Test đầu vào
              </CardTitle>
              <CardDescription>
                Trạng thái làm bài và điểm L/R/W/S đã đồng bộ vào bảng điểm lớp.
              </CardDescription>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <IconSearch
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                aria-label="Lọc danh sách theo dõi"
                placeholder="Tìm theo tên, email, SĐT..."
                className="pl-8"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
              />
            </div>

            <Select
              value={invStatus}
              onValueChange={(v) => setInvStatus(v as "all" | PlacementInvitationStatus)}
            >
              <SelectTrigger aria-label="Lọc trạng thái" className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INVITATION_STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={invClassId} onValueChange={setInvClassId}>
              <SelectTrigger aria-label="Lọc theo lớp" className="w-full sm:w-48">
                <SelectValue placeholder="Tất cả lớp" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả lớp</SelectItem>
                {classes.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {invitationsQuery.isLoading ? (
            <Skeleton className="h-52 w-full rounded-lg" />
          ) : invitationsQuery.isError ? (
            <ErrorBoundaryCard
              error={invitationsQuery.error}
              onRetry={() => void invitationsQuery.refetch()}
              title="Không tải được danh sách theo dõi"
              homeHref="/teacher"
              homeLabel="Về tổng quan"
            />
          ) : invitations.length === 0 ? (
            <Empty className="border border-dashed border-border bg-surface/60 px-6 py-12">
              <EmptyHeader>
                <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
                  <Target size={22} aria-hidden />
                </EmptyMedia>
                <EmptyTitle className="font-heading text-base font-semibold text-foreground">
                  Chưa có lượt chỉ định Test đầu vào nào
                </EmptyTitle>
                <EmptyDescription>
                  Chọn học viên và bấm &quot;Cấp quyền làm Test đầu vào&quot; ở biểu mẫu phía trên để bắt đầu.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Bảng theo dõi Test đầu vào"
              className="overflow-x-auto rounded-lg border border-border"
            >
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead className="border-b border-border bg-bg-subtle text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3.5 py-2.5">Học viên</th>
                    <th className="px-3.5 py-2.5">Đề & Lớp đích</th>
                    <th className="px-3.5 py-2.5">Trạng thái</th>
                    <th className="px-3.5 py-2.5 text-center">L</th>
                    <th className="px-3.5 py-2.5 text-center">R</th>
                    <th className="px-3.5 py-2.5 text-center">W</th>
                    <th className="px-3.5 py-2.5 text-center">S</th>
                    <th className="px-3.5 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-surface">
                  {invitations.map((inv) => {
                    const scores = inv.student?.entranceScores
                    return (
                      <tr key={inv.id} className="hover:bg-item-hover">
                        <td className="px-3.5 py-3">
                          <div className="font-medium text-foreground">
                            {inv.student?.fullName ?? "Học viên"}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {inv.student?.email}
                          </div>
                          {(inv.student?.classLevelLabel || inv.student?.parentPhone) && (
                            <div className="mt-0.5 text-[11px] text-text-secondary tabular-nums">
                              {inv.student?.classLevelLabel ? `${inv.student.classLevelLabel}` : ""}
                              {inv.student?.classLevelLabel && inv.student?.parentPhone ? " · " : ""}
                              {inv.student?.parentPhone ? `PH: ${inv.student.parentPhone}` : ""}
                            </div>
                          )}
                        </td>
                        <td className="px-3.5 py-3">
                          <div className="font-medium text-foreground">
                            {inv.exam?.title ?? "Đề đầu vào"}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {inv.targetClass ? `Lớp ${inv.targetClass.name}` : "Chưa gắn lớp"} ·{" "}
                            {formatDateShort(inv.createdAt)}
                          </div>
                        </td>
                        <td className="px-3.5 py-3">{renderInvitationStatusBadge(inv)}</td>
                        <td className="px-3.5 py-3 text-center font-semibold tabular-nums">
                          {formatBand(scores?.listening)}
                        </td>
                        <td className="px-3.5 py-3 text-center font-semibold tabular-nums">
                          {formatBand(scores?.reading)}
                        </td>
                        <td className="px-3.5 py-3 text-center font-semibold tabular-nums">
                          {formatBand(scores?.writing)}
                        </td>
                        <td className="px-3.5 py-3 text-center font-semibold tabular-nums">
                          {formatBand(scores?.speaking)}
                        </td>
                        <td className="px-3.5 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {inv.attemptId && (
                              <Button variant="ghost" size="sm" asChild>
                                <Link href={`/teacher/placement/results/${inv.attemptId}`}>
                                  <IconCheck data-icon="inline-start" aria-hidden />
                                  <span>Kết quả</span>
                                </Link>
                              </Button>
                            )}
                            {(inv.status === "assigned" || inv.status === "in_progress") && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={updateMutation.isPending}
                                onClick={() => void handleAction(inv.id, "revoke")}
                              >
                                Thu hồi
                              </Button>
                            )}
                            {(inv.status === "completed" || inv.status === "revoked") && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={updateMutation.isPending}
                                onClick={() => void handleAction(inv.id, "reopen")}
                              >
                                <IconRefresh data-icon="inline-start" aria-hidden />
                                <span>Cho phép làm lại</span>
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
