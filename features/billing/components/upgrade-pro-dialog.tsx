"use client"

import * as React from "react"
import Link from "next/link"
import { IconArrowRight, IconCheck, IconCrown } from "@tabler/icons-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useBillingPlansQuery,
  useCreatePaymentOrderMutation,
} from "@/hooks/use-billing"
import { formatApiError } from "@/lib/api/error-messages"
import type { BillingPlan, PaymentOrder } from "@/lib/api/types/billing"
import { formatVnd } from "../lib/format-billing"
import { VietQrCheckoutDialog } from "./vietqr-checkout-dialog"

export interface UpgradeProDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  description?: string
  onUpgraded?: () => void
}

export function UpgradeProDialog({
  open,
  onOpenChange,
  title = "Nâng cấp Tài khoản PRO",
  description = "Mở khóa toàn bộ bộ đề chuyên sâu, từ điển inline, sổ từ vựng SRS, lộ trình 4–5 bước và hạn mức chấm AI nâng cao.",
  onUpgraded,
}: UpgradeProDialogProps) {
  const plansQuery = useBillingPlansQuery(open)
  const createOrderMutation = useCreatePaymentOrderMutation()
  const [activeOrder, setActiveOrder] = React.useState<PaymentOrder | null>(null)
  const [checkoutOpen, setCheckoutOpen] = React.useState(false)
  const [selectedPlan, setSelectedPlan] = React.useState<BillingPlan | null>(null)

  const subscriptionPlans = React.useMemo(
    () => (plansQuery.data ?? []).filter((p) => p.type === "subscription"),
    [plansQuery.data]
  )

  const handleBuyPlan = async (plan: BillingPlan) => {
    setSelectedPlan(plan)
    try {
      const order = await createOrderMutation.mutateAsync({
        itemType: "plan",
        itemId: plan.code,
      })
      setActiveOrder(order)
      onOpenChange(false)
      setCheckoutOpen(true)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tạo đơn thanh toán."))
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="flex size-9 items-center justify-center rounded-lg bg-[var(--brand-brass-light)] text-[var(--brand-brass)]">
                <IconCrown size={18} aria-hidden />
              </div>
              <Badge variant="pending">PRO</Badge>
            </div>
            <DialogTitle className="font-heading text-lg font-semibold">
              {title}
            </DialogTitle>
            <DialogDescription className="text-xs">{description}</DialogDescription>
          </DialogHeader>

          {plansQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Skeleton className="h-32 w-full rounded-lg" />
              <Skeleton className="h-32 w-full rounded-lg" />
            </div>
          ) : subscriptionPlans.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {subscriptionPlans.map((plan) => (
                <div
                  key={plan.code}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-bg-subtle/40 p-3.5 transition-colors hover:border-primary/40"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-sm font-semibold text-foreground">
                        {plan.name}
                      </span>
                      {plan.badge && <Badge variant="pending">{plan.badge}</Badge>}
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-sans text-lg font-bold text-primary tabular-nums">
                        {formatVnd(plan.priceVnd)}
                      </span>
                      {plan.originalPriceVnd && plan.originalPriceVnd > plan.priceVnd && (
                        <span className="text-xs text-muted-foreground line-through tabular-nums">
                          {formatVnd(plan.originalPriceVnd)}
                        </span>
                      )}
                    </div>
                    {plan.features.length > 0 && (
                      <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
                        {plan.features.slice(0, 3).map((feat) => (
                          <li key={feat} className="flex items-start gap-1.5">
                            <IconCheck
                              size={13}
                              className="mt-0.5 shrink-0 text-[var(--success)]"
                              aria-hidden
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    disabled={createOrderMutation.isPending}
                    onClick={() => void handleBuyPlan(plan)}
                    className="w-full font-semibold"
                  >
                    {createOrderMutation.isPending && selectedPlan?.code === plan.code
                      ? "Đang tạo mã VietQR…"
                      : "Thanh toán VietQR"}
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Xem bảng giá chi tiết và chọn gói PRO tại trang Nâng cấp tài khoản.
            </p>
          )}

          <DialogFooter className="gap-2 sm:justify-between">
            <Button variant="outline" size="sm" asChild onClick={() => onOpenChange(false)}>
              <Link href="/student/upgrade">
                <span>Xem so sánh &amp; tất cả gói</span>
                <IconArrowRight data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Để sau
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <VietQrCheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        order={activeOrder}
        title={selectedPlan ? `Thanh toán gói ${selectedPlan.name}` : undefined}
        onPaid={() => {
          onUpgraded?.()
        }}
        onCreateNewOrder={() => {
          if (selectedPlan) {
            void handleBuyPlan(selectedPlan)
          }
        }}
      />
    </>
  )
}
