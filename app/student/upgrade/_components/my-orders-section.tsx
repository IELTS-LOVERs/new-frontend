"use client"

import { IconQrcode, IconReceipt } from "@tabler/icons-react"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError, TableSkeleton } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatVnd, ORDER_STATUS_META } from "@/features/billing/lib/format-billing"
import type { PaymentOrder } from "@/lib/api/types/billing"
import { formatDate } from "@/lib/format"

interface MyOrdersSectionProps {
  orders: PaymentOrder[]
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  onOpenOrderQr: (order: PaymentOrder) => void
}

export function MyOrdersSection({
  orders,
  isLoading,
  isError,
  error,
  onRetry,
  onOpenOrderQr,
}: MyOrdersSectionProps) {
  return (
    <Card>
      <CardHeader className="border-b border-border pb-3">
        <CardTitle className="flex items-center gap-2 font-heading text-base font-semibold">
          <IconReceipt size={18} className="text-primary" aria-hidden />
          <span>Lịch sử đơn thanh toán của bạn</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 sm:p-5">
        {isLoading ? (
          <TableSkeleton rows={3} />
        ) : isError ? (
          <QueryError error={error} onRetry={onRetry} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={IconReceipt}
            title="Chưa có giao dịch nào"
            description="Khi bạn tạo đơn thanh toán gói PRO hoặc lượt chấm giáo viên qua VietQR, lịch sử đơn hàng sẽ hiển thị tại đây."
          />
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Lịch sử đơn thanh toán"
            className="overflow-x-auto"
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã đơn</TableHead>
                  <TableHead>Gói / Sản phẩm</TableHead>
                  <TableHead>Số tiền</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Thời gian</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => {
                  const statusMeta =
                    ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending
                  const isPending = order.status === "pending"

                  return (
                    <TableRow key={order.orderCode}>
                      <TableCell className="font-mono text-xs font-semibold tabular-nums">
                        {order.orderCode}
                      </TableCell>
                      <TableCell className="text-xs font-medium">
                        {order.planCode ?? order.itemId}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold tabular-nums">
                        {formatVnd(order.amountVnd)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusMeta.variant} withDot>
                          {statusMeta.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                        {formatDate(order.paidAt ?? order.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        {isPending ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onOpenOrderQr(order)}
                            className="h-7 px-2.5 text-xs"
                          >
                            <IconQrcode size={13} aria-hidden />
                            <span>Mở mã QR</span>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => onOpenOrderQr(order)}
                            className="h-7 px-2.5 text-xs text-muted-foreground"
                          >
                            Chi tiết
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
