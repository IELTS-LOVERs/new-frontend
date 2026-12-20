"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useParams } from "next/navigation"
import { IconChevronLeft, IconExternalLink } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { QueryError } from "@/components/shared/query-states"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useTeacherCourseDetailQuery } from "@/hooks/use-courses"

const CourseBuilder = dynamic(
  () =>
    import("@/features/courses/components/course-builder").then(
      (mod) => mod.CourseBuilder
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    ),
  }
)

export default function TeacherCourseEditPage() {
  const params = useParams<{ courseId: string }>()
  const courseId = params.courseId

  const courseQuery = useTeacherCourseDetailQuery(courseId)

  if (courseQuery.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    )
  }

  if (courseQuery.isError || !courseQuery.data) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
        <Button variant="ghost" size="sm" asChild className="w-fit">
          <Link href="/teacher/courses">
            <IconChevronLeft data-icon="inline-start" aria-hidden />
            <span>Danh sách khóa học</span>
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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-12">
      <WorkspaceHeader
        breadcrumbs={[
          { label: "Khóa học", href: "/teacher/courses" },
          { label: course.title },
        ]}
        title={`Biên soạn: ${course.title}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/teacher/courses/${courseId}/preview`}>
                <IconExternalLink data-icon="inline-start" aria-hidden />
                <span>Xem trước trang học viên</span>
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/teacher/courses">
                <IconChevronLeft data-icon="inline-start" aria-hidden />
                <span>Tất cả khóa học</span>
              </Link>
            </Button>
          </div>
        }
      />

      <CourseBuilder course={course} />
    </div>
  )
}
