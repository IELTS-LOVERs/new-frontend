"use client"

import * as React from "react"
import { IconCrown, IconInfoCircle, IconSparkles } from "@tabler/icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { QueryError } from "@/components/shared/query-states"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ProStatusPill } from "@/features/billing/components/pro-status-pill"
import { VietQrCheckoutDialog } from "@/features/billing/components/vietqr-checkout-dialog"
import {
  useBillingPlansQuery,
  useCreatePaymentOrderMutation,
  useMyOrdersQuery,
  useMySubscriptionQuery,
} from "@/hooks/use-billing"
import { formatApiError } from "@/lib/api/error-messages"
import type { BillingPlan, PaymentOrder } from "@/lib/api/types/billing"
import { formatDateShort } from "@/lib/format"
import { getProAccessSummary, isPremiumTiersEnabled } from "@/lib/pro-access"
import { useAuthStore } from "@/stores/auth.store"
import { MyOrdersSection } from "./_components/my-orders-section"
import { PlanCardsSection } from "./_components/plan-cards-section"
import { TierComparisonTable } from "./_components/tier-comparison-table"

export default function StudentUpgradePage() {
  const authUser = useAuthStore((s) => s.user)
  const plansQuery = useBillingPlansQuery(true)
  const subscriptionQuery = useMySubscriptionQuery(true)
  const ordersQuery = useMyOrdersQuery({ page: 1, limit: 10 }, true)
  const createOrderMutation = useCreatePaymentOrderMutation()

  const [pendingPlanCode, setPendingPlanCode] = React.useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = React.useState<BillingPlan | null>(null)
  const [checkoutOrder, setCheckoutOrder] = React.useState<PaymentOrder | null>(null)
  const [checkoutOpen, setCheckoutOpen] = React.useState(false)

  const summary = subscriptionQuery.data
  const effectiveUser = summary
    ? {
        ...authUser,
        role: authUser?.role ?? "student",
        accountTier: summary.accountTier,
        proExpiresAt: summary.proExpiresAt,
        proTrialEndsAt: summary.proTrialEndsAt,
        gradingCredits: summary.gradingCredits,
      }
    : authUser

  const accessSummary = getProAccessSummary(effectiveUser)
  const gradingCredits = summary?.gradingCredits ?? authUser?.gradingCredits ?? 0

  const handleSelectPlan = async (plan: BillingPlan) => {
    setSelectedPlan(plan)
    setPendingPlanCode(plan.code)
    try {
      const order = await createOrderMutation.mutateAsync({
        itemType: "plan",
        itemId: plan.code,
      })
      setCheckoutOrder(order)
      setCheckoutOpen(true)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tạo đơn thanh toán VietQR."))
    } finally {
      setPendingPlanCode(null)
    }
  }

  const handleOpenExistingOrder = (order: PaymentOrder) => {
    setSelectedPlan(null)
    setCheckoutOrder(order)
    setCheckoutOpen(true)
  }

  const resolvedPlan = React.useMemo(() => {
    if (selectedPlan) return selectedPlan
    if (!checkoutOrder?.planCode) return null
    return (
      (plansQuery.data ?? []).find((p) => p.code === checkoutOrder.planCode) ??
      null
    )
  }, [selectedPlan, checkoutOrder, plansQuery.data])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-16">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Tổng quan", href: "/student" },
          { label: "Nâng cấp PRO" },
        ]}
        title="Nâng cấp PRO & Gói dịch vụ"
        description="Thanh toán tức thì qua VietQR (SePay) — tự động kích hoạt sau vài giây chuyển khoản."
        actions={<ProStatusPill user={effectiveUser as typeof authUser} showCredits />}
      />

      {!isPremiumTiersEnabled() && (
        <Alert className="border-primary/30 bg-primary-soft/35">
          <IconInfoCircle className="text-primary" aria-hidden />
          <AlertTitle>Hệ thống đang mở khóa toàn bộ tính năng PRO</AlertTitle>
          <AlertDescription className="text-xs">
            Hiện tại mọi học viên đều có thể trải nghiệm đầy đủ tính năng nâng cao.
            Bạn vẫn có thể mua thêm lượt giáo viên chấm chi tiết Writing &amp;
            Speaking bên dưới.
          </AlertDescription>
        </Alert>
      )}

      {/* Current Subscription & Credits Summary */}
      {subscriptionQuery.isError ? (
        <QueryError
          error={subscriptionQuery.error}
          fallbackMessage="Không tải được trạng thái tài khoản PRO và số lượt giáo viên chấm."
          onRetry={() => void subscriptionQuery.refetch()}
        />
      ) : (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="flex items-start justify-between gap-3 pt-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                Trạng thái tài khoản hiện tại
              </span>
              {subscriptionQuery.isLoading ? (
                <Skeleton className="h-7 w-40" />
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading text-xl font-bold text-foreground">
                    {accessSummary.label}
                  </span>
                  {accessSummary.expiresAt && (
                    <span className="text-xs text-muted-foreground">
                      Hết hạn {formatDateShort(accessSummary.expiresAt)}
                    </span>
                  )}
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                {accessSummary.hasPro
                  ? "Bạn đang sử dụng đầy đủ quyền lợi tài khoản PRO."
                  : "Nâng cấp PRO để mở khóa toàn bộ kho đề, từ điển inline và sổ từ vựng SRS."}
              </p>
            </div>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-brass-light)] text-[var(--brand-brass)]">
              <IconCrown size={20} aria-hidden />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-start justify-between gap-3 pt-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                Số lượt Giáo viên chấm khả dụng
              </span>
              {subscriptionQuery.isLoading ? (
                <Skeleton className="h-7 w-24" />
              ) : (
                <div className="font-sans text-2xl font-bold text-primary tabular-nums">
                  {gradingCredits} lượt
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                Dùng tại trang kết quả bài luyện tập Writing hoặc Speaking chưa có
                nhận xét giáo viên.
              </p>
            </div>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <IconSparkles size={20} aria-hidden />
            </div>
          </CardContent>
        </Card>
      </div>
      )}

      {/* Plans & Packs */}
      {plansQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full rounded-lg" />
          ))}
        </div>
      ) : plansQuery.isError ? (
        <QueryError
          error={plansQuery.error}
          onRetry={() => void plansQuery.refetch()}
        />
      ) : (
        <PlanCardsSection
          plans={plansQuery.data ?? []}
          pendingPlanCode={pendingPlanCode}
          onSelectPlan={(plan) => void handleSelectPlan(plan)}
        />
      )}

      {/* FREE vs PRO Comparison */}
      <TierComparisonTable />

      {/* Recent Orders */}
      <MyOrdersSection
        orders={ordersQuery.data?.items ?? []}
        isLoading={ordersQuery.isLoading}
        isError={ordersQuery.isError}
        error={ordersQuery.error}
        onRetry={() => void ordersQuery.refetch()}
        onOpenOrderQr={handleOpenExistingOrder}
      />

      <VietQrCheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        order={checkoutOrder}
        title={
          resolvedPlan
            ? `Thanh toán ${resolvedPlan.name}`
            : checkoutOrder
              ? `Thanh toán đơn ${checkoutOrder.orderCode}`
              : undefined
        }
        onPaid={() => {
          toast.success("Thanh toán thành công! Quyền lợi đã được kích hoạt.")
        }}
        onCreateNewOrder={
          resolvedPlan ? () => void handleSelectPlan(resolvedPlan) : undefined
        }
      />
    </div>
  )
}
