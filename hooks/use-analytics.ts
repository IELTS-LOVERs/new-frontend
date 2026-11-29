"use client"

import { useQuery, useQueries } from "@tanstack/react-query"
import { queryKeys } from "@/lib/api/query-keys"
import {
  getStudentProgressApi,
  getClassAnalyticsApi,
  getExamAnalyticsApi,
  type ClassAnalyticsRange,
} from "@/lib/api/analytics"

export function useStudentProgressQuery(studentId?: string, enabled = true, limit = 100) {
  return useQuery({
    queryKey: queryKeys.analytics.studentProgress(studentId),
    queryFn: () => getStudentProgressApi(studentId, limit),
    enabled,
    staleTime: 60_000,
  })
}

export function useClassAnalyticsQuery(classId: string, enabled = true, range?: ClassAnalyticsRange) {
  return useQuery({
    queryKey: queryKeys.analytics.class(classId, range),
    queryFn: () => getClassAnalyticsApi(classId, range),
    enabled: enabled && !!classId,
    staleTime: 60_000,
  })
}

export function useClassAnalyticsQueries(classIds: string[], enabled = true) {
  return useQueries({
    queries: classIds.map((classId) => ({
      queryKey: queryKeys.analytics.class(classId),
      queryFn: () => getClassAnalyticsApi(classId),
      enabled: enabled && !!classId,
      staleTime: 60_000,
    })),
  })
}

export function useExamAnalyticsQuery(examId: string, enabled = true, classId?: string) {
  return useQuery({
    queryKey: queryKeys.analytics.exam(examId, classId),
    queryFn: () => getExamAnalyticsApi(examId, classId),
    enabled: enabled && !!examId,
    staleTime: 60_000,
  })
}
