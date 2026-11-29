"use client"

import { useQuery } from "@tanstack/react-query"
import { queryKeys } from "@/lib/api/query-keys"
import {
  getAdminDashboardApi,
  getApiHealthApi,
  getMaterialsSummaryApi,
  getStudentDashboardApi,
  getTeacherDashboardApi,
} from "@/lib/api/dashboard"

export function useStudentDashboardQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.dashboard.student(),
    queryFn: getStudentDashboardApi,
    enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  })
}

export function useTeacherDashboardQuery(enabled = true, classId?: string) {
  return useQuery({
    queryKey: queryKeys.dashboard.teacher(classId),
    queryFn: () => getTeacherDashboardApi(classId),
    enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  })
}

export function useAdminDashboardQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.dashboard.admin(),
    queryFn: getAdminDashboardApi,
    enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  })
}

export function useMaterialsSummaryQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.dashboard.materialsSummary(),
    queryFn: getMaterialsSummaryApi,
    enabled,
    staleTime: 30_000,
  })
}

export function useApiHealthQuery(enabled = true) {
  return useQuery({
    queryKey: ["system", "health"] as const,
    queryFn: getApiHealthApi,
    enabled,
    retry: false,
    staleTime: 60_000,
  })
}
