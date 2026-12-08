"use client"

import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { getMeApi } from "@/lib/api/auth"
import {
  cancelGradingRequestApi,
  cancelOrderApi,
  confirmAdminOrderApi,
  createAdminBillingPlanApi,
  createGradingRequestApi,
  createPaymentOrderApi,
  getAdminBillingSummaryApi,
  getMySubscriptionApi,
  getOrderByCodeApi,
  grantProToUserOrClassApi,
  listAdminBillingPlansApi,
  listAdminOrdersApi,
  listBillingPlansApi,
  listMyGradingRequestsApi,
  listMyOrdersApi,
  updateAdminBillingPlanApi,
} from "@/lib/api/billing"
import { queryKeys } from "@/lib/api/query-keys"
import type {
  CreateAdminPlanPayload,
  CreatePaymentOrderPayload,
  GrantProPayload,
  ListAdminOrdersParams,
  ListMyOrdersParams,
  TeacherGradingSkill,
  UpdateAdminPlanPayload,
} from "@/lib/api/types/billing"
import { useAuthStore } from "@/stores/auth.store"

export function useSyncBillingAuthState() {
  const queryClient = useQueryClient()
  return React.useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me }),
      queryClient.invalidateQueries({ queryKey: queryKeys.ai.quotaMe() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.billing.subscriptionMe() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.billing.ordersMe() }),
    ])
    const token = useAuthStore.getState().accessToken
    if (token) {
      try {
        const me = await getMeApi()
        useAuthStore.getState().setUser(me)
      } catch {
        // Bỏ qua lỗi đồng bộ nền
      }
    }
  }, [queryClient])
}

export function useBillingPlansQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.billing.plans(),
    queryFn: listBillingPlansApi,
    enabled,
    staleTime: 60_000,
  })
}

export function useMySubscriptionQuery(enabled = true) {
  const accessToken = useAuthStore((s) => s.accessToken)
  return useQuery({
    queryKey: queryKeys.billing.subscriptionMe(),
    queryFn: getMySubscriptionApi,
    enabled: enabled && Boolean(accessToken),
    staleTime: 30_000,
  })
}

export function useMyOrdersQuery(params: ListMyOrdersParams = {}, enabled = true) {
  const accessToken = useAuthStore((s) => s.accessToken)
  return useQuery({
    queryKey: queryKeys.billing.ordersMe(params),
    queryFn: () => listMyOrdersApi(params),
    enabled: enabled && Boolean(accessToken),
    staleTime: 15_000,
  })
}

export function useOrderPollingQuery(orderCode: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.billing.order(orderCode ?? ""),
    queryFn: () => getOrderByCodeApi(orderCode!),
    enabled: enabled && Boolean(orderCode),
    refetchInterval: (query) => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return false
      }
      const status = query.state.data?.status
      if (!status || status === "pending") {
        return 3000
      }
      return false
    },
    refetchOnWindowFocus: true,
  })
}

export function useCreatePaymentOrderMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreatePaymentOrderPayload) => createPaymentOrderApi(payload),
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.billing.order(order.orderCode), order)
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.ordersMe() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.adminOrders() })
    },
  })
}

export function useCancelOrderMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (orderCode: string) => cancelOrderApi(orderCode),
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.billing.order(order.orderCode), order)
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.ordersMe() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.adminOrders() })
    },
  })
}

export function useMyGradingRequestsQuery(attemptId?: string, enabled = true) {
  const accessToken = useAuthStore((s) => s.accessToken)
  return useQuery({
    queryKey: queryKeys.billing.gradingRequests(attemptId),
    queryFn: () => listMyGradingRequestsApi(attemptId),
    enabled: enabled && Boolean(accessToken),
    staleTime: 15_000,
  })
}

export function useCreateGradingRequestMutation() {
  const queryClient = useQueryClient()
  const syncAuth = useSyncBillingAuthState()
  return useMutation({
    mutationFn: (payload: {
      attemptId: string
      skill: TeacherGradingSkill
      studentNote?: string
    }) => createGradingRequestApi(payload),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.billing.gradingRequests(vars.attemptId),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.billing.gradingRequests(),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.attempts.result(vars.attemptId),
      })
      void syncAuth()
    },
  })
}

export function useCancelGradingRequestMutation(attemptId?: string) {
  const queryClient = useQueryClient()
  const syncAuth = useSyncBillingAuthState()
  return useMutation({
    mutationFn: (requestId: string) => cancelGradingRequestApi(requestId),
    onSuccess: () => {
      if (attemptId) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.billing.gradingRequests(attemptId),
        })
        void queryClient.invalidateQueries({
          queryKey: queryKeys.attempts.result(attemptId),
        })
      }
      void queryClient.invalidateQueries({
        queryKey: queryKeys.billing.gradingRequests(),
      })
      void syncAuth()
    },
  })
}

export function useAdminBillingPlansQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.billing.adminPlans(),
    queryFn: listAdminBillingPlansApi,
    enabled,
    staleTime: 30_000,
  })
}

export function useAdminBillingOrdersQuery(
  params: ListAdminOrdersParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.billing.adminOrders(params),
    queryFn: () => listAdminOrdersApi(params),
    enabled,
    staleTime: 15_000,
    placeholderData: (prev) => prev,
  })
}

export function useAdminBillingSummaryQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.billing.adminSummary(),
    queryFn: getAdminBillingSummaryApi,
    enabled,
    staleTime: 30_000,
  })
}

export function useCreateAdminPlanMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateAdminPlanPayload) => createAdminBillingPlanApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.adminPlans() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.plans() })
    },
  })
}

export function useUpdateAdminPlanMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateAdminPlanPayload }) =>
      updateAdminBillingPlanApi(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.adminPlans() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.plans() })
    },
  })
}

export function useConfirmAdminOrderMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ orderCode, note }: { orderCode: string; note?: string }) =>
      confirmAdminOrderApi(orderCode, note),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
    },
  })
}

export function useGrantProMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: GrantProPayload }) =>
      grantProToUserOrClassApi(userId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.adminSummary() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all })
    },
  })
}
