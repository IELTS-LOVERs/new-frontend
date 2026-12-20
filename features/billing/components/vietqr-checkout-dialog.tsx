"use client"

import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  IconAlertTriangle,
  IconCheck,
  IconCircleCheck,
  IconClock,
  IconCopy,
  IconQrcode,
  IconRefresh,
  IconX,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import {
  useCancelOrderMutation,
  useOrderPollingQuery,
  useSyncBillingAuthState,
} from "@/hooks/use-billing"
import { formatApiError } from "@/lib/api/error-messages"
import { queryKeys } from "@/lib/api/query-keys"
import type { PaymentOrder } from "@/lib/api/types/billing"
import {
  formatCountdownMs,
  formatVnd,
  ORDER_STATUS_META,
} from "../lib/format-billing"

export interface VietQrCheckoutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: PaymentOrder | null
  title?: string
  onPaid?: (order: PaymentOrder) => void
  onOrderUpdated?: (order: PaymentOrder) => void
  onCreateNewOrder?: () => void
}

function CopyableFieldRow({
  label,
  value,
  copyValue,
  copyAriaLabel,
  mono = false,
  highlight = false,
}: {
  label: string
  value: string
  copyValue?: string
  copyAriaLabel?: string
  mono?: boolean
  highlight?: boolean
}) {
  const [copied, setCopied] = React.useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyValue ?? value)
      setCopied(true)
      toast.success(`Đã sao chép ${label.toLowerCase()}`)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error("Không thể sao chép. Vui lòng chọn và sao chép thủ công.")
    }
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-bg-subtle/60 px-3 py-2">
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-medium text-muted-foreground">{label}</div>
        <div
          className={
            highlight
              ? "truncate font-mono text-sm font-bold text-primary tabular-nums"
              : mono
                ? "truncate font-mono text-xs font-semibold text-foreground tabular-nums"
                : "truncate text-xs font-semibold text-foreground"
          }
        >
          {value}
        </div>
      </div>
      {copyAriaLabel && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={copyAriaLabel}
          onClick={() => void handleCopy()}
          className="h-7 shrink-0 gap-1 px-2 text-[11px]"
        >
          {copied ? (
            <>
              <IconCheck size={13} className="text-[var(--success)]" aria-hidden />
              <span>Đã sao chép</span>
            </>
          ) : (
            <>
              <IconCopy size={13} aria-hidden />
              <span>Sao chép</span>
            </>
          )}
        </Button>
      )}
    </div>
  )
}

export function VietQrCheckoutDialog({
  open,
  onOpenChange,
  order,
  title = "Thanh toán qua VietQR (SePay)",
  onPaid,
  onOrderUpdated,
  onCreateNewOrder,
}: VietQrCheckoutDialogProps) {
  const queryClient = useQueryClient()
  const syncAuth = useSyncBillingAuthState()
  const cancelMutation = useCancelOrderMutation()

  const orderCode = open && order ? order.orderCode : null
  const pollQuery = useOrderPollingQuery(orderCode, open && Boolean(orderCode))
  const activeOrder = pollQuery.data ?? order

  const [failedQrUrl, setFailedQrUrl] = React.useState<string | null>(null)
  const [nowMs, setNowMs] = React.useState(() => Date.now())
  const paidHandledRef = React.useRef<string | null>(null)
  const lastUpdatedStatusRef = React.useRef<string | null>(null)

  const qrFailed = Boolean(
    activeOrder?.qrImageUrl && failedQrUrl === activeOrder.qrImageUrl
  )

  const effectiveStatus = React.useMemo(() => {
    if (!activeOrder) return "pending"
    if (
      activeOrder.status === "pending" &&
      activeOrder.expiresAt &&
      new Date(activeOrder.expiresAt).getTime() <= nowMs
    ) {
      return "expired" as const
    }
    return activeOrder.status
  }, [activeOrder, nowMs])

  React.useEffect(() => {
    if (!open || !activeOrder || effectiveStatus !== "pending") return
    const timer = setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => clearInterval(timer)
  }, [open, activeOrder, effectiveStatus])

  React.useEffect(() => {
    if (!activeOrder) return
    const statusKey = `${activeOrder.orderCode}:${activeOrder.status}`
    if (lastUpdatedStatusRef.current !== statusKey) {
      lastUpdatedStatusRef.current = statusKey
      onOrderUpdated?.(activeOrder)
    }
  }, [activeOrder, onOrderUpdated])

  React.useEffect(() => {
    if (!open || !activeOrder || activeOrder.status !== "paid") return
    if (paidHandledRef.current === activeOrder.orderCode) return
    paidHandledRef.current = activeOrder.orderCode

    void syncAuth()
    if (activeOrder.targetAttemptId) {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.attempts.result(activeOrder.targetAttemptId),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.billing.gradingRequests(activeOrder.targetAttemptId),
      })
    }
    void queryClient.invalidateQueries({ queryKey: queryKeys.courses.all })
    if (activeOrder.itemType === "plan") {
      void queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.lesson.all })
    }
    onPaid?.(activeOrder)
  }, [open, activeOrder, syncAuth, queryClient, onPaid])

  if (!activeOrder) return null

  const expiresMs = new Date(activeOrder.expiresAt).getTime()
  const remainingMs = Math.max(0, expiresMs - nowMs)
  const statusMeta = ORDER_STATUS_META[effectiveStatus] ?? ORDER_STATUS_META.pending
  const hasBankConfig = Boolean(
    activeOrder.bankInfo?.bankCode && activeOrder.bankInfo?.accountNumber
  )

  const handleCancelOrder = async () => {
    try {
      const cancelled = await cancelMutation.mutateAsync(activeOrder.orderCode)
      onOrderUpdated?.(cancelled)
      toast.success("Đã hủy đơn thanh toán.")
      onOpenChange(false)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể hủy đơn thanh toán."))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusMeta.variant} withDot>
              {statusMeta.label}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              Mã đơn: {activeOrder.orderCode}
            </span>
          </div>
          <DialogTitle className="font-heading text-lg font-semibold">
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Quét mã VietQR bằng ứng dụng ngân hàng hoặc chuyển khoản đúng số tiền và
            nội dung để hệ thống tự động kích hoạt sau vài giây.
          </DialogDescription>
        </DialogHeader>

        {effectiveStatus === "paid" ? (
          <Alert className="border-[var(--success-border)] bg-[var(--success-bg)]">
            <IconCircleCheck className="text-[var(--success)]" aria-hidden />
            <AlertTitle className="text-[var(--success)]">
              Thanh toán thành công!
            </AlertTitle>
            <AlertDescription className="text-xs text-foreground">
              Hệ thống đã ghi nhận giao dịch{" "}
              <strong className="font-mono">{activeOrder.orderCode}</strong> (
              {formatVnd(activeOrder.amountVnd)}) và kích hoạt quyền lợi cho tài
              khoản của bạn.
            </AlertDescription>
          </Alert>
        ) : effectiveStatus === "amount_mismatch" ? (
          <Alert variant="destructive">
            <IconAlertTriangle aria-hidden />
            <AlertTitle>Số tiền chuyển khoản chưa khớp</AlertTitle>
            <AlertDescription className="text-xs">
              Hệ thống nhận được giao dịch cho mã đơn{" "}
              <strong className="font-mono">{activeOrder.orderCode}</strong> nhưng số
              tiền chưa khớp với {formatVnd(activeOrder.amountVnd)}. Vui lòng liên hệ
              quản trị viên kèm mã đơn để được kiểm tra và kích hoạt thủ công.
            </AlertDescription>
          </Alert>
        ) : effectiveStatus === "expired" ? (
          <Alert className="border-[var(--warning-border)] bg-[var(--warning-bg)]">
            <IconClock className="text-[var(--warning)]" aria-hidden />
            <AlertTitle className="text-[var(--warning)]">
              Đơn thanh toán đã hết hạn
            </AlertTitle>
            <AlertDescription className="flex flex-col gap-2.5 text-xs text-foreground">
              <span>
                Đơn <strong className="font-mono">{activeOrder.orderCode}</strong> đã
                quá thời hạn giữ mã 15 phút. Vui lòng tạo đơn mới để lấy mã QR khác
                trước khi chuyển khoản.
              </span>
              {onCreateNewOrder && (
                <div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      onOpenChange(false)
                      onCreateNewOrder()
                    }}
                  >
                    <IconRefresh data-icon="inline-start" aria-hidden />
                    <span>Tạo đơn mới</span>
                  </Button>
                </div>
              )}
            </AlertDescription>
          </Alert>
        ) : effectiveStatus === "cancelled" ? (
          <Alert>
            <IconX aria-hidden />
            <AlertTitle>Đơn thanh toán đã bị hủy</AlertTitle>
            <AlertDescription className="text-xs">
              Bạn đã hủy đơn hàng này. Hãy tạo đơn mới nếu muốn tiếp tục thanh toán.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[208px_minmax(0,1fr)]">
            {/* QR panel */}
            <div className="flex flex-col items-center justify-between gap-3 rounded-lg border border-border bg-bg-subtle/50 p-3 text-center">
              <div className="flex aspect-square w-full max-w-[180px] items-center justify-center overflow-hidden rounded-md border border-border bg-white p-2">
                {hasBankConfig && activeOrder.qrImageUrl && !qrFailed ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeOrder.qrImageUrl}
                    alt={`Mã QR thanh toán đơn ${activeOrder.orderCode}`}
                    className="h-full w-full object-contain"
                    onError={() => setFailedQrUrl(activeOrder.qrImageUrl)}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 px-2 text-center text-xs text-muted-foreground">
                    <IconQrcode size={28} aria-hidden />
                    <span>
                      {hasBankConfig
                        ? "Không tải được ảnh QR. Hãy chuyển khoản theo thông tin bên cạnh."
                        : "Chưa cấu hình tài khoản ngân hàng nhận VietQR."}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex w-full flex-col gap-1">
                <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-foreground">
                  <IconClock size={14} className="text-[var(--pending)]" aria-hidden />
                  <span>Còn lại:</span>
                  <span className="font-mono font-bold text-[var(--pending)] tabular-nums">
                    {formatCountdownMs(remainingMs)}
                  </span>
                </div>
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                  <Spinner className="size-3" />
                  <span>Đang chờ xác nhận tự động…</span>
                </div>
              </div>
            </div>

            {/* Bank details */}
            <div className="flex flex-col gap-2">
              <CopyableFieldRow
                label="Ngân hàng"
                value={activeOrder.bankInfo.bankCode || "Chưa cấu hình"}
              />
              <CopyableFieldRow
                label="Số tài khoản"
                value={activeOrder.bankInfo.accountNumber || "Chưa cấu hình"}
                copyValue={activeOrder.bankInfo.accountNumber}
                copyAriaLabel={
                  activeOrder.bankInfo.accountNumber
                    ? "Sao chép số tài khoản"
                    : undefined
                }
                mono
              />
              <CopyableFieldRow
                label="Chủ tài khoản"
                value={activeOrder.bankInfo.accountName || "Chưa cấu hình"}
              />
              <CopyableFieldRow
                label="Số tiền cần chuyển"
                value={formatVnd(activeOrder.amountVnd)}
                copyValue={String(activeOrder.amountVnd)}
                copyAriaLabel="Sao chép số tiền"
                highlight
              />
              <CopyableFieldRow
                label="Nội dung chuyển khoản (bắt buộc giữ nguyên)"
                value={activeOrder.bankInfo.transferContent}
                copyValue={activeOrder.bankInfo.transferContent}
                copyAriaLabel="Sao chép nội dung chuyển khoản"
                mono
                highlight
              />
            </div>
          </div>
        )}

        <Separator />

        <DialogFooter className="flex-wrap items-center justify-between gap-2 sm:justify-between">
          {effectiveStatus === "pending" ? (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={cancelMutation.isPending}
                onClick={() => void handleCancelOrder()}
                className="text-muted-foreground hover:text-destructive"
              >
                {cancelMutation.isPending ? "Đang hủy…" : "Hủy đơn hàng"}
              </Button>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pollQuery.isFetching}
                  onClick={() => void pollQuery.refetch()}
                >
                  <IconRefresh data-icon="inline-start" aria-hidden />
                  <span>Kiểm tra giao dịch</span>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                >
                  Đóng
                </Button>
              </div>
            </>
          ) : (
            <Button
              type="button"
              variant="default"
              size="sm"
              className="ml-auto"
              onClick={() => onOpenChange(false)}
            >
              Đóng
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
