"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconArrowRight,
  IconCheck,
  IconClipboardCheck,
  IconLock,
} from "@tabler/icons-react"
import { ClipboardCheck } from "kubai-icons-react"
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

export interface LessonPracticeCardProps {
  slug: string
  lessonId: string
  practiceExam: {
    id: string
    title: string
    isPublished: boolean
    requirePracticeSubmit: boolean
  } | null
  practiceSubmitted: boolean
}

export function LessonPracticeCard({
  slug,
  lessonId,
  practiceExam,
  practiceSubmitted,
}: LessonPracticeCardProps) {
  if (!practiceExam) {
    return (
      <Empty className="border border-dashed border-border bg-bg-subtle/40 py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
            <ClipboardCheck aria-hidden />
          </EmptyMedia>
          <EmptyTitle className="text-sm font-semibold">
            Bài học này chưa gắn đề thực hành
          </EmptyTitle>
          <EmptyDescription className="text-xs">
            Bạn có thể xem video bài giảng và đọc tài liệu PDF đi kèm để hoàn thành bài học.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const returnToCourse = `/student/courses/${slug}/learn/${lessonId}`
  const practiceHref = `/exam/start/practice/${practiceExam.id}?returnToCourse=${encodeURIComponent(
    returnToCourse
  )}`

  return (
    <Card className="border-border bg-surface">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <IconClipboardCheck size={18} className="text-primary" aria-hidden />
          <CardTitle className="font-heading text-sm font-semibold sm:text-base">
            Bài tập thực hành từ Kho đề
          </CardTitle>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {practiceSubmitted ? (
            <Badge variant="success" className="gap-1">
              <IconCheck size={12} aria-hidden />
              <span>Đã nộp bài</span>
            </Badge>
          ) : (
            <Badge variant="pending">Chưa hoàn thành</Badge>
          )}

          {practiceExam.requirePracticeSubmit && practiceExam.isPublished && (
            <Badge variant="info" className="gap-1">
              <IconLock size={12} aria-hidden />
              <span>Bắt buộc nộp để mở bài sau</span>
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col justify-between gap-4 pt-4 sm:flex-row sm:items-center">
        <div className="min-w-0 space-y-1">
          <h3 className="font-heading text-sm font-semibold text-foreground sm:text-base">
            {practiceExam.title}
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {!practiceExam.isPublished
              ? "Đề thực hành hiện tạm ẩn bởi giảng viên — yêu cầu bắt buộc đã được miễn để bạn tiếp tục học."
              : practiceSubmitted
                ? "Bạn đã hoàn thành tối thiểu 1 lượt làm bài. Có thể làm lại để củng cố kiến thức."
                : "Hoàn thành đề thực hành ngay trong phòng làm bài và quay lại bài học sau khi nộp."}
          </p>
        </div>

        {practiceExam.isPublished && (
          <Button asChild size="sm" className="shrink-0 font-semibold">
            <Link href={practiceHref}>
              <span>{practiceSubmitted ? "Làm lại bài thực hành" : "Làm bài thực hành ngay"}</span>
              <IconArrowRight data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
