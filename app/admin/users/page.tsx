"use client"

import { QueryError, TableSkeleton } from "@/components/shared/query-states"

import * as React from "react"
import Link from "next/link"
import { parseAsString, parseAsInteger, useQueryState } from "nuqs"
import { PageHeader } from "@/components/shared/page-header"
import { StatCard } from "@/components/shared/stat-card"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  IconAlertTriangle,
  IconChartBar,
  IconCheck,
  IconCopy,
  IconCrown,
  IconDots,
  IconKey,
  IconLock,
  IconLogout,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconUser,
  IconUserCog,
  IconUserPlus,
  IconX,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { formatDateShort } from "@/lib/format"
import type { AccountTier, User, UserRole, UserStatus } from "@/lib/api/types"
import { ApiError } from "@/lib/api/client"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { UserAvatar } from "@/components/shared/user-avatar"
import {
  DeleteUserAlertDialog,
  RejectUserDialog,
  StudentWarningsDialog,
  type LifecycleTargetUser,
} from "@/components/shared/user-lifecycle-dialogs"
import {
  useUsersQuery,
  useCreateUserMutation,
  useUpdateUserStatusMutation,
  useResetUserPasswordMutation,
  useRevokeUserSessionsMutation,
  useApproveUserMutation,
  useUpdateUserTierMutation,
} from "@/hooks/use-admin"

const ROLE_LABEL: Record<UserRole, string> = {
  student: "Học sinh",
  teacher: "Giáo viên",
  admin: "Quản trị",
}

const STATUS_LABEL: Record<UserStatus, string> = {
  pending: "Chờ duyệt",
  active: "Hoạt động",
  inactive: "Ngừng hoạt động",
  suspended: "Bị khoá",
  rejected: "Từ chối",
}

const PAGE_SIZE = 20

function randomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join("")
}

async function copyPasswordToClipboard(value: string, successMessage: string) {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    toast.error("Không thể tự động sao chép, vui lòng copy thủ công.")
    return
  }
  try {
    await navigator.clipboard.writeText(value)
    toast.success(successMessage)
  } catch (err) {
    console.warn("Clipboard write failed:", err)
    toast.error("Không thể tự động sao chép, vui lòng copy thủ công.")
  }
}



export default function AdminUsersPage() {
  const [query, setQuery] = React.useState("")
  const [role, setRole] = useQueryState("role", parseAsString.withDefault("all"))
  const [status, setStatus] = useQueryState("status", parseAsString.withDefault("all"))
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1))

  const [createOpen, setCreateOpen] = React.useState(false)
  const [resetUser, setResetUser] = React.useState<User | null>(null)
  const [newPassword, setNewPassword] = React.useState("")
  const [suspendUser, setSuspendUser] = React.useState<User | null>(null)
  const [revokeUser, setRevokeUser] = React.useState<User | null>(null)
  const [rejectTarget, setRejectTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [warningsTarget, setWarningsTarget] = React.useState<LifecycleTargetUser | null>(null)
  const [deleteTarget, setDeleteTarget] = React.useState<LifecycleTargetUser | null>(null)

  // Debounce ô tìm kiếm
  const [debouncedQuery, setDebouncedQuery] = React.useState("")
  React.useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 300)
    return () => clearTimeout(t)
  }, [query])

  // Đổi bộ lọc → về trang 1
  React.useEffect(() => {
    setPage(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, status, debouncedQuery])

  const usersQuery = useUsersQuery(
    {
      role: role !== "all" ? (role as UserRole) : undefined,
      status: status !== "all" ? (status as UserStatus) : undefined,
      search: debouncedQuery || undefined,
      page,
      limit: PAGE_SIZE,
    },
  )
  const updateStatus = useUpdateUserStatusMutation()
  const resetPassword = useResetUserPasswordMutation()
  const revokeSessions = useRevokeUserSessionsMutation()
  const approveUser = useApproveUserMutation()
  const updateTier = useUpdateUserTierMutation()

  const filtered = usersQuery.data?.items ?? []

  const meta = usersQuery.data?.meta
  const summary = meta?.summary
  const totalPages = meta?.totalPages ?? 1
  const totalUsers = meta?.total ?? filtered.length

  const counts = {
    total: summary?.total ?? totalUsers,
    pending: summary?.byStatus.pending ?? 0,
    teachers: summary?.byRole.teacher ?? filtered.filter((u) => u.role === "teacher").length,
    suspended: summary?.byStatus.suspended ?? filtered.filter((u) => u.status === "suspended").length,
  }

  const handleQuickApprove = (u: User, tier: AccountTier) => {
    approveUser.mutate(
      { id: u.id, accountTier: tier },
      {
        onSuccess: () =>
          toast.success(
            ENABLE_PREMIUM_TIERS
              ? `Đã duyệt ${u.fullName} (${tier === "premium" ? "Premium" : "Free"})`
              : `Đã duyệt tài khoản ${u.fullName}`
          ),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : "Không duyệt được tài khoản."),
      }
    )
  }

  const handleToggleTier = (u: User) => {
    const nextTier: AccountTier = u.accountTier === "premium" ? "free" : "premium"
    updateTier.mutate(
      { id: u.id, accountTier: nextTier },
      {
        onSuccess: () =>
          toast.success(
            `Đã chuyển ${u.fullName} sang gói ${nextTier === "premium" ? "Premium" : "Free"}`
          ),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : "Không đổi được gói."),
      }
    )
  }

  const handleReset = (user: User) => {
    setResetUser(user)
    setNewPassword(randomPassword())
  }

  const confirmReset = () => {
    if (!resetUser) return
    resetPassword.mutate(
      { id: resetUser.id, newPassword },
      {
        onSuccess: () => {
          toast.success(`Đã đặt lại mật khẩu cho ${resetUser.fullName}`)
          setResetUser(null)
        },
        onError: (error) =>
          toast.error(error instanceof ApiError ? error.message : "Không đặt lại được mật khẩu."),
      }
    )
  }

  const confirmSuspend = () => {
    if (!suspendUser) return
    updateStatus.mutate(
      { id: suspendUser.id, status: "suspended" },
      {
        onSuccess: () => {
          toast.success(`Đã khoá tài khoản ${suspendUser.fullName}`)
          setSuspendUser(null)
        },
        onError: (error) =>
          toast.error(error instanceof ApiError ? error.message : "Không khoá được tài khoản."),
      }
    )
  }

  const activateUser = (u: User) => {
    updateStatus.mutate(
      { id: u.id, status: "active" },
      {
        onSuccess: () => toast.success(`Đã kích hoạt lại ${u.fullName}`),
        onError: (error) =>
          toast.error(error instanceof ApiError ? error.message : "Không kích hoạt được tài khoản."),
      }
    )
  }

  const confirmRevokeSessions = () => {
    if (!revokeUser) return
    revokeSessions.mutate(revokeUser.id, {
      onSuccess: (message) => {
        toast.success(message || `Đã đăng xuất ${revokeUser.fullName} khỏi mọi thiết bị`)
        setRevokeUser(null)
      },
      onError: (error) =>
        toast.error(
          error instanceof ApiError ? error.message : "Không đăng xuất được người dùng."
        ),
    })
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Quản trị" }, { label: "Người dùng" }]}
        title="Quản lý người dùng"
        description="Tạo tài khoản giáo viên, phân quyền và quản lý trạng thái tài khoản."
        actions={
          <Button className="gap-2 font-semibold" onClick={() => setCreateOpen(true)}>
            <IconUserPlus size={16} />
            Tạo tài khoản giáo viên
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Tổng người dùng" value={counts.total} icon={IconUser} />
        <StatCard
          label="Đang chờ duyệt"
          value={counts.pending}
          icon={IconCheck}
          accent={counts.pending > 0}
        />
        <StatCard label="Giáo viên" value={counts.teachers} icon={IconUserCog} />
        <StatCard label="Bị khoá" value={counts.suspended} icon={IconAlertTriangle} />
      </div>

      <Card className="border-border shadow-xs">
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <div className="relative w-full sm:max-w-xs">
            <IconSearch size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên hoặc email..."
              className="h-9 pl-9 text-sm"
            />
          </div>
          <Select value={role} onValueChange={(v) => setRole(v === "all" ? null : v)}>
            <SelectTrigger size="sm" className="w-40">
              <SelectValue placeholder="Vai trò" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Mọi vai trò</SelectItem>
              <SelectItem value="student">Học sinh</SelectItem>
              <SelectItem value="teacher">Giáo viên</SelectItem>
              <SelectItem value="admin">Quản trị</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex flex-wrap rounded-full border border-border p-0.5">
            {[
              { value: "all", label: "Tất cả" },
              { value: "pending", label: "Chờ duyệt", badge: counts.pending },
              { value: "active", label: "Hoạt động" },
              { value: "suspended", label: "Bị khoá" },
              { value: "rejected", label: "Từ chối" },
            ].map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setStatus(s.value === "all" ? null : s.value)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  status === s.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{s.label}</span>
                {s.badge !== undefined && s.badge > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-[10px] font-bold",
                      status === s.value
                        ? "bg-white/20 text-white"
                        : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                    )}
                  >
                    {s.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {usersQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : usersQuery.isError ? (
        <QueryError error={usersQuery.error} onRetry={() => usersQuery.refetch()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={IconUser}
          title="Không tìm thấy người dùng"
          description="Thử thay đổi bộ lọc hoặc từ khoá tìm kiếm."
        />
      ) : (
        <>
          <Card className="border-border shadow-xs">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Người dùng</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>
                      {ENABLE_PREMIUM_TIERS ? "Vai trò & Gói" : "Vai trò"}
                    </TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Ngày tạo</TableHead>
                    <TableHead className="w-36 text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((u) => {
                    const tier = u.accountTier ?? "free"
                    const warningsCount = u.warningCount ?? 0
                    return (
                      <TableRow key={u.id}>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <UserAvatar
                              fullName={u.fullName}
                              avatarUrl={u.avatarUrl}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-medium text-foreground">{u.fullName}</span>
                                {u.pendingClassCode && (
                                  <Badge variant="outline" className="h-4 px-1.5 font-mono text-[10px]">
                                    Mã lớp: {u.pendingClassCode}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">{u.email}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge
                              variant={u.role === "admin" ? "default" : u.role === "teacher" ? "secondary" : "outline"}
                              className="font-normal"
                            >
                              {ROLE_LABEL[u.role]}
                            </Badge>
                            {ENABLE_PREMIUM_TIERS && u.role === "student" && (
                              <Badge
                                variant={tier === "premium" ? "default" : "outline"}
                                className="h-5 px-1.5 text-[10px] gap-0.5"
                              >
                                {tier === "premium" && <IconCrown size={10} />}
                                {tier === "premium" ? "PRO" : "FREE"}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="flex items-center gap-1.5">
                              <span
                                className={cn(
                                  "size-2 rounded-full",
                                  u.status === "active"
                                    ? "bg-emerald-500"
                                    : u.status === "pending"
                                      ? "bg-amber-500"
                                      : u.status === "suspended" || u.status === "rejected"
                                        ? "bg-destructive"
                                        : "bg-muted-foreground"
                                )}
                              />
                              <span className="text-xs text-muted-foreground">
                                {STATUS_LABEL[u.status] ?? u.status}
                              </span>
                            </span>
                            {u.role === "student" && warningsCount > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setWarningsTarget({
                                    id: u.id,
                                    fullName: u.fullName,
                                    email: u.email,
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
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDateShort(u.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          {u.status === "pending" ? (
                            <div className="flex items-center justify-end gap-1">
                              {ENABLE_PREMIUM_TIERS ? (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2 text-[11px] font-semibold text-emerald-700 border-emerald-500/40 hover:bg-emerald-500/10"
                                    disabled={approveUser.isPending}
                                    onClick={() => handleQuickApprove(u, "free")}
                                  >
                                    Free
                                  </Button>
                                  <Button
                                    size="sm"
                                    className="h-7 px-2 text-[11px] font-semibold gap-1"
                                    disabled={approveUser.isPending}
                                    onClick={() => handleQuickApprove(u, "premium")}
                                  >
                                    <IconCrown size={11} /> Pro
                                  </Button>
                                </>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2.5 text-[11px] font-semibold text-emerald-700 border-emerald-500/40 hover:bg-emerald-500/10"
                                  disabled={approveUser.isPending}
                                  onClick={() => handleQuickApprove(u, "free")}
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
                                    id: u.id,
                                    fullName: u.fullName,
                                    email: u.email,
                                  })
                                }
                              >
                                <IconX size={14} />
                              </Button>
                            </div>
                          ) : (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon-sm">
                                  <IconDots size={16} />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-52">
                                {u.role === "student" && (
                                  <>
                                    <DropdownMenuItem asChild>
                                      <Link href={`/admin/students/${u.id}/progress`}>
                                        <IconChartBar size={15} /> Xem tiến độ
                                      </Link>
                                    </DropdownMenuItem>
                                    {ENABLE_PREMIUM_TIERS && (
                                      <DropdownMenuItem
                                        onClick={() => handleToggleTier(u)}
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
                                          id: u.id,
                                          fullName: u.fullName,
                                          email: u.email,
                                        })
                                      }
                                    >
                                      <IconAlertTriangle size={15} />
                                      Cảnh cáo ({warningsCount})
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                  </>
                                )}
                                <DropdownMenuItem onClick={() => handleReset(u)}>
                                  <IconKey size={15} /> Đặt lại mật khẩu
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setRevokeUser(u)}>
                                  <IconLogout size={15} /> Đăng xuất mọi thiết bị
                                </DropdownMenuItem>
                                {u.status === "active" ? (
                                  <DropdownMenuItem variant="destructive" onClick={() => setSuspendUser(u)}>
                                    <IconLock size={15} /> Khoá tài khoản
                                  </DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem
                                    disabled={updateStatus.isPending}
                                    onClick={() => activateUser(u)}
                                  >
                                    <IconUserCog size={15} /> Kích hoạt lại
                                  </DropdownMenuItem>
                                )}
                                {u.role !== "admin" && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      variant="destructive"
                                      onClick={() =>
                                        setDeleteTarget({
                                          id: u.id,
                                          fullName: u.fullName,
                                          email: u.email,
                                          role: u.role,
                                        })
                                      }
                                    >
                                      <IconTrash size={15} /> Xoá tài khoản
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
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
                Trang <span className="font-mono font-semibold text-foreground">{page}</span>/
                <span className="font-mono">{totalPages}</span> · {totalUsers} người dùng
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={page <= 1}
                  title={page <= 1 ? "Đang ở trang đầu" : undefined}
                  onClick={() => setPage(page - 1)}
                >
                  Trang trước
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={page >= totalPages}
                  title={page >= totalPages ? "Đang ở trang cuối" : undefined}
                  onClick={() => setPage(page + 1)}
                >
                  Trang sau
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create teacher */}
      <CreateTeacherDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
      />

      {/* Reset password */}
      <Dialog open={!!resetUser} onOpenChange={(v) => !v && setResetUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <IconKey size={24} />
            </div>
            <DialogTitle className="text-center font-heading text-lg font-bold">
              Đặt lại mật khẩu
            </DialogTitle>
            <DialogDescription className="text-center text-xs">
              Mật khẩu ngẫu nhiên mới cho <span className="font-semibold text-foreground">{resetUser?.fullName}</span>. Hãy sao chép và gửi cho người dùng.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/30 p-3">
            <code className="flex-1 font-mono text-base font-bold tracking-wider text-foreground">
              {newPassword}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={async () => {
                await copyPasswordToClipboard(newPassword, "Đã sao chép mật khẩu mới")
              }}
            >
              <IconCopy size={14} /> Copy
            </Button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetUser(null)}>Đóng</Button>
            <Button
              className="font-semibold"
              disabled={resetPassword.isPending}
              onClick={confirmReset}
            >
              {resetPassword.isPending ? "Đang đặt lại..." : "Xác nhận đặt lại"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suspend confirm */}
      <Dialog open={!!suspendUser} onOpenChange={(v) => !v && setSuspendUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">Khoá tài khoản?</DialogTitle>
            <DialogDescription className="text-xs">
              {suspendUser?.fullName} sẽ không thể đăng nhập cho tới khi được kích hoạt lại.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSuspendUser(null)}>Hủy</Button>
            <Button
              variant="destructive"
              disabled={updateStatus.isPending}
              onClick={confirmSuspend}
            >
              {updateStatus.isPending ? "Đang khoá..." : "Khoá tài khoản"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke all sessions confirm */}
      <Dialog open={!!revokeUser} onOpenChange={(v) => !v && setRevokeUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">
              Đăng xuất mọi thiết bị?
            </DialogTitle>
            <DialogDescription className="text-xs">
              <span className="font-semibold text-foreground">{revokeUser?.fullName}</span> sẽ bị
              đăng xuất khỏi tất cả thiết bị và phải đăng nhập lại.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeUser(null)}>
              Hủy
            </Button>
            <Button
              variant="destructive"
              disabled={revokeSessions.isPending}
              onClick={confirmRevokeSessions}
            >
              {revokeSessions.isPending ? "Đang đăng xuất..." : "Đăng xuất mọi thiết bị"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

function CreateTeacherDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [fullName, setFullName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [password, setPassword] = React.useState(() => randomPassword())
  const createUser = useCreateUserMutation()

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setFullName("")
      setEmail("")
      setPhone("")
      setPassword(randomPassword())
    } else if (!password) {
      setPassword(randomPassword())
    }
    onOpenChange(nextOpen)
  }

  const handleCopyPassword = async () => {
    if (!password) return
    await copyPasswordToClipboard(password, "Đã sao chép mật khẩu tạm thời")
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()
    const trimmedPhone = phone.trim()

    if (trimmedName.length < 2) {
      toast.error("Họ tên tối thiểu 2 ký tự")
      return
    }
    if (!trimmedEmail) {
      toast.error("Vui lòng nhập email")
      return
    }
    if (password.trim().length < 8) {
      toast.error("Mật khẩu tạm thời tối thiểu 8 ký tự")
      return
    }
    if (password !== password.trim()) {
      toast.error("Mật khẩu không được chứa khoảng trắng ở đầu hoặc cuối")
      return
    }

    createUser.mutate(
      {
        email: trimmedEmail,
        fullName: trimmedName,
        phone: trimmedPhone || undefined,
        role: "teacher",
        password,
      },
      {
        onSuccess: () => {
          toast.success(`Đã tạo tài khoản giáo viên ${trimmedName}`, {
            description:
              "Tài khoản đã được kích hoạt. Hãy gửi mật khẩu tạm thời cho giáo viên để đăng nhập.",
          })
          handleOpenChange(false)
        },
        onError: (error) =>
          toast.error(error instanceof ApiError ? error.message : "Không tạo được tài khoản."),
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">Tạo tài khoản giáo viên</DialogTitle>
            <DialogDescription className="text-xs">
              Tài khoản giáo viên được kích hoạt ngay sau khi tạo. Hãy sao chép mật khẩu tạm thời để gửi cho giáo viên.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="teacher-full-name" className="text-xs">Họ và tên</Label>
              <Input
                id="teacher-full-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Mạnh Hùng"
                className="h-9 text-sm"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="teacher-email" className="text-xs">Email</Label>
              <Input
                id="teacher-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hung.nguyen@ieltslovers.com"
                className="h-9 text-sm"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="teacher-phone" className="text-xs">Số điện thoại (tuỳ chọn)</Label>
              <Input
                id="teacher-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0901234567"
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="teacher-temp-password" className="text-xs">Mật khẩu tạm thời</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="teacher-temp-password"
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 8 ký tự"
                  minLength={8}
                  className="h-9 font-mono text-sm"
                  required
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 shrink-0 gap-1.5 px-2.5 text-xs"
                  onClick={() => setPassword(randomPassword())}
                >
                  <IconRefresh size={14} />
                  <span>Tạo lại</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 shrink-0 gap-1.5 px-2.5 text-xs"
                  onClick={handleCopyPassword}
                >
                  <IconCopy size={14} />
                  <span>Sao chép</span>
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>Hủy</Button>
            <Button type="submit" className="gap-2 font-semibold" disabled={createUser.isPending}>
              <IconUserPlus size={15} />
              {createUser.isPending ? "Đang tạo..." : "Tạo tài khoản"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
