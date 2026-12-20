"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useParams } from "next/navigation"
import {
  IconChevronLeft,
  IconClipboardCheck,
  IconCrown,
  IconFileText,
  IconLock,
  IconMessageCircle,
  IconNotes,
} from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { QueryError } from "@/components/shared/query-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UpgradeProDialog } from "@/features/billing/components/upgrade-pro-dialog"
import { CourseLessonNotes } from "@/features/courses/components/course-lesson-notes"
import { CourseLessonQa } from "@/features/courses/components/course-lesson-qa"
import { CourseSyllabusSidebar } from "@/features/courses/components/course-syllabus-sidebar"
import { CourseVideoPlayer } from "@/features/courses/components/course-video-player"
import { LessonPracticeCard } from "@/features/courses/components/lesson-practice-card"
import {
  useCourseLessonQuery,
  useUpdateLessonProgressMutation,
} from "@/hooks/use-courses"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import { useAuthStore } from "@/stores/auth.store"

/**
 * Bundle Isolation: pdfjs-dist is loaded lazily ONLY inside this classroom route
 * with ssr:false so non-course routes and initial bundles stay lean.
 */
const ProtectedPdfViewer = dynamic(
  () =>
    import("@/features/courses/components/protected-pdf-viewer").then(
      (mod) => mod.ProtectedPdfViewer
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-96 w-full rounded-lg" />,
  }
)

export default function CourseLessonClassroomPage() {
  const params = useParams<{ slug: string; lessonId: string }>()
  const slug = params.slug
  const lessonId = params.lessonId
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  const [upgradeOpen, setUpgradeOpen] = React.useState(false)
  const currentVideoSecRef = React.useRef<number>(0)

  const lessonQuery = useCourseLessonQuery(slug, lessonId)
  const progressMutation = useUpdateLessonProgressMutation(slug, lessonId)
  const { mutate: saveProgress } = progressMutation
  const canSaveProgress = isAuthenticated && Boolean(lessonQuery.data?.course.hasAccess)

  const handleSaveProgress = React.useCallback(
    (payload: {
      watchedSec?: number
      videoCompleted?: boolean
      markCompleted?: boolean
    }) => {
      if (!canSaveProgress) return
      saveProgress(payload)
    },
    [canSaveProgress, saveProgress]
  )

  if (lessonQuery.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
        <Skeleton className="h-8 w-72" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex flex-col gap-4">
            <Skeleton className="aspect-video w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  if (lessonQuery.isError || !lessonQuery.data) {
    const err = lessonQuery.error
    const errCode = err instanceof ApiError ? err.code : ""
    const isLocked =
      errCode === "COURSE_LESSON_LOCKED" ||
      errCode === "COURSE_NOT_ENROLLED" ||
      errCode === "PREMIUM_REQUIRED"

    if (isLocked) {
      return (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 py-8">
          <Card className="border-border bg-surface">
            <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
              <div className="flex size-12 items-center justify-center rounded-xl bg-[var(--pending-bg)] text-[var(--pending)]">
                <IconLock size={24} aria-hidden />
              </div>
              <div className="space-y-1.5">
                <h1 className="font-heading text-lg font-semibold text-foreground">
                  {errCode === "PREMIUM_REQUIRED"
                    ? "Bài học yêu cầu tài khoản PRO"
                    : errCode === "COURSE_NOT_ENROLLED"
                      ? "Bạn chưa ghi danh khóa học này"
                      : "Bài học đang được khóa theo lộ trình tuần tự"}
                </h1>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {formatApiError(err, "Vui lòng mở khóa hoặc hoàn thành bài trước đó.")}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/student/courses/${slug}`}>
                    <IconChevronLeft data-icon="inline-start" aria-hidden />
                    <span>Quay lại trang khóa học</span>
                  </Link>
                </Button>
                {errCode === "PREMIUM_REQUIRED" && (
                  <Button size="sm" onClick={() => setUpgradeOpen(true)}>
                    <IconCrown data-icon="inline-start" aria-hidden />
                    <span>Nâng cấp PRO</span>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
          <UpgradeProDialog open={upgradeOpen} onOpenChange={setUpgradeOpen} />
        </div>
      )
    }

    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
        <Button variant="ghost" size="sm" asChild className="w-fit">
          <Link href={`/student/courses/${slug}`}>
            <IconChevronLeft data-icon="inline-start" aria-hidden />
            <span>Quay lại khóa học</span>
          </Link>
        </Button>
        <QueryError
          error={lessonQuery.error}
          fallbackMessage="Không tải được nội dung bài học."
          onRetry={() => void lessonQuery.refetch()}
        />
      </div>
    )
  }

  const data = lessonQuery.data
  const totalLessonsCount = data.chapters.reduce(
    (sum, ch) => sum + ch.lessons.length,
    0
  )

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 pb-12">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Khóa học", href: "/student/courses" },
          { label: data.course.title, href: `/student/courses/${data.course.slug}` },
          { label: data.lesson.title },
        ]}
        title={data.lesson.title}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href={`/student/courses/${data.course.slug}`}>
              <IconChevronLeft data-icon="inline-start" aria-hidden />
              <span>Trang khóa học</span>
            </Link>
          </Button>
        }
      />

      {/* Mobile Drawer Trigger appears at top of classroom on < lg */}
      <div className="lg:hidden">
        <CourseSyllabusSidebar
          mode="mobile"
          slug={data.course.slug}
          courseTitle={data.course.title}
          progressPct={data.course.progressPct}
          completedLessonsCount={data.course.completedLessonsCount}
          totalLessonsCount={totalLessonsCount}
          unlockMode={data.course.unlockMode}
          chapters={data.chapters}
          currentLessonId={data.lesson.id}
        />
      </div>

      {/* 2-Column Coursera Layout: 70% Video + 4 Tabs | 30% Syllabus Sidebar */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
              {data.lesson.title}
            </h2>
            {data.lesson.isFreePreview && (
              <Badge variant="categoryTeal">Học thử miễn phí</Badge>
            )}
          </div>

          <CourseVideoPlayer
            key={data.lesson.id}
            slug={data.course.slug}
            lessonId={data.lesson.id}
            lessonTitle={data.lesson.title}
            video={data.lesson.video}
            initialWatchedSec={
              data.progress?.watchedSec ?? data.progress?.maxWatchedSec ?? 0
            }
            isCompleted={Boolean(data.progress?.completedAt)}
            canMarkCompleted={canSaveProgress && (data.course.unlockMode !== "sequential" || !data.lesson.video)}
            prevLessonId={data.prevLessonId}
            nextLessonId={data.nextLessonId}
            onSaveProgress={handleSaveProgress}
            onTimeUpdate={(sec) => {
              currentVideoSecRef.current = sec
            }}
            isSavingProgress={progressMutation.isPending}
          />

          <Tabs defaultValue="pdf" className="w-full">
            <TabsList className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="pdf" className="gap-1.5 text-xs">
                <IconFileText size={14} aria-hidden />
                <span>
                  Tài liệu PDF
                  {data.lesson.documents.length > 0
                    ? ` (${data.lesson.documents.length})`
                    : ""}
                </span>
              </TabsTrigger>
              <TabsTrigger value="practice" className="gap-1.5 text-xs">
                <IconClipboardCheck size={14} aria-hidden />
                <span>Thực hành</span>
              </TabsTrigger>
              <TabsTrigger value="notes" className="gap-1.5 text-xs">
                <IconNotes size={14} aria-hidden />
                <span>Tóm tắt &amp; Ghi chú</span>
              </TabsTrigger>
              <TabsTrigger value="qa" className="gap-1.5 text-xs">
                <IconMessageCircle size={14} aria-hidden />
                <span>Hỏi đáp</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pdf" className="mt-4">
              <ProtectedPdfViewer
                slug={data.course.slug}
                lessonId={data.lesson.id}
                documents={data.lesson.documents}
              />
            </TabsContent>

            <TabsContent value="practice" className="mt-4">
              <LessonPracticeCard
                slug={data.course.slug}
                lessonId={data.lesson.id}
                practiceExam={data.lesson.practiceExam}
                practiceSubmitted={Boolean(data.progress?.practiceSubmitted)}
              />
            </TabsContent>

            <TabsContent value="notes" className="mt-4">
              <CourseLessonNotes
                summaryDoc={data.lesson.summaryDoc}
                summaryText={data.lesson.summaryText}
                initialNote={data.progress?.personalNote ?? ""}
                getCurrentVideoSec={() =>
                  currentVideoSecRef.current ||
                  data.progress?.watchedSec ||
                  0
                }
                onSaveNote={(personalNote) =>
                  progressMutation.mutateAsync({ personalNote })
                }
                isSaving={progressMutation.isPending}
                canSaveNote={canSaveProgress}
              />
            </TabsContent>

            <TabsContent value="qa" className="mt-4">
              <CourseLessonQa slug={data.course.slug} lessonId={data.lesson.id} />
            </TabsContent>
          </Tabs>
        </div>

        {/* Desktop Right Sidebar */}
        <div className="hidden lg:block">
          <CourseSyllabusSidebar
            mode="desktop"
            slug={data.course.slug}
            courseTitle={data.course.title}
            progressPct={data.course.progressPct}
            completedLessonsCount={data.course.completedLessonsCount}
            totalLessonsCount={totalLessonsCount}
            unlockMode={data.course.unlockMode}
            chapters={data.chapters}
            currentLessonId={data.lesson.id}
          />
        </div>
      </div>
    </div>
  )
}
