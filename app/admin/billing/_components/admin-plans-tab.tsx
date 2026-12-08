"use client"

import * as React from "react"
import { IconEdit, IconPackage, IconPlus, IconPower } from "@tabler/icons-react"
import { toast } from "sonner"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError, TableSkeleton } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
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
import { Textarea } from "@/components/ui/textarea"
import { formatVnd } from "@/features/billing/lib/format-billing"
import {
  useAdminBillingPlansQuery,
  useCreateAdminPlanMutation,
  useUpdateAdminPlanMutation,
} from "@/hooks/use-billing"
import { formatApiError } from "@/lib/api/error-messages"
import {
  BILLING_PLAN_CODES,
  type BillingPlan,
  type BillingPlanCode,
  type BillingPlanType,
} from "@/lib/api/types/billing"

interface PlanFormState {
  code: BillingPlanCode
  name: string
  type: BillingPlanType
  durationDays: string
  gradingCredits: string
  priceVnd: string
  originalPriceVnd: string
  badge: string
  sortOrder: string
  featuresText: string
  isActive: boolean
}

const DEFAULT_FORM: PlanFormState = {
  code: "PRO_1M",
  name: "",
  type: "subscription",
  durationDays: "30",
  gradingCredits: "1",
  priceVnd: "199000",
  originalPriceVnd: "",
  badge: "",
  sortOrder: "1",
  featuresText: "",
  isActive: true,
}

export function AdminPlansTab() {
  const plansQuery = useAdminBillingPlansQuery()
  const createPlanMutation = useCreateAdminPlanMutation()
  const updatePlanMutation = useUpdateAdminPlanMutation()

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editingPlan, setEditingPlan] = React.useState<BillingPlan | null>(null)
  const [form, setForm] = React.useState<PlanFormState>(DEFAULT_FORM)

  const plans = plansQuery.data ?? []

  const openCreate = () => {
    const usedCodes = new Set(plans.map((p) => p.code))
    const nextCode =
      BILLING_PLAN_CODES.find((c) => !usedCodes.has(c)) ?? "PRO_1M"
    setEditingPlan(null)
    setForm({
      ...DEFAULT_FORM,
      code: nextCode,
      type: nextCode.startsWith("GRADING") ? "grading_pack" : "subscription",
    })
    setDialogOpen(true)
  }

  const openEdit = (plan: BillingPlan) => {
    setEditingPlan(plan)
    setForm({
      code: plan.code,
      name: plan.name,
      type: plan.type,
      durationDays: plan.durationDays ? String(plan.durationDays) : "",
      gradingCredits: plan.gradingCredits ? String(plan.gradingCredits) : "",
      priceVnd: String(plan.priceVnd),
      originalPriceVnd: plan.originalPriceVnd ? String(plan.originalPriceVnd) : "",
      badge: plan.badge ?? "",
      sortOrder: String(plan.sortOrder ?? 0),
      featuresText: (plan.features ?? []).join("\n"),
      isActive: plan.isActive,
    })
    setDialogOpen(true)
  }

  const handleToggleActive = async (plan: BillingPlan) => {
    const id = plan._id ?? plan.id
    if (!id) return
    try {
      await updatePlanMutation.mutateAsync({
        id,
        payload: { isActive: !plan.isActive },
      })
      toast.success(
        plan.isActive
          ? `Đã tạm ngưng bán gói ${plan.name}.`
          : `Đã kích hoạt lại gói ${plan.name}.`
      )
    } catch (err) {
      toast.error(formatApiError(err, "Không thể cập nhật trạng thái gói."))
    }
  }

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault()
    const priceVnd = Number(form.priceVnd)
    if (!Number.isFinite(priceVnd) || priceVnd < 0) {
      toast.error("Giá bán VND không hợp lệ.")
      return
    }
    const features = form.featuresText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)

    const originalPrice = form.originalPriceVnd.trim()
      ? Number(form.originalPriceVnd)
      : undefined
    const sortOrder = Number(form.sortOrder) || 0

    try {
      if (editingPlan) {
        const id = editingPlan._id ?? editingPlan.id
        if (!id) return
        await updatePlanMutation.mutateAsync({
          id,
          payload: {
            name: form.name.trim(),
            priceVnd: Math.round(priceVnd),
            originalPriceVnd:
              originalPrice !== undefined && Number.isFinite(originalPrice)
                ? Math.round(originalPrice)
                : null,
            badge: form.badge.trim() || null,
            features,
            isActive: form.isActive,
            sortOrder,
            ...(editingPlan.type === "subscription" && form.durationDays.trim()
              ? { durationDays: Math.max(1, Number(form.durationDays)) }
              : {}),
            ...(editingPlan.type === "grading_pack" && form.gradingCredits.trim()
              ? { gradingCredits: Math.max(1, Number(form.gradingCredits)) }
              : {}),
          },
        })
        toast.success("Đã cập nhật gói dịch vụ.")
      } else {
        await createPlanMutation.mutateAsync({
          code: form.code,
          name: form.name.trim(),
          type: form.type,
          priceVnd: Math.round(priceVnd),
          ...(originalPrice !== undefined && Number.isFinite(originalPrice)
            ? { originalPriceVnd: Math.round(originalPrice) }
            : {}),
          ...(form.badge.trim() ? { badge: form.badge.trim() } : {}),
          features,
          isActive: form.isActive,
          sortOrder,
          ...(form.type === "subscription" && form.durationDays.trim()
            ? { durationDays: Math.max(1, Number(form.durationDays)) }
            : {}),
          ...(form.type === "grading_pack" && form.gradingCredits.trim()
            ? { gradingCredits: Math.max(1, Number(form.gradingCredits)) }
            : {}),
        })
        toast.success("Đã tạo gói dịch vụ mới.")
      }
      setDialogOpen(false)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể lưu thông tin gói dịch vụ."))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Quản lý giá bán, thời hạn và trạng thái hiển thị của các gói PRO &amp; lượt
          chấm giáo viên.
        </p>
        <Button type="button" size="sm" onClick={openCreate}>
          <IconPlus data-icon="inline-start" aria-hidden />
          <span>Thêm gói mới</span>
        </Button>
      </div>

      {plansQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : plansQuery.isError ? (
        <QueryError
          error={plansQuery.error}
          onRetry={() => void plansQuery.refetch()}
        />
      ) : plans.length === 0 ? (
        <EmptyState
          icon={IconPackage}
          title="Chưa có gói dịch vụ nào"
          description="Tạo gói nâng cấp PRO hoặc gói lượt chấm giáo viên để mở bán qua VietQR."
        />
      ) : (
        <Card padding="none">
          <div
            tabIndex={0}
            role="region"
            aria-label="Danh sách gói dịch vụ"
            className="overflow-x-auto"
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã gói</TableHead>
                  <TableHead>Tên gói</TableHead>
                  <TableHead>Loại / Quyền lợi</TableHead>
                  <TableHead>Giá bán</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plans.map((plan) => (
                  <TableRow key={plan.code}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {plan.code}
                    </TableCell>
                    <TableCell className="text-xs font-medium">
                      <div className="flex items-center gap-2">
                        <span>{plan.name}</span>
                        {plan.badge && <Badge variant="pending">{plan.badge}</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {plan.type === "subscription"
                        ? `PRO ${plan.durationDays ?? 30} ngày`
                        : `${plan.gradingCredits ?? 1} lượt chấm GV`}
                    </TableCell>
                    <TableCell className="font-mono text-xs tabular-nums">
                      <span className="font-semibold text-foreground">
                        {formatVnd(plan.priceVnd)}
                      </span>
                      {plan.originalPriceVnd &&
                        plan.originalPriceVnd > plan.priceVnd && (
                          <span className="ml-1.5 text-[11px] text-muted-foreground line-through">
                            {formatVnd(plan.originalPriceVnd)}
                          </span>
                        )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={plan.isActive ? "success" : "neutral"} withDot>
                        {plan.isActive ? "Đang mở bán" : "Tạm ngưng"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(plan)}
                          className="h-7 px-2.5 text-xs"
                        >
                          <IconEdit size={13} aria-hidden />
                          <span>Chỉnh sửa</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={updatePlanMutation.isPending}
                          onClick={() => void handleToggleActive(plan)}
                          className="h-7 px-2.5 text-xs"
                        >
                          <IconPower size={13} aria-hidden />
                          <span>
                            {plan.isActive ? "Tạm ngưng bán" : "Kích hoạt lại"}
                          </span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* Create / Edit Plan Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-semibold">
              {editingPlan
                ? `Chỉnh sửa gói ${editingPlan.code}`
                : "Thêm gói dịch vụ mới"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Cấu hình giá VND, nhãn nổi bật và mô tả quyền lợi hiển thị cho học
              viên.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSavePlan(e)} className="flex flex-col gap-3">
            {!editingPlan && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-foreground">
                    Mã gói chuẩn
                  </label>
                  <Select
                    value={form.code}
                    onValueChange={(v) =>
                      setForm((prev) => ({
                        ...prev,
                        code: v as BillingPlanCode,
                        type: v.startsWith("GRADING")
                          ? "grading_pack"
                          : "subscription",
                      }))
                    }
                  >
                    <SelectTrigger className="w-full text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {BILLING_PLAN_CODES.map((code) => (
                        <SelectItem key={code} value={code}>
                          {code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-foreground">
                    Loại gói
                  </label>
                  <Select
                    value={form.type}
                    onValueChange={(v) =>
                      setForm((prev) => ({
                        ...prev,
                        type: v as BillingPlanType,
                      }))
                    }
                  >
                    <SelectTrigger className="w-full text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="subscription">Gói PRO</SelectItem>
                      <SelectItem value="grading_pack">Gói lượt chấm GV</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label
                htmlFor="plan-name-input"
                className="text-xs font-medium text-foreground"
              >
                Tên gói hiển thị
              </label>
              <Input
                id="plan-name-input"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Ví dụ: PRO 3 tháng"
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="plan-price-input"
                  className="text-xs font-medium text-foreground"
                >
                  Giá bán (VND)
                </label>
                <Input
                  id="plan-price-input"
                  type="number"
                  min={0}
                  required
                  value={form.priceVnd}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, priceVnd: e.target.value }))
                  }
                  className="font-mono text-xs tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="plan-original-price-input"
                  className="text-xs font-medium text-foreground"
                >
                  Giá gốc gạch ngang (tuỳ chọn)
                </label>
                <Input
                  id="plan-original-price-input"
                  type="number"
                  min={0}
                  value={form.originalPriceVnd}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, originalPriceVnd: e.target.value }))
                  }
                  className="font-mono text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {form.type === "subscription" ? (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="plan-duration-input"
                    className="text-xs font-medium text-foreground"
                  >
                    Số ngày
                  </label>
                  <Input
                    id="plan-duration-input"
                    type="number"
                    min={1}
                    value={form.durationDays}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, durationDays: e.target.value }))
                    }
                    className="font-mono text-xs tabular-nums"
                  />
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="plan-credits-input"
                    className="text-xs font-medium text-foreground"
                  >
                    Số lượt chấm
                  </label>
                  <Input
                    id="plan-credits-input"
                    type="number"
                    min={1}
                    value={form.gradingCredits}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, gradingCredits: e.target.value }))
                    }
                    className="font-mono text-xs tabular-nums"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="plan-badge-input"
                  className="text-xs font-medium text-foreground"
                >
                  Nhãn nổi bật
                </label>
                <Input
                  id="plan-badge-input"
                  value={form.badge}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, badge: e.target.value }))
                  }
                  placeholder="Phổ biến / Tốt nhất"
                  className="text-xs"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="plan-sort-input"
                  className="text-xs font-medium text-foreground"
                >
                  Thứ tự
                </label>
                <Input
                  id="plan-sort-input"
                  type="number"
                  min={0}
                  value={form.sortOrder}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, sortOrder: e.target.value }))
                  }
                  className="font-mono text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="plan-features-input"
                className="text-xs font-medium text-foreground"
              >
                Quyền lợi (mỗi dòng một mục)
              </label>
              <Textarea
                id="plan-features-input"
                rows={4}
                value={form.featuresText}
                onChange={(e) =>
                  setForm((p) => ({ ...p, featuresText: e.target.value }))
                }
                placeholder="Nhập danh sách quyền lợi nổi bật…"
                className="text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDialogOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={
                  createPlanMutation.isPending || updatePlanMutation.isPending
                }
              >
                {createPlanMutation.isPending || updatePlanMutation.isPending
                  ? "Đang lưu…"
                  : "Lưu gói dịch vụ"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
