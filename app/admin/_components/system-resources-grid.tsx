"use client"

import Link from "next/link"
import { EmptyState } from "@/components/shared/empty-state"
import { QueryError } from "@/components/shared/query-states"
import { ExamStatusBadge } from "@/components/shared/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { ClassSummary, ExamListItem } from "@/lib/api/types"
import { IconBook, IconSchool } from "@tabler/icons-react"

export interface SystemResourcesGridProps {
  exams: ExamListItem[]
  examsLoading: boolean
  examsError: boolean
  examsQueryError: unknown
  onRetryExams: () => void
  classes: ClassSummary[]
  classesLoading: boolean
  classesError: boolean
  classesQueryError: unknown
  onRetryClasses: () => void
}

export function SystemResourcesGrid({
  exams,
  examsLoading,
  examsError,
  examsQueryError,
  onRetryExams,
  classes,
  classesLoading,
  classesError,
  classesQueryError,
  onRetryClasses,
}: SystemResourcesGridProps) {
  const topClasses = classes.slice(0, 5)

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader hasAction>
          <div className="min-w-0 flex flex-col gap-1">
            <CardTitle>Đề thi &amp; Bài luyện mới</CardTitle>
            <CardDescription>Nội dung học tập gần nhất trong hệ thống</CardDescription>
          </div>
          <CardAction>
            <Button variant="outline" size="sm" asChild>
              <Link href="/teacher/exams">Xem tất cả</Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {examsLoading ? (
            <div className="flex flex-col gap-2.5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-12 w-full rounded-xl" />
              ))}
            </div>
          ) : examsError ? (
            <QueryError
              error={examsQueryError}
              onRetry={onRetryExams}
              fallbackMessage="Không tải được danh sách đề thi."
            />
          ) : exams.length === 0 ? (
            <EmptyState
              icon={IconBook}
              title="Chưa có đề thi hoặc bài luyện tập"
              description="Đề thi thử và bài luyện tập do giáo viên tạo sẽ hiển thị tại đây."
            />
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {exams.map((exam) => (
                <li
                  key={exam.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/teacher/exams/${exam.id}`}
                      className="block truncate text-sm font-medium text-foreground hover:underline"
                    >
                      {exam.title}
                    </Link>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{exam.kind === "practice" ? "Luyện tập" : "Thi thử"}</span>
                      <span className="font-mono tabular-nums">· {exam.durationMinutes} phút</span>
                    </p>
                  </div>
                  <ExamStatusBadge status={exam.status} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader hasAction>
          <div className="min-w-0 flex flex-col gap-1">
            <CardTitle>Lớp học hệ thống</CardTitle>
            <CardDescription>Danh sách lớp đang hoạt động</CardDescription>
          </div>
          <CardAction>
            <Button variant="outline" size="sm" asChild>
              <Link href="/teacher/classes">Xem tất cả</Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {classesLoading ? (
            <div className="flex flex-col gap-2.5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-12 w-full rounded-xl" />
              ))}
            </div>
          ) : classesError ? (
            <QueryError
              error={classesQueryError}
              onRetry={onRetryClasses}
              fallbackMessage="Không tải được danh sách lớp học."
            />
          ) : topClasses.length === 0 ? (
            <EmptyState
              icon={IconSchool}
              title="Chưa có lớp học nào"
              description="Các lớp học được giáo viên khởi tạo sẽ hiển thị tại đây."
            />
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {topClasses.map((cls) => (
                <li
                  key={cls.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/teacher/classes/${cls.id}`}
                        className="truncate text-sm font-medium text-foreground hover:underline"
                      >
                        {cls.name}
                      </Link>
                      <Badge variant="outline" className="h-5 px-1.5 font-mono text-[11px]">
                        {cls.code}
                      </Badge>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                      {cls.studentsCount} học viên
                      {cls.assignmentsCount !== undefined
                        ? ` · ${cls.assignmentsCount} bài giao`
                        : ""}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" asChild className="h-7 shrink-0 px-2 text-xs">
                    <Link href={`/teacher/classes/${cls.id}`}>Chi tiết</Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
