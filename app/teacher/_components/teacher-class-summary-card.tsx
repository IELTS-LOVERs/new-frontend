"use client"

import Link from "next/link"
import { IconChevronRight } from "@tabler/icons-react"
import { BookOpen, CircleCheck, ClipboardCheck, School } from "kubai-icons-react"
import { BandBadge } from "@/components/shared/band-badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import type { ClassAnalytics, ClassSummary } from "@/lib/api/types"
import { formatBand } from "@/lib/format"

const DEFAULT_CLASS_TARGET_BAND = 7.0

export interface ClassAnalyticsQuerySlot {
  data?: ClassAnalytics
  isLoading: boolean
}

export interface TeacherClassSummaryCardProps {
  classes: ClassSummary[]
  classAnalyticsQueries: ClassAnalyticsQuerySlot[]
  showSetup: boolean
  hasClasses: boolean
  hasPublishedExam: boolean
  hasAssignment: boolean
  targetBand?: number
}

export function TeacherClassSummaryCard({
  classes,
  classAnalyticsQueries,
  showSetup,
  hasClasses,
  hasPublishedExam,
  hasAssignment,
  targetBand = DEFAULT_CLASS_TARGET_BAND,
}: TeacherClassSummaryCardProps) {
  const isAnalyticsLoading = classAnalyticsQueries.some((q) => q.isLoading)
  const targetPct = Math.min(100, Math.max(0, (targetBand / 9) * 100))

  return (
    <div className="flex flex-col gap-5">
      {showSetup && (
        <Card padding="none" className="overflow-hidden border-border bg-bg-subtle/60">
          <CardHeader className="mb-0 border-b border-border px-5 py-3.5">
            <CardTitle className="text-sm">Thiết lập ban đầu</CardTitle>
            <CardDescription className="text-xs">
              Hoàn tất các bước sau để bắt đầu giảng dạy trên hệ thống.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="flex flex-col divide-y divide-border/70">
              <li className="flex items-center justify-between gap-3 px-5 py-2.5">
                <span className="flex items-center gap-2 text-xs text-foreground">
                  {hasClasses ? (
                    <CircleCheck
                      size={18}
                      variant="soft"
                      color="#059669"
                      className="shrink-0"
                      aria-hidden
                    />
                  ) : (
                    <School
                      size={18}
                      variant="soft"
                      color="#2563EB"
                      className="shrink-0"
                      aria-hidden
                    />
                  )}
                  Tạo lớp học đầu tiên
                </span>
                {!hasClasses && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/teacher/classes">Tạo lớp</Link>
                  </Button>
                )}
              </li>
              <li className="flex items-center justify-between gap-3 px-5 py-2.5">
                <span className="flex items-center gap-2 text-xs text-foreground">
                  {hasPublishedExam ? (
                    <CircleCheck
                      size={18}
                      variant="soft"
                      color="#059669"
                      className="shrink-0"
                      aria-hidden
                    />
                  ) : (
                    <BookOpen
                      size={18}
                      variant="soft"
                      color="#0D9488"
                      className="shrink-0"
                      aria-hidden
                    />
                  )}
                  Xuất bản đề thi đầu tiên
                </span>
                {!hasPublishedExam && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/teacher/exams/new">Soạn đề</Link>
                  </Button>
                )}
              </li>
              <li className="flex items-center justify-between gap-3 px-5 py-2.5">
                <span className="flex items-center gap-2 text-xs text-foreground">
                  {hasAssignment ? (
                    <CircleCheck
                      size={18}
                      variant="soft"
                      color="#059669"
                      className="shrink-0"
                      aria-hidden
                    />
                  ) : (
                    <ClipboardCheck
                      size={18}
                      variant="soft"
                      color="#D97706"
                      className="shrink-0"
                      aria-hidden
                    />
                  )}
                  Giao bài cho học sinh
                </span>
                {!hasAssignment && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/teacher/assignments">Giao bài</Link>
                  </Button>
                )}
              </li>
            </ul>
          </CardContent>
        </Card>
      )}

      <Card padding="none" className="overflow-hidden">
        <CardHeader className="mb-0 border-b border-border px-5 py-4">
          <div className="min-w-0 flex-1 flex flex-col gap-0.5">
            <CardTitle>Hiệu suất trung bình theo lớp</CardTitle>
            <CardDescription className="text-xs">
              Band trung bình tổng theo từng lớp đang phụ trách
            </CardDescription>
          </div>
          <CardAction>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/teacher/classes">
                <span>Quản lý lớp</span>
                <IconChevronRight data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="p-0">
          {classes.length === 0 ? (
            <div className="px-5 py-6">
              <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-border py-8 text-center">
                <p className="text-xs text-muted-foreground">Chưa có lớp học nào.</p>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/teacher/classes">Tạo lớp đầu tiên</Link>
                </Button>
              </div>
            </div>
          ) : isAnalyticsLoading ? (
            <div className="flex flex-col gap-3 px-5 py-4">
              {classes.slice(0, 3).map((c) => (
                <Skeleton key={c.id} className="h-12 w-full rounded-md" />
              ))}
            </div>
          ) : (
            <>
              <div className="divide-y divide-border">
                {classes.slice(0, 5).map((cls, index) => {
                  const avg = classAnalyticsQueries[index]?.data?.average
                  const overall = avg?.overall ?? null
                  const pct =
                    overall !== null && overall > 0
                      ? Math.min(100, Math.max(2, (overall / 9) * 100))
                      : 0
                  const hasSkillBreakdown =
                    avg?.listening != null || avg?.reading != null || avg?.writing != null

                  return (
                    <Link
                      key={cls.id}
                      href={`/teacher/analytics?view=class&id=${cls.id}`}
                      className="group flex flex-col gap-2.5 px-5 py-3.5 transition-colors hover:bg-item-hover sm:flex-row sm:items-center sm:gap-4"
                    >
                      <div className="min-w-0 shrink-0 sm:w-52 md:w-60">
                        <span className="block truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                          {cls.name}
                        </span>
                        <div className="mt-0.5 flex items-center gap-1.5 font-sans text-xs text-muted-foreground tabular-nums">
                          <span>{cls.studentsCount} học viên</span>
                          {cls.code && (
                            <>
                              <span aria-hidden>·</span>
                              <span className="font-mono text-[11px]">{cls.code}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="relative flex items-center">
                          <Progress
                            value={pct}
                            aria-label={`Band lớp ${cls.name}`}
                            className="h-2 bg-bg-subtle"
                          />
                          <div
                            data-slot="band-target-tick"
                            aria-hidden
                            title={`Mốc tham chiếu Band ${targetBand.toFixed(1)}`}
                            className="pointer-events-none absolute -top-1 -bottom-1 w-px bg-foreground/50"
                            style={{ left: `${targetPct}%` }}
                          />
                        </div>
                        <p className="mt-1.5 font-sans text-[11px] text-muted-foreground tabular-nums">
                          {hasSkillBreakdown
                            ? `L ${formatBand(avg?.listening)} · R ${formatBand(avg?.reading)} · W ${formatBand(avg?.writing)}`
                            : "Chưa có dữ liệu điểm"}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center justify-end gap-2">
                        <BandBadge value={overall} size="md" />
                        <IconChevronRight
                          size={15}
                          className="text-muted-foreground/50 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                          aria-hidden
                        />
                      </div>
                    </Link>
                  )
                })}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-border bg-bg-subtle/40 px-5 py-2 font-sans text-[11px] text-muted-foreground tabular-nums">
                <span className="inline-block h-3 w-px bg-foreground/50" aria-hidden />
                <span>Mốc tham chiếu Band {targetBand.toFixed(1)}</span>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
