"use client"

import * as React from "react"
import { IconCrown, IconRefresh } from "@tabler/icons-react"
import { useQueryClient } from "@tanstack/react-query"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAdminBillingSummaryQuery } from "@/hooks/use-billing"
import { queryKeys } from "@/lib/api/query-keys"
import { AdminOrdersTab } from "./_components/admin-orders-tab"
import { AdminPlansTab } from "./_components/admin-plans-tab"
import { BillingSummaryCards } from "./_components/billing-summary-cards"
import { GrantProDialog } from "./_components/grant-pro-dialog"

export default function AdminBillingPage() {
  const queryClient = useQueryClient()
  const summaryQuery = useAdminBillingSummaryQuery()
  const [grantOpen, setGrantOpen] = React.useState(false)

  const handleRefresh = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.billing.all })
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 pb-16">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Quản trị", href: "/admin" },
          { label: "Thanh toán & Gói PRO" },
        ]}
        title="Thanh toán & Gói PRO"
        description="Quản lý doanh thu SePay VietQR, đối soát đơn thanh toán, bảng giá gói dịch vụ và cấp PRO cho học viên."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Làm mới dữ liệu thanh toán"
              onClick={handleRefresh}
            >
              <IconRefresh data-icon="inline-start" aria-hidden />
              <span className="hidden sm:inline">Làm mới</span>
            </Button>
            <Button
              type="button"
              size="sm"
              className="font-semibold"
              onClick={() => setGrantOpen(true)}
            >
              <IconCrown data-icon="inline-start" aria-hidden />
              <span>Cấp PRO / Dùng thử</span>
            </Button>
          </div>
        }
      />

      <BillingSummaryCards
        summary={summaryQuery.data}
        isLoading={summaryQuery.isLoading}
        isError={summaryQuery.isError}
        error={summaryQuery.error}
        onRetry={() => void summaryQuery.refetch()}
      />

      <Tabs defaultValue="orders" className="min-w-0 gap-4">
        <div className="overflow-x-auto pb-1">
          <TabsList aria-label="Quản lý thanh toán và gói PRO">
            <TabsTrigger value="orders">Đơn thanh toán</TabsTrigger>
            <TabsTrigger value="plans">Gói dịch vụ</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="orders">
          <AdminOrdersTab />
        </TabsContent>

        <TabsContent value="plans">
          <AdminPlansTab />
        </TabsContent>
      </Tabs>

      <GrantProDialog open={grantOpen} onOpenChange={setGrantOpen} />
    </div>
  )
}
