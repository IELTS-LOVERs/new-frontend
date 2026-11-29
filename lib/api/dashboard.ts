import { apiClient } from "./client"
import type { AdminOperationsIntelligence, StudentDashboardStats, TeacherDashboardStats } from "./types"

export interface MaterialsSummary {
  examsCount: number
  practicesCount: number
  questionsCount: number
  collectionsCount: number
  mediaCount: number
}

export interface AdminDashboardStats extends TeacherDashboardStats, AdminOperationsIntelligence {
  totalUsers: number
  pendingUsersCount: number
  activeUsersCount: number
  teachersCount: number
  studentsCount: number
  suspiciousAttemptsCount: number
}

export type AdminDashboardSummary = AdminDashboardStats

export interface ApiHealthStatus {
  status: string
  timestamp: string
  services?: {
    api?: { status: string; uptimeSeconds?: number }
    database?: ApiServiceHealth
    storage?: ApiServiceHealth & { bucket?: string }
  }
}

interface ApiServiceHealth {
  status: string
  latencyMs?: number
}

export async function getStudentDashboardApi(): Promise<StudentDashboardStats> {
  const { data } = await apiClient<StudentDashboardStats>("/api/dashboard/student")
  return data
}

export async function getTeacherDashboardApi(classId?: string): Promise<TeacherDashboardStats> {
  const query = classId ? `?${new URLSearchParams({ classId })}` : ""
  const { data } = await apiClient<TeacherDashboardStats>(`/api/dashboard/teacher${query}`)
  return data
}

export async function getAdminDashboardApi(): Promise<AdminDashboardStats> {
  const { data } = await apiClient<AdminDashboardStats>("/api/dashboard/admin")
  return data
}

export async function getMaterialsSummaryApi(): Promise<MaterialsSummary> {
  const { data } = await apiClient<MaterialsSummary>("/api/dashboard/materials-summary")
  return data
}

export async function getApiHealthApi(): Promise<ApiHealthStatus> {
  const { data } = await apiClient<ApiHealthStatus>("/api/health")
  return data
}
