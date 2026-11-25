"use client"

import { StatCard } from "@/components/shared/stat-card"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  IconAlertTriangle,
  IconBook,
  IconClock,
  IconUsers,
} from "@tabler/icons-react"
import type { AdminOverviewKpis } from "./admin-overview-helpers"

export interface AdminKpiGridProps {
  kpis: AdminOverviewKpis
  usersLoading: boolean
  usersError: boolean
  classesLoading: boolean
  classesError: boolean
  examsLoading: boolean
  examsError: boolean
  dashboardLoading: boolean
  dashboardError: boolean
  suspiciousLoading: boolean
  suspiciousError: boolean
}

function KpiCardSkeleton() {
  return (
    <Card className="border-border bg-card">
      <CardContent className="flex flex-col gap-2 p-4 sm:p-5">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-3.5 w-40" />
      </CardContent>
    </Card>
  )
}

export function AdminKpiGrid({
  kpis,
  usersLoading,
  usersError,
  classesLoading,
  classesError,
  examsLoading,
  examsError,
  dashboardLoading,
  dashboardError,
  suspiciousLoading,
  suspiciousError,
}: AdminKpiGridProps) {
  return (
    <section
      aria-label="Chỉ số tổng quan hệ thống"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4"
    >
      {usersLoading ? (
        <KpiCardSkeleton />
      ) : (
        <StatCard
          label="Tổng người dùng"
          icon={IconUsers}
          value={usersError ? "—" : kpis.totalUsers}
          hint={
            usersError ? (
              "Không tải được dữ liệu người dùng"
            ) : (
              <span className="font-mono tabular-nums">
                {kpis.studentCount} HS · {kpis.teacherCount} GV · {kpis.adminCount} QTV
              </span>
            )
          }
        />
      )}

      {usersLoading ? (
        <KpiCardSkeleton />
      ) : (
        <StatCard
          label="Chờ duyệt & Lớp học"
          icon={IconClock}
          accent={!usersError && kpis.pendingCount > 0}
          value={usersError ? "—" : kpis.pendingCount}
          hint={
            classesLoading || dashboardLoading ? (
              "Đang tải lớp học..."
            ) : classesError && dashboardError ? (
              "Không tải được dữ liệu lớp học"
            ) : (
              <span className="font-mono tabular-nums">
                {classesError ? "—" : kpis.totalClasses} lớp học ·{" "}
                {dashboardError ? "—" : kpis.totalStudents} học viên
              </span>
            )
          }
        />
      )}

      {examsLoading ? (
        <KpiCardSkeleton />
      ) : (
        <StatCard
          label="Đề thi & Bài luyện"
          icon={IconBook}
          value={examsError ? "—" : kpis.totalExams}
          hint={
            dashboardLoading ? (
              "Đang tải điểm trung bình..."
            ) : dashboardError ? (
              "Không tải được điểm trung bình"
            ) : (
              <span className="font-mono tabular-nums">
                Điểm TB Mock: {kpis.averageScoreText}
              </span>
            )
          }
        />
      )}

      {suspiciousLoading ? (
        <KpiCardSkeleton />
      ) : (
        <StatCard
          label="Chờ chấm & Anti-Cheat"
          icon={IconAlertTriangle}
          accent={!suspiciousError && kpis.suspiciousCount > 0}
          value={suspiciousError ? "—" : kpis.suspiciousCount}
          hint={
            dashboardLoading ? (
              "Đang tải bài chờ chấm..."
            ) : dashboardError ? (
              "Không tải được bài chờ chấm"
            ) : (
              <span className="font-mono tabular-nums">
                {kpis.pendingGradingCount} bài Writing chờ chấm
              </span>
            )
          }
        />
      )}
    </section>
  )
}
