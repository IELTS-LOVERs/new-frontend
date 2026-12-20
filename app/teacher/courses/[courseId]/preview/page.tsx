"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import {
  IconBook,
  IconCheck,
  IconChevronLeft,
  IconClipboardCheck,
  IconClock,
  IconExternalLink,
  IconEye,
  IconFileText,
  IconLock,
  IconNotes,
  IconPlayerPlay,
  IconShieldLock,
  IconUsers,
} from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { QueryError } from "@/components/shared/query-states"
import { SkillBadges } from "@/components/shared/skill-badges"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatVnd } from "@/features/billing/lib/format-billing"
import { RichDocView } from "@/features/rich-text/render"
import { useTeacherCourseDetailQuery } from "@/hooks/use-courses"
import type {
  CourseAccessModel,
  CourseDocCategory,
  CourseStatus,
  TeacherCourseLessonDto,
} from "@/lib/api/types/courses"
import { cn } from "@/lib/utils"
import { formatVideoTimestamp, parseVideoEmbed } from "@/lib/video-embed"

const STATUS_BADGE: Record<
  CourseStatus,
  { label: string; variant: "success" | "neutral" | "pending" }
> = {
  published: { label: "Đã xuất bản", variant: "success" },
  draft: { label: "Bản nháp", variant: "pending" },
  archived: { label: "Lưu trữ", variant: "neutral" },
}

const DOC_CATEGORY_ORDER: CourseDocCategory[] = [
  "class_material",
  "homework",
  "slide",
]

const DOC_CATEGORY_LABELS: Record<CourseDocCategory, string> = {
  class_material: "Tài liệu trên lớp",
  homework: "Bài tập về nhà",
  slide: "Slide bài giảng",
}

function formatAccessModelLabel(
  accessModel: CourseAccessModel,
  priceVnd: number | null
): string {
  if (accessModel === "pro_included") {
    return "Gói PRO"
  }
  const priceText = priceVnd ? formatVnd(priceVnd) : "Chưa đặt giá"
  if (accessModel === "standalone") {
    return `Mua lẻ: ${priceText}`
  }
  return `PRO hoặc mua lẻ: ${priceText}`
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    return parsed.protocol === "http:" || parsed.protocol === "https:"
  } catch {
    return false
  }
}

function hasRichDocContent(doc: TeacherCourseLessonDto["summaryDoc"]): boolean {
  return Boolean(doc && Array.isArray(doc.content) && doc.content.length > 0)
}

export default function TeacherCoursePreviewPage() {
  const params = useParams<{ courseId: string }>()
  const courseId = params.courseId

  const courseQuery = useTeacherCourseDetailQuery(courseId)
  const [selectedLessonId, setSelectedLessonId] = React.useState<string | null>(
    null
  )

  const course = courseQuery.data
  const allLessons = React.useMemo(
    () => course?.chapters.flatMap((c) => c.lessons) ?? [],
    [course]
  )

  const activeLesson = React.useMemo(() => {
    if (allLessons.length === 0) return null
    if (selectedLessonId) {
      const matched = allLessons.find((l) => l.id === selectedLessonId)
      if (matched) return matched
    }
    return allLessons[0] ?? null
  }, [allLessons, selectedLessonId])

  if (courseQuery.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }

  if (courseQuery.isError || !course) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
        <Button variant="ghost" size="sm" asChild className="w-fit">
          <Link href={`/teacher/courses/${courseId}/edit`}>
            <IconChevronLeft data-icon="inline-start" aria-hidden />
            <span>Quay lại trình soạn thảo</span>
          </Link>
        </Button>
        <QueryError
          error={courseQuery.error}
          fallbackMessage="Không tải được bản xem trước khóa học."
          onRetry={() => void courseQuery.refetch()}
        />
      </div>
    )
  }

  const statusMeta = STATUS_BADGE[course.status]
  const activeEmbed = activeLesson?.video?.sourceUrl
    ? parseVideoEmbed(activeLesson.video.sourceUrl)
    : null

  const groupedActiveDocs = DOC_CATEGORY_ORDER.map((category) => ({
    category,
    label: DOC_CATEGORY_LABELS[category],
    items: (activeLesson?.documents ?? []).filter(
      (doc) => doc.category === category
    ),
  })).filter((group) => group.items.length > 0)

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-12">
      {/* Preview Banner */}
      <div
        role="region"
        aria-label="Chế độ xem trước của giảng viên"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary-soft/60 px-4 py-3"
      >
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <IconEye size={17} aria-hidden />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-heading text-sm font-semibold text-foreground">
                Chế độ xem trước của giảng viên
              </p>
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Hiển thị giao diện khóa học và nội dung bài giảng ở chế độ chỉ đọc —
              không ghi nhận tiến độ hay thay đổi dữ liệu ghi danh.
            </p>
          </div>
        </div>

        <Button variant="outline" size="sm" asChild className="shrink-0 bg-surface">
          <Link href={`/teacher/courses/${courseId}/edit`}>
            <IconChevronLeft data-icon="inline-start" aria-hidden />
            <span>Quay lại chỉnh sửa</span>
          </Link>
        </Button>
      </div>

      <WorkspaceHeader
        breadcrumbs={[
          { label: "Khóa học", href: "/teacher/courses" },
          { label: course.title, href: `/teacher/courses/${courseId}/edit` },
          { label: "Xem trước" },
        ]}
        title={course.title}
      />

      {/* Student-facing Hero Overview Card */}
      <Card className="overflow-hidden border-border bg-surface">
        <div className="grid grid-cols-1 md:grid-cols-[1.35fr_1fr]">
          <div className="flex flex-col justify-between gap-4 p-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {course.levelTag && (
                  <Badge variant="secondary">{course.levelTag}</Badge>
                )}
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
                <Badge variant="outline">
                  {formatAccessModelLabel(course.accessModel, course.priceVnd)}
                </Badge>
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
                <span className="text-xs font-medium">
                  Khóa học Video IELTS LOVERs
                </span>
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
              <div
                key={idx}
                className="flex items-start gap-2 text-sm text-foreground"
              >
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

      {/* Interactive Syllabus & Lesson Preview */}
      {allLessons.length === 0 ? (
        <Empty className="border border-dashed border-border bg-surface py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
              <IconBook aria-hidden />
            </EmptyMedia>
            <EmptyTitle className="text-base font-semibold">
              Khóa học chưa có bài giảng nào
            </EmptyTitle>
            <EmptyDescription className="text-xs">
              Hãy quay lại trình soạn thảo để thêm chương và bài học trước khi xuất
              bản cho học viên.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Active Lesson Preview */}
          <div className="flex min-w-0 flex-col gap-4">
            {activeLesson && (
              <Card className="border-border bg-surface">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <CardTitle className="font-heading text-base font-bold text-foreground sm:text-lg">
                      {activeLesson.title}
                    </CardTitle>
                    {activeLesson.isFreePreview && (
                      <Badge variant="categoryTeal">Học thử miễn phí</Badge>
                    )}
                    {activeLesson.status === "draft" && (
                      <Badge variant="pending">Bản nháp</Badge>
                    )}
                  </div>
                  <Badge variant="neutral" className="text-[11px]">
                    Xem trước chỉ đọc
                  </Badge>
                </CardHeader>

                <CardContent className="flex flex-col gap-5 pt-5">
                  {/* Video Preview */}
                  {activeEmbed ? (
                    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-black shadow-[var(--elevation-card)]">
                      <iframe
                        src={activeEmbed.embedUrl}
                        title={activeLesson.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="absolute inset-0 h-full w-full border-0"
                      />
                    </div>
                  ) : activeLesson.video?.sourceUrl ? (
                    <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-bg-subtle/40 p-4 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">
                          Video bài giảng
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {activeLesson.video.sourceUrl}
                        </p>
                      </div>
                      {isSafeHttpUrl(activeLesson.video.sourceUrl) && (
                        <Button asChild size="sm" variant="outline">
                          <a
                            href={activeLesson.video.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <IconExternalLink data-icon="inline-start" aria-hidden />
                            <span>Mở video</span>
                          </a>
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-bg-subtle/40 px-4 py-8 text-center">
                      <IconPlayerPlay
                        size={26}
                        className="text-muted-foreground"
                        aria-hidden
                      />
                      <p className="text-sm font-medium text-foreground">
                        Bài học dạng tài liệu &amp; thực hành
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Bài học này không gắn video bài giảng.
                      </p>
                    </div>
                  )}

                  {/* Read-only Tabs: Documents, Summary, Practice */}
                  <Tabs defaultValue="summary" className="w-full">
                    <TabsList className="w-full justify-start overflow-x-auto">
                      <TabsTrigger value="summary" className="gap-1.5 text-xs">
                        <IconNotes size={14} aria-hidden />
                        <span>Tóm tắt bài giảng</span>
                      </TabsTrigger>
                      <TabsTrigger value="documents" className="gap-1.5 text-xs">
                        <IconFileText size={14} aria-hidden />
                        <span>
                          Tài liệu PDF
                          {activeLesson.documents.length > 0
                            ? ` (${activeLesson.documents.length})`
                            : ""}
                        </span>
                      </TabsTrigger>
                      <TabsTrigger value="practice" className="gap-1.5 text-xs">
                        <IconClipboardCheck size={14} aria-hidden />
                        <span>Thực hành</span>
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="summary" className="mt-4">
                      {hasRichDocContent(activeLesson.summaryDoc) ? (
                        <div className="rounded-lg border border-border bg-bg-subtle/30 p-4 text-sm leading-relaxed text-foreground">
                          <RichDocView doc={activeLesson.summaryDoc} />
                        </div>
                      ) : activeLesson.summaryText?.trim() ? (
                        <div className="rounded-lg border border-border bg-bg-subtle/30 p-4">
                          <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                            {activeLesson.summaryText}
                          </p>
                        </div>
                      ) : (
                        <p className="rounded-lg border border-dashed border-border bg-bg-subtle/30 p-4 text-xs text-muted-foreground">
                          Giáo viên chưa thêm nội dung tóm tắt cho bài học này.
                        </p>
                      )}
                    </TabsContent>

                    <TabsContent value="documents" className="mt-4">
                      {groupedActiveDocs.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-border bg-bg-subtle/30 p-4 text-xs text-muted-foreground">
                          Bài học này chưa đính kèm tài liệu PDF.
                        </p>
                      ) : (
                        <div className="flex flex-col gap-3 rounded-lg border border-border bg-bg-subtle/30 p-4">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <IconShieldLock
                              size={15}
                              className="shrink-0 text-primary"
                              aria-hidden
                            />
                            <span>
                              Tài liệu PDF sẽ hiển thị qua trình xem bảo mật có
                              watermark trong lớp học của học viên.
                            </span>
                          </div>
                          {groupedActiveDocs.map((group) => (
                            <div key={group.category} className="space-y-1.5">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                {group.label}
                              </p>
                              <div className="flex flex-col gap-1.5">
                                {group.items.map((doc) => (
                                  <div
                                    key={doc.id}
                                    className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface px-3 py-2 text-xs"
                                  >
                                    <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
                                      <IconFileText
                                        size={14}
                                        className="shrink-0 text-primary"
                                        aria-hidden
                                      />
                                      <span className="truncate">{doc.title}</span>
                                    </span>
                                    {doc.pageCount ? (
                                      <Badge
                                        variant="neutral"
                                        className="shrink-0 font-mono text-[10px] tabular-nums"
                                      >
                                        {doc.pageCount} trang
                                      </Badge>
                                    ) : null}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="practice" className="mt-4">
                      {activeLesson.practiceExamId ? (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-bg-subtle/30 p-4">
                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-foreground">
                              Đã gắn đề thực hành từ Kho đề
                            </p>
                            <p className="font-mono text-xs text-muted-foreground">
                              Mã đề: {activeLesson.practiceExamId}
                            </p>
                          </div>
                          {activeLesson.requirePracticeSubmit ? (
                            <Badge variant="info" className="gap-1">
                              <IconLock size={12} aria-hidden />
                              <span>Bắt buộc nộp bài để mở bài sau</span>
                            </Badge>
                          ) : (
                            <Badge variant="neutral">Không bắt buộc</Badge>
                          )}
                        </div>
                      ) : (
                        <p className="rounded-lg border border-dashed border-border bg-bg-subtle/30 p-4 text-xs text-muted-foreground">
                          Bài học này chưa gắn đề thực hành.
                        </p>
                      )}
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Interactive Syllabus Picker */}
          <Card className="border-border bg-surface lg:sticky lg:top-4">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-heading text-sm font-semibold">
                Đề cương chương trình ({course.chapters.length} chương ·{" "}
                {allLessons.length} bài)
              </CardTitle>
            </CardHeader>
            <CardContent className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto pt-4">
              {course.chapters.map((chapter) => (
                <div
                  key={chapter.id}
                  className="overflow-hidden rounded-lg border border-border"
                >
                  <div className="border-b border-border bg-bg-subtle/60 px-3.5 py-2.5">
                    <h3 className="font-heading text-xs font-semibold text-foreground">
                      {chapter.title}
                    </h3>
                    {chapter.summary && (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {chapter.summary}
                      </p>
                    )}
                  </div>

                  <div className="divide-y divide-border/70">
                    {chapter.lessons.map((lesson) => {
                      const isCurrent = activeLesson?.id === lesson.id
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => setSelectedLessonId(lesson.id)}
                          aria-pressed={isCurrent}
                          className={cn(
                            "flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-surface-hover",
                            isCurrent && "bg-primary-soft/60"
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                              isCurrent
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-surface text-muted-foreground"
                            )}
                          >
                            <IconPlayerPlay size={11} aria-hidden />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={cn(
                                  "text-xs leading-snug",
                                  isCurrent
                                    ? "font-semibold text-primary"
                                    : "font-medium text-foreground"
                                )}
                              >
                                {lesson.title}
                              </span>
                              {lesson.isFreePreview && (
                                <Badge
                                  variant="categoryTeal"
                                  className="px-1.5 py-0 text-[10px]"
                                >
                                  Học thử
                                </Badge>
                              )}
                              {lesson.status === "draft" && (
                                <Badge
                                  variant="pending"
                                  className="px-1.5 py-0 text-[10px]"
                                >
                                  Nháp
                                </Badge>
                              )}
                            </div>

                            {lesson.video?.durationSec ? (
                              <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground tabular-nums">
                                {formatVideoTimestamp(lesson.video.durationSec)}
                              </span>
                            ) : null}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
