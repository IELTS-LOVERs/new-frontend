"use client"

import { TableSkeleton } from "@/components/shared/query-states"

import * as React from "react"
import Link from "next/link"
import {
  IconAlertTriangle,
  IconChartBar,
  IconCheck,
  IconCopy,
  IconCrown,
  IconDots,
  IconLock,
  IconLockOpen,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconUser,
  IconUserPlus,
  IconUsers,
  IconX,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { PageHeader } from "@/components/shared/page-header"
import { StatCard } from "@/components/shared/stat-card"
import { EmptyState } from "@/components/shared/empty-state"
import { UserAvatar } from "@/components/shared/user-avatar"
import {
  DeleteUserAlertDialog,
  RejectUserDialog,
  StudentWarningsDialog,
  type LifecycleTargetUser,
} from "@/components/shared/user-lifecycle-dialogs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { formatDateShort } from "@/lib/format"
import { ApiError } from "@/lib/api/client"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { AccountTier, UserStatus } from "@/lib/api/types"
import { useClassesQuery } from "@/hooks/use-classes"
import {
  useAddStudentsToClassMutation,
  useApproveUserMutation,
  useRegisteredStudentsQuery,
  useUpdateStudentStatusMutation,
  useUpdateUserTierMutation,
} from "@/hooks/use-students"

const PAGE_SIZE = 20

const STUDENT_STATUS_LABEL: Record<UserStatus, string> = {
  pending: "Chờ duyệt",
  active: "Hoạt động",
  inactive: "Ngừng hoạt động",
  suspended: "Đã khoá",
  rejected: "Từ chối",
}

function copyToClipboard(text: string, message: string) {
  navigator.clipboard?.writeText(text)
  toast.success(message)
}


/**
 * Danh sách học sinh đã tự đăng ký trên web.
 *
 * Giáo viên dùng trang này để duyệt tài khoản chờ, phân hạng Free/Premium,
 * gửi cảnh cáo, khoá/xoá hoặc thêm nhanh học viên vào lớp của mình.
 */
export default function TeacherStudentsPage() {
  const [searchInput, setSearchInput] = React.useState("")
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<"all" | UserStatus>("all")
  const [tierFilter, setTierFilter] = React.useState<"all" | AccountTier>("all")
  const [unassignedOnly, setUnassignedOnly] = React.useState(false)
  const [page, setPage] = React.useState(1)
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [targetClassId, setTargetClassId] = React.useState("")

  const [rejectTarget, setRejectTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [warningsTarget, setWarningsTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LifecycleTargetUser | null>(null)

  // Gõ tìm kiếm → chờ 300ms rồi mới gọi API và quay về trang 1.
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
      setSelected(new Set())
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const studentsQuery = useRegisteredStudentsQuery({
    status: statusFilter !== "all" ? statusFilter : undefined,
    accountTier:
      ENABLE_PREMIUM_TIERS && tierFilter !== "all" ? tierFilter : undefined,
    search: search || undefined,
    unassigned: unassignedOnly || undefined,
    page,
    limit: PAGE_SIZE,
  })
  // Truy vấn nhẹ chỉ để lấy số liệu tổng quan.
  const totalsQuery = useRegisteredStudentsQuery({ limit: 1 })
  const pendingQuery = useRegisteredStudentsQuery({ status: "pending", limit: 1 })
  const unassignedQuery = useRegisteredStudentsQuery({ unassigned: true, limit: 1 })
  const classesQuery = useClassesQuery()
  const addStudents = useAddStudentsToClassMutation()
  const approveUser = useApproveUserMutation()
  const updateTier = useUpdateUserTierMutation()
  const updateStatus = useUpdateStudentStatusMutation()

  const students = studentsQuery.data?.items ?? []
  const meta = studentsQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1
  const totalStudents = totalsQuery.data?.meta?.total ?? 0
  const pendingCount = pendingQuery.data?.meta?.total ?? 0
  const unassignedCount = unassignedQuery.data?.meta?.total ?? 0
  const classes = classesQuery.data ?? []

  const selectedStudents = students.filter((student) => selected.has(student.id))
  const allSelected =
    students.length > 0 && students.every((student) => selected.has(student.id))
  const hasFilters =
    Boolean(search) ||
    unassignedOnly ||
    statusFilter !== "all" ||
    (ENABLE_PREMIUM_TIERS && tierFilter !== "all")

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allSelected) {
        for (const student of students) next.delete(student.id)
      } else {
        for (const student of students) next.add(student.id)
      }
      return next
    })
  }

  const toggleUnassigned = () => {
    setUnassignedOnly((value) => !value)
    setPage(1)
    setSelected(new Set())
  }

  const clearFilters = () => {
    setSearchInput("")
    setSearch("")
    setStatusFilter("all")
    setTierFilter("all")
    setUnassignedOnly(false)
    setPage(1)
    setSelected(new Set())
  }

  const handleQuickApprove = (id: string, fullName: string, tier: AccountTier) => {
    approveUser.mutate(
      { id, accountTier: tier },
      {
        onSuccess: () =>
          toast.success(
            ENABLE_PREMIUM_TIERS
              ? `Đã duyệt ${fullName} (${tier === "premium" ? "Premium" : "Free"})`
              : `Đã duyệt tài khoản ${fullName}`
          ),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : "Không duyệt được tài khoản."),
      }
    )
  }

  const handleToggleTier = (id: string, fullName: string, currentTier?: AccountTier) => {
    const nextTier: AccountTier = currentTier === "premium" ? "free" : "premium"
    updateTier.mutate(
      { id, accountTier: nextTier },
      {
        onSuccess: () =>
          toast.success(
            `Đã chuyển ${fullName} sang gói ${nextTier === "premium" ? "Premium" : "Free"}`
          ),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : "Không đổi được gói tài khoản."),
      }
    )
  }

  const handleToggleSuspend = (id: string, fullName: string, currentStatus: UserStatus) => {
    const nextStatus: UserStatus = currentStatus === "active" ? "suspended" : "active"
    updateStatus.mutate(
      { id, status: nextStatus },
      {
        onSuccess: () =>
          toast.success(
            nextStatus === "suspended"
              ? `Đã khoá tài khoản ${fullName}`
              : `Đã mở khoá tài khoản ${fullName}`
          ),
        onError: (err) =>
          toast.error(
            err instanceof ApiError ? err.message : "Không cập nhật được trạng thái."
          ),
      }
    )
  }

  const goToPage = (next: number) => {
    setSelected(new Set())
    setPage(next)
  }

  const handleAddSelected = async () => {
    if (!targetClassId) {
      toast.error("Chọn lớp cần thêm trước")
      return
    }
    if (selectedStudents.length === 0) return

    let added = 0
    let skipped = 0
    let failed = 0

    for (const student of selectedStudents) {
      try {
        await addStudents.mutateAsync({
          classId: targetClassId,
          email: student.email,
        })
        added += 1
      } catch (error) {
        if (error instanceof ApiError && error.code === "STUDENT_ALREADY_IN_CLASS") {
          skipped += 1
        } else {
          failed += 1
        }
      }
    }

    setSelected(new Set())
    await Promise.all([
      studentsQuery.refetch(),
      totalsQuery.refetch(),
      unassignedQuery.refetch(),
    ])

    if (added > 0) {
      const notes: string[] = []
      if (skipped > 0) notes.push(`${skipped} bạn đã ở trong lớp`)
      if (failed > 0) notes.push(`${failed} bạn thêm lỗi`)
      toast.success(`Đã thêm ${added} học sinh vào lớp`, {
        description: notes.length > 0 ? notes.join(" · ") : undefined,
      })
      return
    }

    toast.error("Không thêm được học sinh nào", {
      description:
        skipped > 0
          ? "Các bạn đã chọn đều đã ở trong lớp này."
          : "Vui lòng thử lại sau.",
    })
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Học viên" }]}
        title="Học viên đã đăng ký"
        description={
          ENABLE_PREMIUM_TIERS
            ? "Duyệt tài khoản mới, phân gói Free/Premium, gửi cảnh cáo và thêm học viên vào lớp."
            : "Duyệt tài khoản mới, gửi cảnh cáo và thêm học viên vào lớp."
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs font-medium"
              onClick={() => {
                void studentsQuery.refetch()
                void totalsQuery.refetch()
                void pendingQuery.refetch()
                void unassignedQuery.refetch()
              }}
              disabled={studentsQuery.isFetching}
            >
              <IconRefresh size={14} /> Làm mới
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs font-medium">
              <Link href="/teacher/classes">
                <IconUser size={14} /> Quản lý lớp học
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
        <StatCard
          label="Học sinh đã đăng ký"
          value={totalStudents}
          icon={IconUsers}
          hint="Tất cả tài khoản học sinh"
        />
        <StatCard
          label="Đang chờ duyệt"
          value={pendingCount}
          icon={IconCheck}
          accent={pendingCount > 0}
          hint="Cần duyệt để đăng nhập"
        />
        <StatCard
          label="Chưa vào lớp nào"
          value={unassignedCount}
          icon={IconAlertTriangle}
          accent={unassignedCount > 0}
          hint="Nên thêm vào lớp"
        />
        <StatCard
          label="Lớp đang phụ trách"
          value={classes.length}
          icon={IconUser}
          hint="Lớp bạn tạo hoặc quản lý"
        />
      </div>

      <Card className="border-border shadow-xs">
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative w-full sm:max-w-xs">
            <IconSearch size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Tìm theo tên hoặc email..."
              className="h-9 pl-9 text-sm"
            />
          </div>

          <div className="flex flex-wrap rounded-full border border-border p-0.5">
            {[
              { value: "all" as const, label: "Tất cả" },
              { value: "pending" as const, label: "Chờ duyệt", badge: pendingCount },
              { value: "active" as const, label: "Hoạt động" },
              { value: "suspended" as const, label: "Đã khoá" },
              { value: "rejected" as const, label: "Từ chối" },
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value)
                  setPage(1)
                  setSelected(new Set())
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  statusFilter === tab.value
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 text-[10px] font-bold",
                      statusFilter === tab.value
                        ? "bg-white/20 text-white"
                        : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                    )}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {ENABLE_PREMIUM_TIERS && (
            <Select
              value={tierFilter}
              onValueChange={(v) => {
                setTierFilter(v as "all" | AccountTier)
                setPage(1)
              }}
            >
              <SelectTrigger size="sm" className="w-36">
                <SelectValue placeholder="Tất cả gói" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả gói</SelectItem>
                <SelectItem value="free">Gói Free</SelectItem>
                <SelectItem value="premium">Gói Premium</SelectItem>
              </SelectContent>
            </Select>
          )}

          <button
            type="button"
            onClick={toggleUnassigned}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              unassignedOnly
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:text-foreground"
            )}
            aria-pressed={unassignedOnly}
          >
            <IconAlertTriangle size={13} />
            Chưa vào lớp
          </button>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs"
              onClick={clearFilters}
            >
              Xoá bộ lọc
            </Button>
          )}
        </CardContent>
      </Card>

      {selectedStudents.length > 0 && (
        <Card className="border-primary/30 bg-primary/5 shadow-xs">
          <CardContent className="flex flex-wrap items-center gap-3 p-3">
            <p className="text-xs font-medium text-foreground">
              Đã chọn{" "}
              <span className="font-mono font-semibold text-primary">
                {selectedStudents.length}
              </span>{" "}
              học sinh
            </p>
            <Select value={targetClassId} onValueChange={setTargetClassId}>
              <SelectTrigger size="sm" className="w-full sm:w-56">
                <SelectValue placeholder="Chọn lớp để thêm" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              className="gap-1.5 font-semibold"
              disabled={!targetClassId || addStudents.isPending}
              isLoading={addStudents.isPending}
              onClick={() => void handleAddSelected()}
            >
              <IconUserPlus size={14} /> Thêm vào lớp
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelected(new Set())}
              disabled={addStudents.isPending}
            >
              Bỏ chọn
            </Button>
            {classes.length === 0 && (
              <span className="text-[11px] text-muted-foreground">
                Bạn chưa có lớp nào —{" "}
                <Link href="/teacher/classes" className="text-primary underline-offset-2 hover:underline">
                  tạo lớp trước
                </Link>
                .
              </span>
            )}
          </CardContent>
        </Card>
      )}

      {studentsQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : studentsQuery.isError ? (
        <Card className="border-destructive/30 bg-card p-8 text-center">
          <p className="text-sm font-semibold text-destructive">
            Không tải được danh sách học sinh
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {studentsQuery.error instanceof ApiError
              ? studentsQuery.error.message
              : "Vui lòng thử lại sau."}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 gap-1.5 text-xs"
            onClick={() => void studentsQuery.refetch()}
          >
            <IconRefresh size={14} /> Thử lại
          </Button>
        </Card>
      ) : students.length === 0 ? (
        <EmptyState
          icon={IconUsers}
          title={
            totalStudents === 0
              ? "Chưa có học sinh nào đăng ký"
              : "Không tìm thấy học sinh phù hợp"
          }
          description={
            totalStudents === 0
              ? "Khi học sinh tạo tài khoản trên web, các bạn sẽ xuất hiện ở đây để bạn thêm vào lớp."
              : "Thử đổi từ khoá tìm kiếm hoặc bỏ bộ lọc 'chưa vào lớp'."
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={clearFilters}
              >
                Xoá bộ lọc
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <Card className="border-border shadow-xs">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        checked={allSelected ? true : selectedStudents.length > 0 ? "indeterminate" : false}
                        onCheckedChange={toggleAll}
                        aria-label="Chọn tất cả học sinh trên trang"
                      />
                    </TableHead>
                    <TableHead>Học sinh</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>
                      {ENABLE_PREMIUM_TIERS ? "Trạng thái & Gói" : "Trạng thái"}
                    </TableHead>
                    <TableHead>Lớp hiện tại</TableHead>
                    <TableHead>Ngày đăng ký</TableHead>
                    <TableHead className="w-40 text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((student) => {
                    const isSelected = selected.has(student.id)
                    const warningsCount = student.warningCount ?? 0
                    const tier = student.accountTier ?? "free"
                    return (
                      <TableRow
                        key={student.id}
                        data-state={isSelected ? "selected" : undefined}
                      >
                        <TableCell>
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleOne(student.id)}
                            aria-label={`Chọn ${student.fullName}`}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <UserAvatar
                              fullName={student.fullName}
                              avatarUrl={student.avatarUrl}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="truncate font-medium text-foreground">
                                  {student.fullName}
                                </p>
                                {student.pendingClassCode && (
                                  <Badge variant="outline" className="h-4 px-1.5 font-mono text-[10px]">
                                    Mã lớp: {student.pendingClassCode}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                {student.phone || "Chưa có số điện thoại"}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <button
                            type="button"
                            onClick={() =>
                              copyToClipboard(student.email, "Đã sao chép email")
                            }
                            className="group flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
                            title="Bấm để sao chép email"
                          >
                            {student.email}
                            <IconCopy size={12} className="opacity-0 transition-opacity group-hover:opacity-100" />
                          </button>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge
                              variant={
                                student.status === "active"
                                  ? "success"
                                  : student.status === "pending"
                                    ? "warning"
                                    : student.status === "suspended" || student.status === "rejected"
                                      ? "destructive"
                                      : "neutral"
                              }
                              withDot
                              className="text-[10px]"
                            >
                              {STUDENT_STATUS_LABEL[student.status] ?? student.status}
                            </Badge>
                            {ENABLE_PREMIUM_TIERS && student.status !== "pending" && (
                              <Badge
                                variant={tier === "premium" ? "default" : "outline"}
                                className="h-5 px-1.5 text-[10px] gap-0.5"
                              >
                                {tier === "premium" && <IconCrown size={10} />}
                                {tier === "premium" ? "PRO" : "FREE"}
                              </Badge>
                            )}
                            {warningsCount > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setWarningsTarget({
                                    id: student.id,
                                    fullName: student.fullName,
                                    email: student.email,
                                  })
                                }
                                className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                                title="Xem lịch sử cảnh cáo"
                              >
                                <IconAlertTriangle size={10} />
                                {warningsCount}
                              </button>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          {student.classes.length === 0 ? (
                            <Badge variant="warning" withDot>
                              Chưa vào lớp
                            </Badge>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {student.classes.map((cls) => (
                                <Badge
                                  key={cls.id}
                                  variant="neutral"
                                  title={`Mã lớp ${cls.code}`}
                                >
                                  {cls.name}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDateShort(student.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          {student.status === "pending" ? (
                            <div className="flex items-center justify-end gap-1">
                              {ENABLE_PREMIUM_TIERS ? (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2 text-[11px] font-semibold text-emerald-700 border-emerald-500/40 hover:bg-emerald-500/10"
                                    disabled={approveUser.isPending}
                                    onClick={() =>
                                      handleQuickApprove(student.id, student.fullName, "free")
                                    }
                                  >
                                    Duyệt Free
                                  </Button>
                                  <Button
                                    size="sm"
                                    className="h-7 px-2 text-[11px] font-semibold gap-1"
                                    disabled={approveUser.isPending}
                                    onClick={() =>
                                      handleQuickApprove(student.id, student.fullName, "premium")
                                    }
                                  >
                                    <IconCrown size={11} />
                                    Pro
                                  </Button>
                                </>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2.5 text-[11px] font-semibold text-emerald-700 border-emerald-500/40 hover:bg-emerald-500/10"
                                  disabled={approveUser.isPending}
                                  onClick={() =>
                                    handleQuickApprove(student.id, student.fullName, "free")
                                  }
                                >
                                  Duyệt
                                </Button>
                              )}
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                className="size-7 text-destructive hover:bg-destructive/10"
                                title="Từ chối"
                                onClick={() =>
                                  setRejectTarget({
                                    id: student.id,
                                    fullName: student.fullName,
                                    email: student.email,
                                  })
                                }
                              >
                                <IconX size={14} />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                asChild
                                variant="ghost"
                                size="sm"
                                className="gap-1 text-xs h-7 px-2"
                              >
                                <Link href={`/teacher/students/${student.id}/progress`}>
                                  <IconChartBar size={14} />
                                  Tiến độ
                                </Link>
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon-sm" className="size-7">
                                    <IconDots size={15} />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48">
                                  {ENABLE_PREMIUM_TIERS && (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleToggleTier(student.id, student.fullName, tier)
                                      }
                                      disabled={updateTier.isPending}
                                    >
                                      <IconCrown size={15} />
                                      {tier === "premium"
                                        ? "Chuyển về gói Free"
                                        : "Nâng cấp Premium"}
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem
                                    onClick={() =>
                                      setWarningsTarget({
                                        id: student.id,
                                        fullName: student.fullName,
                                        email: student.email,
                                      })
                                    }
                                  >
                                    <IconAlertTriangle size={15} />
                                    Cảnh cáo ({warningsCount})
                                  </DropdownMenuItem>
                                  {student.status === "rejected" ? (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleQuickApprove(student.id, student.fullName, tier)
                                      }
                                    >
                                      <IconCheck size={15} /> Duyệt hoạt động lại
                                    </DropdownMenuItem>
                                  ) : (
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleToggleSuspend(
                                          student.id,
                                          student.fullName,
                                          student.status
                                        )
                                      }
                                      disabled={updateStatus.isPending}
                                    >
                                      {student.status === "active" ? (
                                        <>
                                          <IconLock size={15} /> Khoá tài khoản
                                        </>
                                      ) : (
                                        <>
                                          <IconLockOpen size={15} /> Mở khoá tài khoản
                                        </>
                                      )}
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() =>
                                      setDeleteTarget({
                                        id: student.id,
                                        fullName: student.fullName,
                                        email: student.email,
                                        role: "student",
                                      })
                                    }
                                  >
                                    <IconTrash size={15} /> Xoá tài khoản
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Trang{" "}
                <span className="font-mono font-semibold text-foreground">{page}</span>/
                <span className="font-mono">{totalPages}</span> · {meta?.total ?? 0} học sinh
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={page <= 1}
                  onClick={() => goToPage(Math.max(1, page - 1))}
                >
                  Trang trước
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={page >= totalPages}
                  onClick={() => goToPage(Math.min(totalPages, page + 1))}
                >
                  Trang sau
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <RejectUserDialog
        user={rejectTarget}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      />
      <StudentWarningsDialog
        student={warningsTarget}
        onOpenChange={(open) => !open && setWarningsTarget(null)}
      />
      <DeleteUserAlertDialog
        user={deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      />
    </div>
  )
}
