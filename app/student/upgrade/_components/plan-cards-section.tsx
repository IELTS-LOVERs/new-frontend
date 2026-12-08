"use client"

import { IconAward, IconCheck, IconCrown, IconQrcode } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { formatVnd } from "@/features/billing/lib/format-billing"
import type { BillingPlan } from "@/lib/api/types/billing"
import { cn } from "@/lib/utils"

interface PlanCardsSectionProps {
  plans: BillingPlan[]
  pendingPlanCode: string | null
  onSelectPlan: (plan: BillingPlan) => void
}

function computeSavingsPct(priceVnd: number, originalPriceVnd?: number | null): number | null {
  if (!originalPriceVnd || originalPriceVnd <= priceVnd) return null
  return Math.round(((originalPriceVnd - priceVnd) / originalPriceVnd) * 100)
}

export function PlanCardsSection({
  plans,
  pendingPlanCode,
  onSelectPlan,
}: PlanCardsSectionProps) {
  const subscriptionPlans = plans.filter((p) => p.type === "subscription")
  const gradingPlans = plans.filter((p) => p.type === "grading_pack")

  return (
    <div className="flex flex-col gap-6">
      {subscriptionPlans.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <IconCrown size={18} className="text-[var(--brand-brass)]" aria-hidden />
              <h2 className="font-heading text-base font-semibold text-foreground">
                Gói nâng cấp tài khoản PRO
              </h2>
            </div>
            <span className="text-xs text-muted-foreground">
              Gia hạn cộng dồn ngày nếu tài khoản đang còn hạn PRO
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {subscriptionPlans.map((plan) => {
              const savingsPct = computeSavingsPct(plan.priceVnd, plan.originalPriceVnd)
              const isHighlighted =
                plan.code === "PRO_3M" || plan.code === "PRO_12M"
              const isPending = pendingPlanCode === plan.code

              return (
                <Card
                  key={plan.code}
                  className={cn(
                    "flex flex-col justify-between transition-colors",
                    isHighlighted &&
                      "border-primary/45 bg-primary-soft/20"
                  )}
                >
                  <div>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="font-heading text-base font-bold">
                          {plan.name}
                        </CardTitle>
                        {plan.badge && <Badge variant="pending">{plan.badge}</Badge>}
                      </div>
                      {plan.durationDays && (
                        <p className="text-xs text-muted-foreground">
                          Thời hạn {plan.durationDays} ngày
                        </p>
                      )}
                    </CardHeader>

                    <CardContent className="flex flex-col gap-3">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-sans text-2xl font-bold tracking-tight text-primary tabular-nums">
                          {formatVnd(plan.priceVnd)}
                        </span>
                        {plan.originalPriceVnd &&
                          plan.originalPriceVnd > plan.priceVnd && (
                            <span className="text-xs text-muted-foreground line-through tabular-nums">
                              {formatVnd(plan.originalPriceVnd)}
                            </span>
                          )}
                        {savingsPct && savingsPct > 0 && (
                          <Badge variant="success" className="text-[10px] tabular-nums">
                            -{savingsPct}%
                          </Badge>
                        )}
                      </div>

                      <ul className="space-y-1.5 text-xs text-text-secondary">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-1.5">
                            <IconCheck
                              size={14}
                              className="mt-0.5 shrink-0 text-[var(--success)]"
                              aria-hidden
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </div>

                  <CardFooter className="pt-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={isHighlighted ? "default" : "outline"}
                      disabled={Boolean(pendingPlanCode)}
                      onClick={() => onSelectPlan(plan)}
                      className="w-full font-semibold"
                    >
                      <IconQrcode data-icon="inline-start" aria-hidden />
                      <span>
                        {isPending ? "Đang tạo mã QR…" : "Thanh toán VietQR"}
                      </span>
                    </Button>
                  </CardFooter>
                </Card>
              )
            })}
          </div>
        </section>
      )}

      {gradingPlans.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <IconAward size={18} className="text-primary" aria-hidden />
              <h2 className="font-heading text-base font-semibold text-foreground">
                Gói lượt Giáo viên chấm Writing &amp; Speaking
              </h2>
            </div>
            <span className="text-xs text-muted-foreground">
              Lượt chấm không hết hạn, dùng cho mọi bài luyện tập Writing hoặc Speaking
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {gradingPlans.map((plan) => {
              const isPending = pendingPlanCode === plan.code
              return (
                <Card key={plan.code} className="flex flex-col justify-between">
                  <div>
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="font-heading text-base font-bold">
                          {plan.name}
                        </CardTitle>
                        {plan.badge && <Badge variant="pending">{plan.badge}</Badge>}
                      </div>
                      {plan.gradingCredits && (
                        <p className="text-xs text-muted-foreground">
                          Cộng ngay {plan.gradingCredits} lượt gửi giáo viên chấm
                        </p>
                      )}
                    </CardHeader>

                    <CardContent className="flex flex-col gap-3">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-sans text-2xl font-bold tracking-tight text-primary tabular-nums">
                          {formatVnd(plan.priceVnd)}
                        </span>
                        {plan.originalPriceVnd &&
                          plan.originalPriceVnd > plan.priceVnd && (
                            <span className="text-xs text-muted-foreground line-through tabular-nums">
                              {formatVnd(plan.originalPriceVnd)}
                            </span>
                          )}
                      </div>

                      <ul className="space-y-1.5 text-xs text-text-secondary">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-1.5">
                            <IconCheck
                              size={14}
                              className="mt-0.5 shrink-0 text-[var(--success)]"
                              aria-hidden
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </div>

                  <CardFooter className="pt-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={Boolean(pendingPlanCode)}
                      onClick={() => onSelectPlan(plan)}
                      className="w-full font-semibold"
                    >
                      <IconQrcode data-icon="inline-start" aria-hidden />
                      <span>{isPending ? "Đang tạo mã QR…" : "Mua lượt chấm"}</span>
                    </Button>
                  </CardFooter>
                </Card>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
