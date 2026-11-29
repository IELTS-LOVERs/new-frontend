"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import {
  RejectUserDialog,
  type LifecycleTargetUser,
} from "@/components/shared/user-lifecycle-dialogs"
import { Button } from "@/components/ui/button"
import {
  useAdminDashboardQuery,
  useAntiCheatTriageQuery,
  useApiHealthQuery,
  useApproveUserMutation,
  useUsersQuery,
} from "@/hooks/use-admin"
import { formatApiError } from "@/lib/api/error-messages"
import type { AccountTier, User } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { IconRefresh, IconUserPlus } from "@tabler/icons-react"
import { QueryError } from "@/components/shared/query-states"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AntiCheatFeedCard } from "./_components/anti-cheat-feed-card"
import { PendingApprovalsCard } from "./_components/pending-approvals-card"
import { IdleOperations, Infrastructure, LearningVelocity, OperationsMetrics, WritingBacklog } from "./_components/operations-panels"

export default function AdminOverviewPage() {
  const [rejectTarget, setRejectTarget] = React.useState<LifecycleTargetUser | null>(null)

  const dashboardQuery = useAdminDashboardQuery()
  const usersQuery = useUsersQuery({ status: "pending", limit: 6, sort: "created_asc" })
  const suspiciousQuery = useAntiCheatTriageQuery({ riskTier: "high", reviewStatus: "pending", limit: 5 })
  const healthQuery = useApiHealthQuery()
  const approveUser = useApproveUserMutation()

  const pendingUsers = [...(usersQuery.data?.items ?? [])].sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? ""))
  const usersMeta = usersQuery.data?.meta
  const suspiciousAttempts = suspiciousQuery.data?.items ?? []
  const operations = dashboardQuery.data?.operationsHealth

  const refresh = () => {
    void dashboardQuery.refetch()
    void usersQuery.refetch()
    void suspiciousQuery.refetch()
    void healthQuery.refetch()
  }

  const handleApprove = (user: User, tier: AccountTier) => {
    approveUser.mutate(
      { id: user.id, accountTier: tier },
      {
        onSuccess: () =>
          toast.success(
            ENABLE_PREMIUM_TIERS
              ? `Đã duyệt ${user.fullName} (${tier === "premium" ? "Tài khoản Nâng cao" : "Tài khoản Cơ bản"})`
              : `Đã duyệt tài khoản ${user.fullName}`
          ),
        onError: (err) =>
          toast.error(formatApiError(err, "Không duyệt được tài khoản.")),
      }
    )
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <WorkspaceHeader
        breadcrumbs={[{ label: "Quản trị" }, { label: "Tổng quan hệ thống" }]}
        title="Tổng quan hệ thống"
        description="Theo dõi nhịp học, hàng đợi Writing và các phiên thi cần rà soát."
        actions={
          <>
            <Button variant="ghost" size="sm" aria-label="Làm mới dữ liệu vận hành" onClick={refresh}>
              <IconRefresh data-icon="inline-start" aria-hidden />
              <span className="hidden sm:inline">Làm mới</span>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/users">Quản lý người dùng</Link>
            </Button>
            <Button variant="default" size="sm" asChild className="font-semibold">
              <Link href="/admin/users?action=create">
                <IconUserPlus data-icon="inline-start" aria-hidden />
                <span>Tạo giáo viên</span>
              </Link>
            </Button>
          </>
        }
      />

      <OperationsMetrics
        stats={dashboardQuery.data}
        highRisk={suspiciousQuery.data?.meta?.total}
        loading={dashboardQuery.isLoading}
      />
      {dashboardQuery.isError && <QueryError error={dashboardQuery.error} onRetry={() => void dashboardQuery.refetch()} />}

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <LearningVelocity health={operations?.learningHealth} />
        <Tabs defaultValue="approvals" className="min-w-0">
          <TabsList aria-label="Hàng đợi cần xử lý" className="w-fit max-w-full">
            <TabsTrigger value="approvals">Chờ duyệt</TabsTrigger>
            <TabsTrigger value="integrity">Rủi ro cao</TabsTrigger>
          </TabsList>
          <TabsContent value="approvals"><PendingApprovalsCard
          users={pendingUsers}
          totalPending={usersMeta?.total ?? pendingUsers.length}
          isLoading={usersQuery.isLoading}
          isError={usersQuery.isError}
          error={usersQuery.error}
          isApprovePending={approveUser.isPending}
          onRetry={() => void usersQuery.refetch()}
          onApprove={handleApprove}
          onReject={setRejectTarget}
          /></TabsContent>
          <TabsContent value="integrity"><AntiCheatFeedCard
          attempts={suspiciousAttempts}
          isLoading={suspiciousQuery.isLoading}
          isError={suspiciousQuery.isError}
          error={suspiciousQuery.error}
          onRetry={() => void suspiciousQuery.refetch()}
          /></TabsContent>
        </Tabs>
      </div>

      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <WritingBacklog backlog={operations?.bottlenecks.writingSlaBacklog} />
        <IdleOperations queue={operations?.bottlenecks} onRefresh={() => void dashboardQuery.refetch()} />
      </div>
      <Infrastructure
        data={healthQuery.data}
        storage={operations?.storageStats}
        loading={healthQuery.isLoading}
        error={healthQuery.isError ? healthQuery.error : undefined}
        onRetry={() => void healthQuery.refetch()}
      />

      <RejectUserDialog
        user={rejectTarget}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      />
    </div>
  )
}
