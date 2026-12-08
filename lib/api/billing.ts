import { apiClient } from "./client"
import type { PaginatedMeta } from "./assignments"
import type {
  AdminBillingSummary,
  BillingPlan,
  CreateAdminPlanPayload,
  CreatePaymentOrderPayload,
  GrantProPayload,
  GrantProResponse,
  ListAdminOrdersParams,
  ListMyOrdersParams,
  PaymentOrder,
  SubscriptionSummary,
  TeacherGradingRequest,
  TeacherGradingSkill,
  UpdateAdminPlanPayload,
} from "./types/billing"

export interface PaginatedOrdersResult {
  items: PaymentOrder[]
  meta?: PaginatedMeta
}

export async function listBillingPlansApi(): Promise<BillingPlan[]> {
  const { data } = await apiClient<BillingPlan[]>("/api/billing/plans")
  return data
}

export async function createPaymentOrderApi(
  payload: CreatePaymentOrderPayload
): Promise<PaymentOrder> {
  const { data } = await apiClient<PaymentOrder>("/api/billing/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function listMyOrdersApi(
  params: ListMyOrdersParams = {}
): Promise<PaginatedOrdersResult> {
  const search = new URLSearchParams()
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  if (params.status) search.set("status", params.status)
  const qs = search.toString()
  const { data, meta } = await apiClient<PaymentOrder[]>(
    `/api/billing/orders/me${qs ? `?${qs}` : ""}`
  )
  return { items: data, meta: meta as PaginatedMeta | undefined }
}

export async function getOrderByCodeApi(orderCode: string): Promise<PaymentOrder> {
  const { data } = await apiClient<PaymentOrder>(
    `/api/billing/orders/${encodeURIComponent(orderCode)}`
  )
  return data
}

export async function cancelOrderApi(orderCode: string): Promise<PaymentOrder> {
  const { data } = await apiClient<PaymentOrder>(
    `/api/billing/orders/${encodeURIComponent(orderCode)}/cancel`,
    { method: "POST" }
  )
  return data
}

export async function getMySubscriptionApi(): Promise<SubscriptionSummary> {
  const { data } = await apiClient<SubscriptionSummary>("/api/billing/subscription/me")
  return data
}

export async function createGradingRequestApi(payload: {
  attemptId: string
  skill: TeacherGradingSkill
  studentNote?: string
}): Promise<TeacherGradingRequest> {
  const { data } = await apiClient<TeacherGradingRequest>("/api/grading-requests", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function listMyGradingRequestsApi(
  attemptId?: string
): Promise<TeacherGradingRequest[]> {
  const qs = attemptId ? `?attemptId=${encodeURIComponent(attemptId)}` : ""
  const { data } = await apiClient<TeacherGradingRequest[]>(
    `/api/grading-requests/me${qs}`
  )
  return data
}

export async function cancelGradingRequestApi(
  requestId: string
): Promise<TeacherGradingRequest> {
  const { data } = await apiClient<TeacherGradingRequest>(
    `/api/grading-requests/${encodeURIComponent(requestId)}`,
    { method: "DELETE" }
  )
  return data
}

export async function listAdminBillingPlansApi(): Promise<BillingPlan[]> {
  const { data } = await apiClient<BillingPlan[]>("/api/admin/billing/plans")
  return data
}

export async function createAdminBillingPlanApi(
  payload: CreateAdminPlanPayload
): Promise<BillingPlan> {
  const { data } = await apiClient<BillingPlan>("/api/admin/billing/plans", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  return data
}

export async function updateAdminBillingPlanApi(
  id: string,
  payload: UpdateAdminPlanPayload
): Promise<BillingPlan> {
  const { data } = await apiClient<BillingPlan>(
    `/api/admin/billing/plans/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  )
  return data
}

export async function listAdminOrdersApi(
  params: ListAdminOrdersParams = {}
): Promise<PaginatedOrdersResult> {
  const search = new URLSearchParams()
  if (params.page) search.set("page", String(params.page))
  if (params.limit) search.set("limit", String(params.limit))
  if (params.status) search.set("status", params.status)
  if (params.itemType) search.set("itemType", params.itemType)
  if (params.search?.trim()) search.set("search", params.search.trim())
  const qs = search.toString()
  const { data, meta } = await apiClient<PaymentOrder[]>(
    `/api/admin/billing/orders${qs ? `?${qs}` : ""}`
  )
  return { items: data, meta: meta as PaginatedMeta | undefined }
}

export async function confirmAdminOrderApi(
  orderCode: string,
  note?: string
): Promise<PaymentOrder> {
  const { data } = await apiClient<PaymentOrder>(
    `/api/admin/billing/orders/${encodeURIComponent(orderCode)}/confirm`,
    {
      method: "POST",
      body: JSON.stringify(note?.trim() ? { note: note.trim() } : {}),
    }
  )
  return data
}

export async function getAdminBillingSummaryApi(): Promise<AdminBillingSummary> {
  const { data } = await apiClient<AdminBillingSummary>("/api/admin/billing/summary")
  return data
}

export async function grantProToUserOrClassApi(
  userId: string,
  payload: GrantProPayload
): Promise<GrantProResponse> {
  const { data } = await apiClient<GrantProResponse>(
    `/api/admin/users/${encodeURIComponent(userId)}/grant-pro`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  )
  return data
}
