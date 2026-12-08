"use client"

import * as React from "react"
import {
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconReceipt,
  IconSearch,
  IconX,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError, TableSkeleton } from "@/components/shared/query-states"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import {
  formatVnd,
  ORDER_STATUS_META,
  PAID_SOURCE_LABEL,
} from "@/features/billing/lib/format-billing"
import {
  useAdminBillingOrdersQuery,
  useConfirmAdminOrderMutation,
} from "@/hooks/use-billing"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  PaymentOrder,
  PaymentOrderItemType,
  PaymentOrderStatus,
  PaymentOrderUserRef,
} from "@/lib/api/types/billing"
import { formatDate } from "@/lib/format"

function getUserDisplay(userId: PaymentOrder["userId"]): {
  name: string
  email: string
} {
  if (userId && typeof userId === "object") {
    const ref = userId as PaymentOrderUserRef
    return {
      name: ref.fullName || "Học viên",
      email: ref.email || "",
    }
  }
  return { name: String(userId ?? "—"), email: "" }
}

export function AdminOrdersTab() {
  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<string>("all")
  const [itemTypeFilter, setItemTypeFilter] = React.useState<string>("all")
  const [page, setPage] = React.useState(1)

  const [confirmTarget, setConfirmTarget] = React.useState<PaymentOrder | null>(null)
  const [confirmNote, setConfirmNote] = React.useState("")

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const ordersQuery = useAdminBillingOrdersQuery({
    page,
    limit: 20,
    status:
      statusFilter !== "all" ? (statusFilter as PaymentOrderStatus) : undefined,
    itemType:
      itemTypeFilter !== "all"
        ? (itemTypeFilter as PaymentOrderItemType)
        : undefined,
    search: debouncedSearch || undefined,
  })

  const confirmMutation = useConfirmAdminOrderMutation()

  const orders = ordersQuery.data?.items ?? []
  const meta = ordersQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1

  const handleConfirmSubmit = async () => {
    if (!confirmTarget) return
    try {
      await confirmMutation.mutateAsync({
        orderCode: confirmTarget.orderCode,
        note: confirmNote.trim() || undefined,
      })
      toast.success(`Đã xác nhận thanh toán đơn ${confirmTarget.orderCode}.`)
      setConfirmTarget(null)
      setConfirmNote("")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể xác nhận đơn thanh toán."))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Filter Bar */}
      <Card padding="compact">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <IconSearch
              size={15}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm mã đơn, mã giao dịch, email…"
              aria-label="Tìm kiếm đơn thanh toán"
              className="h-9 pr-8 pl-8 text-xs"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Xóa tìm kiếm"
                onClick={() => setSearchInput("")}
                className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <IconX size={14} aria-hidden />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v)
                setPage(1)
              }}
            >
              <SelectTrigger size="sm" aria-label="Lọc trạng thái đơn">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                <SelectItem value="pending">Chờ thanh toán</SelectItem>
                <SelectItem value="amount_mismatch">Lệch số tiền</SelectItem>
                <SelectItem value="paid">Đã thanh toán</SelectItem>
                <SelectItem value="expired">Hết hạn</SelectItem>
                <SelectItem value="cancelled">Đã hủy</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={itemTypeFilter}
              onValueChange={(v) => {
                setItemTypeFilter(v)
                setPage(1)
              }}
            >
              <SelectTrigger size="sm" aria-label="Lọc loại đơn">
                <SelectValue placeholder="Loại sản phẩm" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả loại</SelectItem>
                <SelectItem value="plan">Gói PRO / Lượt chấm</SelectItem>
                <SelectItem value="course">Khóa học</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      {ordersQuery.isLoading ? (
        <TableSkeleton rows={6} />
      ) : ordersQuery.isError ? (
        <QueryError
          error={ordersQuery.error}
          onRetry={() => void ordersQuery.refetch()}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={IconReceipt}
          title="Không có đơn thanh toán phù hợp"
          description="Thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm."
        />
      ) : (
        <Card padding="none">
          <div
            tabIndex={0}
            role="region"
            aria-label="Danh sách đơn thanh toán"
            className="overflow-x-auto"
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã đơn</TableHead>
                  <TableHead>Học viên</TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Số tiền</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Nguồn / Thời gian</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => {
                  const statusMeta =
                    ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending
                  const userInfo = getUserDisplay(order.userId)
                  const canConfirm =
                    order.status === "pending" ||
                    order.status === "amount_mismatch" ||
                    order.status === "expired"

                  return (
                    <TableRow key={order.orderCode}>
                      <TableCell className="font-mono text-xs font-semibold tabular-nums">
                        <div>{order.orderCode}</div>
                        {order.referenceCode && (
                          <div className="text-[11px] font-normal text-muted-foreground">
                            Mã tham chiếu: {order.referenceCode}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium text-foreground">
                          {userInfo.name}
                        </div>
                        {userInfo.email && (
                          <div className="text-[11px] text-muted-foreground">
                            {userInfo.email}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium text-foreground">
                          {order.planCode ?? order.itemId}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {order.itemType === "course" ? "Khóa học" : "Gói dịch vụ"}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold tabular-nums">
                        {formatVnd(order.amountVnd)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusMeta.variant} withDot>
                          {statusMeta.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <div>
                          {order.paidSource
                            ? (PAID_SOURCE_LABEL[order.paidSource] ??
                              order.paidSource)
                            : "Chưa đối soát"}
                        </div>
                        <div className="font-mono text-[11px] tabular-nums">
                          {formatDate(order.paidAt ?? order.createdAt)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {canConfirm ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setConfirmTarget(order)
                              setConfirmNote("")
                            }}
                            className="h-7 px-2.5 text-xs"
                          >
                            <IconCheck size={13} aria-hidden />
                            <span>Xác nhận thủ công</span>
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Trang {page} / {totalPages} ({meta?.total ?? orders.length} đơn)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Trang trước"
                >
                  <IconChevronLeft size={14} aria-hidden />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Trang sau"
                >
                  <IconChevronRight size={14} aria-hidden />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Manual confirm AlertDialog */}
      <AlertDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận thanh toán thủ công?</AlertDialogTitle>
            <AlertDialogDescription>
              Đánh dấu đơn{" "}
              <strong className="font-mono">{confirmTarget?.orderCode}</strong> (
              {formatVnd(confirmTarget?.amountVnd)}) là đã thanh toán và tự động
              kích hoạt quyền lợi cho học viên.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="admin-confirm-order-note"
              className="text-xs font-medium text-foreground"
            >
              Ghi chú đối soát (khuyến nghị)
            </label>
            <Textarea
              id="admin-confirm-order-note"
              aria-label="Ghi chú đối soát"
              rows={2}
              maxLength={500}
              value={confirmNote}
              onChange={(e) => setConfirmNote(e.target.value)}
              placeholder="Ví dụ: Đã kiểm tra sao kê ngân hàng / nhận tiền mặt trực tiếp…"
              className="text-xs"
            />
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={confirmMutation.isPending}>
              Hủy
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={confirmMutation.isPending}
              onClick={(e) => {
                e.preventDefault()
                void handleConfirmSubmit()
              }}
            >
              {confirmMutation.isPending
                ? "Đang xác nhận…"
                : "Xác nhận đã thu tiền"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
