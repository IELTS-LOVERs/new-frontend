"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconArrowRight,
  IconBook,
  IconClock,
  IconCrown,
  IconPlayerPlay,
  IconQrcode,
  IconSearch,
  IconUsers,
} from "@tabler/icons-react"
import { Video } from "kubai-icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { QueryError } from "@/components/shared/query-states"
import { SkillBadges } from "@/components/shared/skill-badges"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { UpgradeProDialog } from "@/features/billing/components/upgrade-pro-dialog"
import { VietQrCheckoutDialog } from "@/features/billing/components/vietqr-checkout-dialog"
import { formatVnd } from "@/features/billing/lib/format-billing"
import { useCreatePaymentOrderMutation } from "@/hooks/use-billing"
import { usePublicCoursesQuery } from "@/hooks/use-courses"
import { formatApiError } from "@/lib/api/error-messages"
import type { PaymentOrder } from "@/lib/api/types/billing"
import type { SkillType } from "@/lib/api/types/common"
import type { CourseAccessModel, PublicCourseItem } from "@/lib/api/types/courses"
import { hasClientProAccess } from "@/lib/pro-access"
import { useAuthStore } from "@/stores/auth.store"

const ACCESS_MODEL_META: Record<
  CourseAccessModel,
  { label: string; variant: "pending" | "info" | "categoryTeal" }
> = {
  pro_included: { label: "Gói PRO", variant: "pending" },
  standalone: { label: "Mua lẻ VietQR", variant: "info" },
  pro_or_standalone: { label: "PRO hoặc Mua lẻ", variant: "categoryTeal" },
}

function formatDurationMinutes(totalSec: number): string {
  if (!totalSec || totalSec <= 0) return "Đang cập nhật"
  const mins = Math.round(totalSec / 60)
  if (mins < 60) return `${mins} phút`
  const hrs = Math.floor(mins / 60)
  const rem = mins % 60
  return rem > 0 ? `${hrs}g ${rem}p` : `${hrs} giờ`
}

export default function StudentCoursesPage() {
  const user = useAuthStore((s) => s.user)
  const isPro = hasClientProAccess(user)

  const [search, setSearch] = React.useState("")
  const [skillFilter, setSkillFilter] = React.useState<string>("all")
  const [accessFilter, setAccessFilter] = React.useState<string>("all")

  const [upgradeOpen, setUpgradeOpen] = React.useState(false)
  const [checkoutOrder, setCheckoutOrder] = React.useState<PaymentOrder | null>(null)
  const [checkoutOpen, setCheckoutOpen] = React.useState(false)
  const [purchasingCourse, setPurchasingCourse] = React.useState<PublicCourseItem | null>(
    null
  )

  const createOrderMutation = useCreatePaymentOrderMutation()

  const coursesQuery = usePublicCoursesQuery({
    ...(skillFilter !== "all" ? { skill: skillFilter as SkillType } : {}),
    ...(accessFilter !== "all"
      ? { accessModel: accessFilter as CourseAccessModel }
      : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  })

  const courses = React.useMemo(() => coursesQuery.data ?? [], [coursesQuery.data])
  const myCourses = React.useMemo(
    () => courses.filter((c) => c.hasAccess || c.myEnrollment?.status === "active"),
    [courses]
  )

  const handleBuyCourse = async (course: PublicCourseItem) => {
    setPurchasingCourse(course)
    try {
      const order = await createOrderMutation.mutateAsync({
        itemType: "course",
        itemId: course.id,
      })
      setCheckoutOrder(order)
      setCheckoutOpen(true)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tạo đơn thanh toán khóa học."))
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-10">
      <WorkspaceHeader
        title="Khóa học Video IELTS"
        description="Học bài giảng video, tài liệu PDF bảo mật và bài tập thực hành theo lộ trình chuẩn."
        actions={
          !isPro ? (
            <Button size="sm" onClick={() => setUpgradeOpen(true)}>
              <IconCrown data-icon="inline-start" aria-hidden />
              <span>Nâng cấp PRO</span>
            </Button>
          ) : undefined
        }
      />

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface p-4 shadow-[var(--elevation-card)] md:grid-cols-[1fr_180px_200px]">
        <div className="relative">
          <IconSearch
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm khóa học theo tên hoặc trình độ..."
            aria-label="Tìm kiếm khóa học"
            className="pl-9 text-xs"
          />
        </div>

        <Select value={skillFilter} onValueChange={setSkillFilter}>
          <SelectTrigger aria-label="Lọc theo kỹ năng" className="text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả kỹ năng</SelectItem>
            <SelectItem value="listening">Listening</SelectItem>
            <SelectItem value="reading">Reading</SelectItem>
            <SelectItem value="writing">Writing</SelectItem>
            <SelectItem value="speaking">Speaking</SelectItem>
          </SelectContent>
        </Select>

        <Select value={accessFilter} onValueChange={setAccessFilter}>
          <SelectTrigger aria-label="Lọc theo hình thức" className="text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả gói truy cập</SelectItem>
            <SelectItem value="pro_included">Nằm trong gói PRO</SelectItem>
            <SelectItem value="standalone">Bán lẻ VietQR</SelectItem>
            <SelectItem value="pro_or_standalone">PRO hoặc Mua lẻ</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {coursesQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-72 w-full rounded-xl" />
          ))}
        </div>
      ) : coursesQuery.isError ? (
        <QueryError
          error={coursesQuery.error}
          fallbackMessage="Không tải được danh sách khóa học."
          onRetry={() => void coursesQuery.refetch()}
        />
      ) : courses.length === 0 ? (
        <Empty className="border border-dashed border-border bg-surface py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
              <Video aria-hidden />
            </EmptyMedia>
            <EmptyTitle className="text-base font-semibold">
              Chưa tìm thấy khóa học phù hợp
            </EmptyTitle>
            <EmptyDescription className="text-xs">
              Thử đổi từ khóa tìm kiếm hoặc bỏ bớt bộ lọc kỹ năng để xem toàn bộ danh mục.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          {myCourses.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="font-heading text-base font-semibold text-foreground">
                Khóa học của tôi ({myCourses.length})
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {myCourses.map((course) => (
                  <CourseCatalogCard
                    key={`my-${course.id}`}
                    course={course}
                    onBuyCourse={handleBuyCourse}
                    onOpenUpgrade={() => setUpgradeOpen(true)}
                    isCreatingOrder={
                      createOrderMutation.isPending && purchasingCourse?.id === course.id
                    }
                  />
                ))}
              </div>
            </section>
          )}

          <section className="flex flex-col gap-3">
            <h2 className="font-heading text-base font-semibold text-foreground">
              Tất cả khóa học ({courses.length})
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => (
                <CourseCatalogCard
                  key={course.id}
                  course={course}
                  onBuyCourse={handleBuyCourse}
                  onOpenUpgrade={() => setUpgradeOpen(true)}
                  isCreatingOrder={
                    createOrderMutation.isPending && purchasingCourse?.id === course.id
                  }
                />
              ))}
            </div>
          </section>
        </>
      )}

      <UpgradeProDialog open={upgradeOpen} onOpenChange={setUpgradeOpen} />

      <VietQrCheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        order={checkoutOrder}
        title={
          purchasingCourse
            ? `Thanh toán khóa học: ${purchasingCourse.title}`
            : undefined
        }
        onPaid={() => {
          void coursesQuery.refetch()
        }}
        onCreateNewOrder={() => {
          if (purchasingCourse) {
            void handleBuyCourse(purchasingCourse)
          }
        }}
      />
    </div>
  )
}

function CourseCatalogCard({
  course,
  onBuyCourse,
  onOpenUpgrade,
  isCreatingOrder,
}: {
  course: PublicCourseItem
  onBuyCourse: (course: PublicCourseItem) => void
  onOpenUpgrade: () => void
  isCreatingOrder: boolean
}) {
  const accessMeta = ACCESS_MODEL_META[course.accessModel]
  const progressPct = course.myEnrollment?.progressPct ?? 0
  const resumeHref = course.myEnrollment?.lastLessonId
    ? `/student/courses/${course.slug}/learn/${course.myEnrollment.lastLessonId}`
    : `/student/courses/${course.slug}`

  return (
    <Card className="flex flex-col overflow-hidden border-border bg-surface transition-shadow hover:shadow-[var(--elevation-card-hover)]">
      <div className="relative aspect-video w-full overflow-hidden border-b border-border bg-primary-soft/60">
        {course.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={course.coverUrl}
            alt={course.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-primary">
            <IconBook size={32} aria-hidden />
          </div>
        )}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          <Badge variant={accessMeta.variant}>{accessMeta.label}</Badge>
          {course.levelTag && <Badge variant="secondary">{course.levelTag}</Badge>}
        </div>
      </div>

      <CardHeader className="gap-1.5 pb-2">
        <Link
          href={`/student/courses/${course.slug}`}
          className="line-clamp-2 font-heading text-base font-semibold leading-snug text-foreground hover:text-primary"
        >
          {course.title}
        </Link>
        {course.subtitle && (
          <p className="line-clamp-2 text-xs text-muted-foreground">
            {course.subtitle}
          </p>
        )}
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        {course.skills.length > 0 && <SkillBadges skills={course.skills} />}

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground tabular-nums">
          <span className="flex items-center gap-1">
            <IconPlayerPlay size={13} aria-hidden />
            {course.stats.lessonCount} bài học
          </span>
          <span className="flex items-center gap-1">
            <IconClock size={13} aria-hidden />
            {formatDurationMinutes(course.stats.totalDurationSec)}
          </span>
          <span className="flex items-center gap-1">
            <IconUsers size={13} aria-hidden />
            {course.stats.enrolledCount} học viên
          </span>
        </div>

        {course.hasAccess && (
          <div className="mt-auto space-y-1.5 rounded-lg border border-border bg-bg-subtle/50 p-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Tiến độ khóa học</span>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {progressPct}%
              </span>
            </div>
            <Progress value={progressPct} className="h-1.5" />
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        {course.hasAccess ? (
          <Button asChild size="sm" className="w-full font-semibold">
            <Link href={resumeHref}>
              <span>{progressPct > 0 ? "Tiếp tục học" : "Vào học ngay"}</span>
              <IconArrowRight data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
        ) : (
          <>
            <div className="min-w-0">
              {course.priceVnd ? (
                <span className="font-sans text-sm font-bold text-primary tabular-nums">
                  {formatVnd(course.priceVnd)}
                </span>
              ) : (
                <span className="text-xs font-semibold text-[var(--pending)]">
                  Mở khóa với PRO
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Button asChild variant="outline" size="sm">
                <Link href={`/student/courses/${course.slug}`}>Xem chi tiết</Link>
              </Button>
              {course.accessModel === "pro_included" ? (
                <Button type="button" size="sm" onClick={onOpenUpgrade}>
                  Nâng cấp PRO
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={isCreatingOrder}
                  onClick={() => onBuyCourse(course)}
                >
                  <IconQrcode data-icon="inline-start" aria-hidden />
                  <span>{isCreatingOrder ? "Đang tạo mã..." : "Mua ngay"}</span>
                </Button>
              )}
            </div>
          </>
        )}
      </CardFooter>
    </Card>
  )
}
