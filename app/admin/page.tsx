"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import { PageHeader } from "@/components/shared/page-header"
import {
  RejectUserDialog,
  type LifecycleTargetUser,
} from "@/components/shared/user-lifecycle-dialogs"
import { Button } from "@/components/ui/button"
import {
  useApproveUserMutation,
  useSuspiciousAttemptsQuery,
  useUsersQuery,
} from "@/hooks/use-admin"
import { useClassesQuery } from "@/hooks/use-classes"
import { useTeacherDashboardQuery } from "@/hooks/use-dashboard"
import { useExamsQuery } from "@/hooks/use-exams"
import { ApiError } from "@/lib/api/client"
import type { AccountTier, User } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { IconUserPlus } from "@tabler/icons-react"
import { AdminKpiGrid } from "./_components/admin-kpi-grid"
import { computeAdminOverviewKpis } from "./_components/admin-overview-helpers"
import { AdminQuickActions } from "./_components/admin-quick-actions"
import { AntiCheatFeedCard } from "./_components/anti-cheat-feed-card"
import { PendingApprovalsCard } from "./_components/pending-approvals-card"
import { RecentSubmissionsCard } from "./_components/recent-submissions-card"
import { SystemResourcesGrid } from "./_components/system-resources-grid"

export default function AdminOverviewPage() {
  const [rejectTarget, setRejectTarget] = React.useState<LifecycleTargetUser | null>(null)

  const usersQuery = useUsersQuery({ status: "pending", limit: 10 })
  const dashboardQuery = useTeacherDashboardQuery()
  const suspiciousQuery = useSuspiciousAttemptsQuery(10)
  const classesQuery = useClassesQuery()
  const examsQuery = useExamsQuery({ limit: 5 })
  const approveUser = useApproveUserMutation()

  const pendingUsers = usersQuery.data?.items ?? []
  const usersMeta = usersQuery.data?.meta
  const suspiciousAttempts = suspiciousQuery.data ?? []
  const classes = classesQuery.data ?? []
  const exams = examsQuery.data?.items ?? []
  const recentSubmissions = dashboardQuery.data?.recentSubmissions ?? []

  const kpis = computeAdminOverviewKpis({
    summary: usersMeta?.summary,
    pendingTotal: usersMeta?.total,
    pendingItemsLength: pendingUsers.length,
    dashboard: dashboardQuery.data,
    classes: classesQuery.data,
    examsTotal: examsQuery.data?.meta?.total,
    examsItemsLength: exams.length,
    suspiciousCount: suspiciousAttempts.length,
  })

  const handleApprove = (user: User, tier: AccountTier) => {
    approveUser.mutate(
      { id: user.id, accountTier: tier },
      {
        onSuccess: () =>
          toast.success(
            ENABLE_PREMIUM_TIERS
              ? `Đã duyệt ${user.fullName} (${tier === "premium" ? "Premium" : "Free"})`
              : `Đã duyệt tài khoản ${user.fullName}`
          ),
        onError: (err) =>
          toast.error(err instanceof ApiError ? err.message : "Không duyệt được tài khoản."),
      }
    )
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        breadcrumbs={[{ label: "Quản trị" }, { label: "Tổng quan hệ thống" }]}
        title="Tổng quan hệ thống"
        description="Giám sát người dùng chờ duyệt, cảnh báo phòng thi và hoạt động học tập toàn nền tảng."
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/users">Quản lý người dùng</Link>
            </Button>
            <Button size="sm" asChild className="gap-1.5 font-semibold">
              <Link href="/admin/users?action=create">
                <IconUserPlus size={15} aria-hidden />
                Tạo giáo viên
              </Link>
            </Button>
          </>
        }
      />

      <AdminKpiGrid
        kpis={kpis}
        usersLoading={usersQuery.isLoading}
        usersError={usersQuery.isError}
        classesLoading={classesQuery.isLoading}
        classesError={classesQuery.isError}
        examsLoading={examsQuery.isLoading}
        examsError={examsQuery.isError}
        dashboardLoading={dashboardQuery.isLoading}
        dashboardError={dashboardQuery.isError}
        suspiciousLoading={suspiciousQuery.isLoading}
        suspiciousError={suspiciousQuery.isError}
      />

      <AdminQuickActions />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PendingApprovalsCard
          users={pendingUsers}
          totalPending={usersMeta?.total ?? pendingUsers.length}
          isLoading={usersQuery.isLoading}
          isError={usersQuery.isError}
          error={usersQuery.error}
          isApprovePending={approveUser.isPending}
          onRetry={() => void usersQuery.refetch()}
          onApprove={handleApprove}
          onReject={setRejectTarget}
        />

        <AntiCheatFeedCard
          attempts={suspiciousAttempts}
          isLoading={suspiciousQuery.isLoading}
          isError={suspiciousQuery.isError}
          error={suspiciousQuery.error}
          onRetry={() => void suspiciousQuery.refetch()}
        />
      </div>

      <RecentSubmissionsCard
        submissions={recentSubmissions}
        pendingGradingCount={kpis.pendingGradingCount}
        isLoading={dashboardQuery.isLoading}
        isError={dashboardQuery.isError}
        error={dashboardQuery.error}
        onRetry={() => void dashboardQuery.refetch()}
      />

      <SystemResourcesGrid
        exams={exams}
        examsLoading={examsQuery.isLoading}
        examsError={examsQuery.isError}
        examsQueryError={examsQuery.error}
        onRetryExams={() => void examsQuery.refetch()}
        classes={classes}
        classesLoading={classesQuery.isLoading}
        classesError={classesQuery.isError}
        classesQueryError={classesQuery.error}
        onRetryClasses={() => void classesQuery.refetch()}
      />

      <RejectUserDialog
        user={rejectTarget}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      />
    </div>
  )
}
