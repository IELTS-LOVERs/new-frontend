"use client"

import * as React from "react"
import { QueryClientContext } from "@tanstack/react-query"
import {
  IconAward,
  IconCheck,
  IconClock,
  IconSend,
  IconSparkles,
  IconX,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError } from "@/components/shared/query-states"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  useBillingPlansQuery,
  useCancelGradingRequestMutation,
  useCreateGradingRequestMutation,
  useCreatePaymentOrderMutation,
  useMyGradingRequestsQuery,
} from "@/hooks/use-billing"
import { formatApiError } from "@/lib/api/error-messages"
import type { AttemptGradingRequestSummary } from "@/lib/api/types/attempt"
import type {
  BillingPlan,
  PaymentOrder,
  TeacherGradingRequest,
  TeacherGradingSkill,
} from "@/lib/api/types/billing"
import { useAuthStore } from "@/stores/auth.store"
import { formatVnd, GRADING_STATUS_META } from "../lib/format-billing"
import { VietQrCheckoutDialog } from "./vietqr-checkout-dialog"

export interface BookTeacherGradingButtonProps {
  attemptId: string
  skill: TeacherGradingSkill
  hasHumanReview: boolean
  isScoreHidden?: boolean
  initialRequests?: AttemptGradingRequestSummary[]
  className?: string
}

const ACTIVE_STATUSES = new Set(["pending_assignment", "queued", "assigned"])

export function BookTeacherGradingButton(props: BookTeacherGradingButtonProps) {
  const queryClient = React.useContext(QueryClientContext)
  const user = useAuthStore((s) => s.user)

  if (!queryClient || !user || user.role !== "student") {
    return null
  }
  if (props.hasHumanReview || props.isScoreHidden || !props.attemptId) {
    return null
  }

  return <BookTeacherGradingButtonInner {...props} />
}

function BookTeacherGradingButtonInner({
  attemptId,
  skill,
  initialRequests,
  className,
}: BookTeacherGradingButtonProps) {
  const user = useAuthStore((s) => s.user)
  const gradingCredits = user?.gradingCredits ?? 0

  const requestsQuery = useMyGradingRequestsQuery(attemptId, Boolean(attemptId))
  const plansQuery = useBillingPlansQuery(false)
  const createRequestMutation = useCreateGradingRequestMutation()
  const cancelRequestMutation = useCancelGradingRequestMutation(attemptId)
  const createOrderMutation = useCreatePaymentOrderMutation()

  const [confirmUseCreditOpen, setConfirmUseCreditOpen] = React.useState(false)
  const [confirmCancelOpen, setConfirmCancelOpen] = React.useState(false)
  const [buyPackOpen, setBuyPackOpen] = React.useState(false)
  const [studentNote, setStudentNote] = React.useState("")
  const [selectedPack, setSelectedPack] = React.useState<BillingPlan | null>(null)
  const [checkoutOrder, setCheckoutOrder] = React.useState<PaymentOrder | null>(null)
  const [checkoutOpen, setCheckoutOpen] = React.useState(false)

  const activeRequest = React.useMemo(() => {
    const serverRows: Array<TeacherGradingRequest | AttemptGradingRequestSummary> =
      requestsQuery.data ?? initialRequests ?? []
    return (
      serverRows.find(
        (row) => row.skill === skill && ACTIVE_STATUSES.has(row.status)
      ) ?? null
    )
  }, [requestsQuery.data, initialRequests, skill])

  const gradingPlans = React.useMemo(
    () => (plansQuery.data ?? []).filter((p) => p.type === "grading_pack"),
    [plansQuery.data]
  )

  const handleOpenBook = () => {
    if (gradingCredits >= 1) {
      setConfirmUseCreditOpen(true)
    } else {
      void plansQuery.refetch()
      setBuyPackOpen(true)
    }
  }

  const handleConfirmUseCredit = async () => {
    try {
      await createRequestMutation.mutateAsync({
        attemptId,
        skill,
        ...(studentNote.trim() ? { studentNote: studentNote.trim() } : {}),
      })
      setConfirmUseCreditOpen(false)
      setStudentNote("")
      toast.success("Đã gửi bài tới hàng đợi giáo viên chấm!")
    } catch (err) {
      const message = formatApiError(err, "Không thể gửi yêu cầu chấm bài.")
      toast.error(message)
      setConfirmUseCreditOpen(false)
    }
  }

  const handleConfirmCancel = async () => {
    if (!activeRequest) return
    const requestId =
      "_id" in activeRequest && activeRequest._id
        ? activeRequest._id
        : activeRequest.id
    if (!requestId) return
    try {
      await cancelRequestMutation.mutateAsync(requestId)
      setConfirmCancelOpen(false)
      toast.success("Đã hủy yêu cầu và hoàn lại 1 lượt chấm.")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể hủy yêu cầu chấm bài."))
    }
  }

  const handleBuyPack = async (plan: BillingPlan) => {
    setSelectedPack(plan)
    try {
      const order = await createOrderMutation.mutateAsync({
        itemType: "plan",
        itemId: plan.code,
        targetAttemptId: attemptId,
        targetSkill: skill,
      })
      setCheckoutOrder(order)
      setBuyPackOpen(false)
      setCheckoutOpen(true)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tạo đơn mua lượt chấm."))
    }
  }

  if (activeRequest) {
    const meta =
      GRADING_STATUS_META[activeRequest.status] ?? GRADING_STATUS_META.queued
    const canCancel =
      activeRequest.status === "pending_assignment" ||
      activeRequest.status === "queued"

    return (
      <>
        <div
          className={
            className ??
            "flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-primary/25 bg-primary-soft/35 px-3.5 py-2.5"
          }
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant={meta.variant} withDot>
              <IconClock size={12} aria-hidden />
              <span>{meta.label}</span>
            </Badge>
            <span className="text-text-secondary">
              {activeRequest.status === "assigned"
                ? "Giáo viên đã tiếp nhận và đang chấm bài làm của bạn."
                : "Bài làm đã vào hàng đợi chấm chi tiết 4 tiêu chí."}
            </span>
          </div>

          {canCancel && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmCancelOpen(true)}
              className="h-7 px-2.5 text-xs"
            >
              <IconX size={13} aria-hidden />
              <span>Hủy yêu cầu</span>
            </Button>
          )}
        </div>

        <AlertDialog open={confirmCancelOpen} onOpenChange={setConfirmCancelOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hủy yêu cầu giáo viên chấm?</AlertDialogTitle>
              <AlertDialogDescription>
                Hoàn lại 1 lượt chấm vào tài khoản của bạn ngay sau khi hủy. Bạn có
                thể gửi lại bất cứ lúc nào khi giáo viên chưa nhận bài.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={cancelRequestMutation.isPending}>
                Giữ yêu cầu
              </AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={cancelRequestMutation.isPending}
                onClick={(e) => {
                  e.preventDefault()
                  void handleConfirmCancel()
                }}
              >
                {cancelRequestMutation.isPending ? "Đang hủy…" : "Xác nhận hủy"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    )
  }

  return (
    <>
      <div
        className={
          className ??
          "flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-bg-subtle/50 px-3.5 py-2.5"
        }
      >
        <div className="flex min-w-0 flex-col gap-0.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-foreground">
            <IconAward size={15} className="text-primary" aria-hidden />
            <span>
              Muốn giáo viên IELTS chấm &amp; sửa lỗi chi tiết bài{" "}
              {skill === "writing" ? "Writing" : "Speaking"} này?
            </span>
          </div>
          <span className="text-muted-foreground">
            {gradingCredits >= 1
              ? `Bạn hiện có ${gradingCredits} lượt chấm giáo viên khả dụng.`
              : "Chấm chi tiết 4 tiêu chí kèm nhận xét sửa lỗi trực tiếp từ giáo viên."}
          </span>
        </div>

        <Button
          type="button"
          size="sm"
          variant="default"
          onClick={handleOpenBook}
          className="shrink-0 font-semibold"
        >
          <IconSend data-icon="inline-start" aria-hidden />
          <span>Gửi giáo viên chấm</span>
        </Button>
      </div>

      {/* Confirm using 1 credit */}
      <AlertDialog
        open={confirmUseCreditOpen}
        onOpenChange={setConfirmUseCreditOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Gửi bài cho giáo viên chấm?</AlertDialogTitle>
            <AlertDialogDescription>
              Sử dụng 1 lượt chấm trong tài khoản của bạn (hiện có{" "}
              <strong className="tabular-nums">{gradingCredits}</strong> lượt) để gửi
              bài {skill === "writing" ? "Writing" : "Speaking"} này vào hàng đợi
              giáo viên chấm chi tiết.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`grading-note-${attemptId}-${skill}`}
              className="text-xs font-medium text-foreground"
            >
              Ghi chú cho giáo viên (không bắt buộc)
            </label>
            <Textarea
              id={`grading-note-${attemptId}-${skill}`}
              rows={2}
              maxLength={500}
              value={studentNote}
              onChange={(e) => setStudentNote(e.target.value)}
              placeholder="Ví dụ: Em muốn tập trung góp ý phần Task Response và từ vựng…"
              className="text-xs"
            />
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={createRequestMutation.isPending}>
              Hủy
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={createRequestMutation.isPending}
              onClick={(e) => {
                e.preventDefault()
                void handleConfirmUseCredit()
              }}
            >
              {createRequestMutation.isPending
                ? "Đang gửi…"
                : "Xác nhận gửi chấm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Buy grading pack dialog */}
      <Dialog open={buyPackOpen} onOpenChange={setBuyPackOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-md bg-primary-soft text-primary">
                <IconSparkles size={16} aria-hidden />
              </div>
              <Badge variant="info">Chấm chi tiết 1-1</Badge>
            </div>
            <DialogTitle className="font-heading text-lg font-semibold">
              Mua lượt Giáo viên chấm bài
            </DialogTitle>
            <DialogDescription className="text-xs">
              Sau khi thanh toán VietQR thành công, hệ thống tự động cộng lượt chấm
              và gửi ngay bài làm này tới giáo viên.
            </DialogDescription>
          </DialogHeader>

          {plansQuery.isLoading || (plansQuery.isFetching && !plansQuery.data) ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Skeleton className="h-28 w-full rounded-lg" />
              <Skeleton className="h-28 w-full rounded-lg" />
            </div>
          ) : plansQuery.isError ? (
            <QueryError
              error={plansQuery.error}
              fallbackMessage="Không tải được danh sách gói lượt chấm."
              onRetry={() => void plansQuery.refetch()}
            />
          ) : gradingPlans.length === 0 ? (
            <EmptyState
              icon={IconSparkles}
              title="Chưa có gói lượt chấm khả dụng"
              description="Hiện chưa có gói lượt giáo viên chấm nào đang mở bán. Vui lòng thử lại sau."
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void plansQuery.refetch()}
                >
                  Tải lại
                </Button>
              }
              className="py-8"
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {gradingPlans.map((plan) => (
                <div
                  key={plan.code}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-bg-subtle/50 p-3.5"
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
                      <ul className="space-y-1 text-xs text-muted-foreground">
                        {plan.features.slice(0, 2).map((feat) => (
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
                    onClick={() => void handleBuyPack(plan)}
                    className="w-full font-semibold"
                  >
                    Chọn gói này
                  </Button>
                </div>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setBuyPackOpen(false)}
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <VietQrCheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        order={checkoutOrder}
        title={
          selectedPack
            ? `Thanh toán ${selectedPack.name}`
            : "Thanh toán lượt Giáo viên chấm"
        }
        onPaid={() => {
          toast.success("Thanh toán thành công! Bài làm đã được gửi giáo viên chấm.")
        }}
        onCreateNewOrder={() => {
          if (selectedPack) {
            void handleBuyPack(selectedPack)
          }
        }}
      />
    </>
  )
}
