"use client"

import * as React from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  IconArrowRight,
  IconCheck,
  IconChevronLeft,
  IconClock,
  IconCrown,
  IconLock,
  IconPlayerPlay,
  IconQrcode,
  IconUsers,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { QueryError } from "@/components/shared/query-states"
import { SkillBadges } from "@/components/shared/skill-badges"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { UpgradeProDialog } from "@/features/billing/components/upgrade-pro-dialog"
import { VietQrCheckoutDialog } from "@/features/billing/components/vietqr-checkout-dialog"
import { formatVnd } from "@/features/billing/lib/format-billing"
import { RichDocView } from "@/features/rich-text/render"
import { useCreatePaymentOrderMutation } from "@/hooks/use-billing"
import { useCourseDetailQuery, useEnrollCourseMutation } from "@/hooks/use-courses"
import { formatApiError } from "@/lib/api/error-messages"
import type { PaymentOrder } from "@/lib/api/types/billing"
import { hasClientProAccess } from "@/lib/pro-access"
import { formatVideoTimestamp } from "@/lib/video-embed"
import { useAuthStore } from "@/stores/auth.store"

export default function CourseLandingPage() {
  const params = useParams<{ slug: string }>()
  const router = useRouter()
  const slug = params.slug
  const user = useAuthStore((s) => s.user)
  const isPro = hasClientProAccess(user)

  const courseQuery = useCourseDetailQuery(slug)
  const enrollMutation = useEnrollCourseMutation(slug)
  const createOrderMutation = useCreatePaymentOrderMutation()

  const [upgradeOpen, setUpgradeOpen] = React.useState(false)
  const [checkoutOrder, setCheckoutOrder] = React.useState<PaymentOrder | null>(null)
  const [checkoutOpen, setCheckoutOpen] = React.useState(false)

  if (courseQuery.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    )
  }

  if (courseQuery.isError || !courseQuery.data) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
        <Button variant="ghost" size="sm" asChild className="w-fit">
          <Link href="/student/courses">
            <IconChevronLeft data-icon="inline-start" aria-hidden />
            <span>Danh mục khóa học</span>
          </Link>
        </Button>
        <QueryError
          error={courseQuery.error}
          fallbackMessage="Không tải được thông tin khóa học."
          onRetry={() => void courseQuery.refetch()}
        />
      </div>
    )
  }

  const course = courseQuery.data
  const allLessons = course.chapters.flatMap((c) => c.lessons)
  const firstUnlockedLesson = allLessons.find((l) => !l.isLocked) ?? allLessons[0]
  const freePreviewLesson = allLessons.find((l) => l.isFreePreview)
  const resumeLessonId =
    course.myEnrollment?.lastLessonId ?? firstUnlockedLesson?.id ?? null

  const handleEnrollPro = async () => {
    if (!isPro) {
      setUpgradeOpen(true)
      return
    }
    try {
      await enrollMutation.mutateAsync()
      toast.success("Đã ghi danh khóa học thành công!")
      if (resumeLessonId) {
        router.push(`/student/courses/${course.slug}/learn/${resumeLessonId}`)
      }
    } catch (err) {
      toast.error(formatApiError(err, "Không thể ghi danh khóa học."))
    }
  }

  const handleBuyStandalone = async () => {
    try {
      const order = await createOrderMutation.mutateAsync({
        itemType: "course",
        itemId: course.id,
      })
      setCheckoutOrder(order)
      setCheckoutOpen(true)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tạo mã VietQR thanh toán khóa học."))
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pb-12">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Khóa học", href: "/student/courses" },
          { label: course.title },
        ]}
        title={course.title}
      />

      {/* Hero Overview Card */}
      <Card className="overflow-hidden border-border bg-surface">
        <div className="grid grid-cols-1 md:grid-cols-[1.35fr_1fr]">
          <div className="flex flex-col justify-between gap-4 p-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {course.levelTag && <Badge variant="secondary">{course.levelTag}</Badge>}
                <Badge variant="info">
                  {course.unlockMode === "sequential"
                    ? "Học tuần tự từng bài"
                    : "Học tự do"}
                </Badge>
                {course.defaultDurationDays ? (
                  <Badge variant="neutral">
                    Thời hạn {course.defaultDurationDays} ngày
                  </Badge>
                ) : (
                  <Badge variant="categoryTeal">Truy cập trọn đời</Badge>
                )}
              </div>

              <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                {course.title}
              </h2>

              {course.subtitle && (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {course.subtitle}
                </p>
              )}

              {course.skills.length > 0 && <SkillBadges skills={course.skills} />}

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground tabular-nums">
                <span className="flex items-center gap-1.5">
                  <IconPlayerPlay size={14} aria-hidden />
                  {course.stats.lessonCount} bài giảng
                </span>
                <span className="flex items-center gap-1.5">
                  <IconClock size={14} aria-hidden />
                  {Math.round((course.stats.totalDurationSec ?? 0) / 60)} phút video
                </span>
                <span className="flex items-center gap-1.5">
                  <IconUsers size={14} aria-hidden />
                  {course.stats.enrolledCount} học viên
                </span>
              </div>
            </div>

            {/* Enrollment & Action Bar */}
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              {course.hasAccess && course.myEnrollment && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Tiến độ của bạn</span>
                    <span className="font-mono font-semibold text-foreground tabular-nums">
                      {course.myEnrollment.progressPct}%
                    </span>
                  </div>
                  <Progress value={course.myEnrollment.progressPct} className="h-2" />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                {course.hasAccess && resumeLessonId ? (
                  <Button asChild size="default" className="font-semibold">
                    <Link href={`/student/courses/${course.slug}/learn/${resumeLessonId}`}>
                      <span>
                        {(course.myEnrollment?.progressPct ?? 0) > 0
                          ? "Tiếp tục học bài hiện tại"
                          : "Bắt đầu học ngay"}
                      </span>
                      <IconArrowRight data-icon="inline-end" aria-hidden />
                    </Link>
                  </Button>
                ) : (
                  <>
                    {(course.accessModel === "standalone" ||
                      course.accessModel === "pro_or_standalone") && (
                      <Button
                        type="button"
                        size="default"
                        disabled={createOrderMutation.isPending}
                        onClick={() => void handleBuyStandalone()}
                        className="font-semibold"
                      >
                        <IconQrcode data-icon="inline-start" aria-hidden />
                        <span>
                          {createOrderMutation.isPending
                            ? "Đang tạo mã VietQR..."
                            : `Đăng ký khóa học (${formatVnd(course.priceVnd)})`}
                        </span>
                      </Button>
                    )}

                    {(course.accessModel === "pro_included" ||
                      course.accessModel === "pro_or_standalone") && (
                      <Button
                        type="button"
                        variant={
                          course.accessModel === "pro_included" ? "default" : "outline"
                        }
                        size="default"
                        disabled={enrollMutation.isPending}
                        onClick={() => void handleEnrollPro()}
                        className="font-semibold"
                      >
                        <IconCrown data-icon="inline-start" aria-hidden />
                        <span>
                          {isPro
                            ? enrollMutation.isPending
                              ? "Đang ghi danh..."
                              : "Ghi danh miễn phí (Gói PRO)"
                            : "Nâng cấp PRO để mở khóa"}
                        </span>
                      </Button>
                    )}

                    {freePreviewLesson && (
                      <Button variant="outline" size="default" asChild>
                        <Link
                          href={`/student/courses/${course.slug}/learn/${freePreviewLesson.id}`}
                        >
                          <IconPlayerPlay data-icon="inline-start" aria-hidden />
                          <span>Học thử miễn phí</span>
                        </Link>
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="relative min-h-52 border-t border-border bg-primary-soft/50 md:border-t-0 md:border-l">
            {course.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={course.coverUrl}
                alt={course.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-52 flex-col items-center justify-center gap-2 p-6 text-center text-primary">
                <IconPlayerPlay size={40} aria-hidden />
                <span className="text-xs font-medium">Khóa học Video IELTS LOVERs</span>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Outcomes */}
      {course.outcomes.length > 0 && (
        <Card>
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-heading text-base font-semibold">
              Mục tiêu đầu ra sau khóa học
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-2.5 pt-4 sm:grid-cols-2">
            {course.outcomes.map((outcome, idx) => (
              <div key={idx} className="flex items-start gap-2 text-sm text-foreground">
                <IconCheck
                  size={16}
                  className="mt-0.5 shrink-0 text-[var(--success)]"
                  aria-hidden
                />
                <span>{outcome}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Description */}
      {(course.descriptionDoc || course.descriptionText) && (
        <Card>
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-heading text-base font-semibold">
              Giới thiệu khóa học
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 text-sm leading-relaxed text-foreground">
            {course.descriptionDoc ? (
              <RichDocView doc={course.descriptionDoc} />
            ) : (
              <p className="whitespace-pre-line">{course.descriptionText}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Syllabus */}
      <Card>
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="font-heading text-base font-semibold">
            Đề cương chương trình ({course.chapters.length} chương · {allLessons.length} bài)
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 pt-4">
          {course.chapters.map((chapter) => (
            <div
              key={chapter.id}
              className="overflow-hidden rounded-lg border border-border"
            >
              <div className="border-b border-border bg-bg-subtle/60 px-4 py-3">
                <h3 className="font-heading text-sm font-semibold text-foreground">
                  {chapter.title}
                </h3>
                {chapter.summary && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {chapter.summary}
                  </p>
                )}
              </div>

              <div className="divide-y divide-border">
                {chapter.lessons.map((lesson) => {
                  const canEnter = !lesson.isLocked || lesson.isFreePreview
                  return (
                    <div
                      key={lesson.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {lesson.isCompleted ? (
                          <IconCheck
                            size={16}
                            className="shrink-0 text-[var(--success)]"
                            aria-hidden
                          />
                        ) : lesson.isLocked ? (
                          <IconLock
                            size={16}
                            className="shrink-0 text-muted-foreground"
                            aria-hidden
                          />
                        ) : (
                          <IconPlayerPlay
                            size={16}
                            className="shrink-0 text-primary"
                            aria-hidden
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-medium text-foreground">
                              {lesson.title}
                            </span>
                            {lesson.isFreePreview && (
                              <Badge variant="categoryTeal">Học thử miễn phí</Badge>
                            )}
                          </div>
                          {lesson.video?.durationSec ? (
                            <span className="font-mono text-xs text-muted-foreground tabular-nums">
                              {formatVideoTimestamp(lesson.video.durationSec)}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {canEnter && (
                        <Button variant="outline" size="sm" asChild>
                          <Link
                            href={`/student/courses/${course.slug}/learn/${lesson.id}`}
                          >
                            <span>
                              {lesson.isFreePreview && !course.hasAccess
                                ? "Học thử"
                                : "Vào học"}
                            </span>
                            <IconArrowRight data-icon="inline-end" aria-hidden />
                          </Link>
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <UpgradeProDialog
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        onUpgraded={() => void courseQuery.refetch()}
      />

      <VietQrCheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        order={checkoutOrder}
        title={`Thanh toán khóa học: ${course.title}`}
        onPaid={() => void courseQuery.refetch()}
        onCreateNewOrder={() => void handleBuyStandalone()}
      />
    </div>
  )
}
