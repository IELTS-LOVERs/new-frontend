import type { AccountTier } from "./common"

export const BILLING_PLAN_CODES = [
  "PRO_1M",
  "PRO_3M",
  "PRO_6M",
  "PRO_12M",
  "GRADING_1",
  "GRADING_5",
] as const

export type BillingPlanCode = (typeof BILLING_PLAN_CODES)[number]
export type BillingPlanType = "subscription" | "grading_pack"

export interface BillingPlan {
  _id?: string
  id?: string
  code: BillingPlanCode
  name: string
  type: BillingPlanType
  durationDays?: number | null
  gradingCredits?: number | null
  priceVnd: number
  originalPriceVnd?: number | null
  features: string[]
  badge?: string | null
  isActive: boolean
  sortOrder: number
  createdAt?: string
  updatedAt?: string
}

export type PaymentOrderItemType = "plan" | "course"
export type PaymentOrderStatus =
  | "pending"
  | "paid"
  | "expired"
  | "cancelled"
  | "amount_mismatch"
export type PaymentPaidSource = "webhook" | "reconciliation" | "admin"

export interface PaymentOrderBankInfo {
  bankCode: string
  accountNumber: string
  accountName: string
  transferContent: string
}

export interface PaymentOrderUserRef {
  _id?: string
  id?: string
  fullName?: string
  email?: string
}

export interface PaymentOrder {
  _id?: string
  id?: string
  orderCode: string
  userId?: string | PaymentOrderUserRef
  itemType: PaymentOrderItemType
  itemId: string
  planId?: string | null
  planCode?: string | null
  courseId?: string | null
  targetAttemptId?: string | null
  targetSkill?: TeacherGradingSkill | null
  amountVnd: number
  status: PaymentOrderStatus
  paidSource?: PaymentPaidSource | null
  qrImageUrl: string
  bankInfo: PaymentOrderBankInfo
  sepayTransactionId?: string | null
  referenceCode?: string | null
  paidAt?: string | null
  expiresAt: string
  confirmedBy?: string | null
  note?: string | null
  createdAt?: string
  updatedAt?: string
}

export type SubscriptionSource = "vietqr" | "admin_grant" | "trial"
export type SubscriptionStatus = "active" | "expired" | "cancelled"

export interface SubscriptionHistoryEntry {
  action:
    | "activated"
    | "renewed"
    | "admin_grant"
    | "trial_grant"
    | "expired"
    | "cancelled"
  source: SubscriptionSource
  planCode?: string
  orderId?: string
  grantedBy?: string
  daysDelta?: number | null
  note?: string
  at: string
}

export interface ActiveSubscription {
  _id?: string
  id?: string
  userId: string
  planCode: string
  source: SubscriptionSource
  startedAt: string
  endAt: string | null
  status: SubscriptionStatus
  history: SubscriptionHistoryEntry[]
}

export interface SubscriptionSummary {
  hasProAccess: boolean
  accountTier: AccountTier
  proExpiresAt: string | null
  proTrialEndsAt: string | null
  gradingCredits: number
  activeSubscription: ActiveSubscription | null
}

export type TeacherGradingSkill = "writing" | "speaking"
export type TeacherGradingRequestStatus =
  | "pending_assignment"
  | "queued"
  | "assigned"
  | "completed"
  | "cancelled"

export interface TeacherGradingRequest {
  _id?: string
  id?: string
  studentId: string
  attemptId: string
  skill: TeacherGradingSkill
  status: TeacherGradingRequestStatus
  creditsUsed: number
  source?: "credit" | "order"
  orderId?: string | null
  assignedTeacherId?: string | null
  completedBy?: string | null
  completedAt?: string | null
  studentNote?: string | null
  createdAt: string
  updatedAt?: string
}

export interface AdminBillingSummary {
  totalRevenueVnd: number
  monthRevenueVnd: number
  paidOrdersCount: number
  pendingOrdersCount: number
  amountMismatchCount: number
  activeProUsersCount: number
}

export interface CreatePaymentOrderPayload {
  itemType: PaymentOrderItemType
  itemId: string
  targetAttemptId?: string
  targetSkill?: TeacherGradingSkill
}

export interface ListMyOrdersParams {
  page?: number
  limit?: number
  status?: PaymentOrderStatus
}

export interface ListAdminOrdersParams {
  page?: number
  limit?: number
  status?: PaymentOrderStatus
  itemType?: PaymentOrderItemType
  search?: string
}

export interface CreateAdminPlanPayload {
  code: BillingPlanCode
  name: string
  type: BillingPlanType
  durationDays?: number
  gradingCredits?: number
  priceVnd: number
  originalPriceVnd?: number
  features?: string[]
  badge?: string
  isActive?: boolean
  sortOrder?: number
}

export interface UpdateAdminPlanPayload {
  name?: string
  durationDays?: number
  gradingCredits?: number
  priceVnd?: number
  originalPriceVnd?: number | null
  features?: string[]
  badge?: string | null
  isActive?: boolean
  sortOrder?: number
}

export interface GrantProPayload {
  mode: "trial" | "duration" | "lifetime"
  trialDays?: number
  durationDays?: number
  classId?: string
  note?: string
}

export interface GrantProResponse {
  grantedCount: number
  userIds: string[]
  mode: string
}
