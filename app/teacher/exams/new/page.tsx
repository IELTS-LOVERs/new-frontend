"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { parseAsString, useQueryState } from "nuqs"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { IconChevronRight, IconClock } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { formatApiError } from "@/lib/api/error-messages"
import { useCreateExamMutation } from "@/hooks/use-exams"
import {
  EXAM_STRUCT_TEMPLATES,
  PRACTICE_TEMPLATES,
  listeningSection,
  readingSection,
} from "./exam-templates"

export default function NewExamPage() {
  const router = useRouter()
  const [kindParam] = useQueryState("kind", parseAsString.withDefault("mock"))
  const isPractice = kindParam === "practice"

  const templates = isPractice ? PRACTICE_TEMPLATES : EXAM_STRUCT_TEMPLATES
  const [selected, setSelected] = React.useState(isPractice ? "practice_reading" : "full")
  const [standalonePart, setStandalonePart] = React.useState(1)
  const effectiveSelected = templates.some((t) => t.id === selected)
    ? selected
    : templates[0].id

  const createMutation = useCreateExamMutation()

  const showPartPicker =
    effectiveSelected === "practice_reading" ||
    effectiveSelected === "practice_listening"
  const maxStandaloneParts = effectiveSelected === "practice_listening" ? 4 : 3
  const effectivePart = showPartPicker
    ? Math.min(maxStandaloneParts, Math.max(1, standalonePart))
    : 1

  const handleCreate = async () => {
    const tpl = templates.find((t) => t.id === effectiveSelected) ?? templates[0]
    const sections =
      effectiveSelected === "practice_reading"
        ? [readingSection(effectivePart)]
        : effectiveSelected === "practice_listening"
          ? [listeningSection(effectivePart)]
          : tpl.buildSections()
    const defaultTitle =
      effectiveSelected === "practice_reading"
        ? `Bài luyện tập Reading Passage ${effectivePart}`
        : effectiveSelected === "practice_listening"
          ? `Bài luyện tập Listening Part ${effectivePart}`
          : isPractice
            ? `Bài luyện tập ${tpl.name}`
            : tpl.id === "custom"
              ? "Đề thi mới"
              : `Đề thi ${tpl.name}`

    const isSinglePartPractice =
      effectiveSelected === "practice_reading" ||
      effectiveSelected === "practice_listening" ||
      effectiveSelected === "practice_writing_task1" ||
      effectiveSelected === "practice_writing_task2"
    const practicePart =
      effectiveSelected === "practice_writing_task2"
        ? 2
        : effectiveSelected === "practice_writing_task1"
          ? 1
          : effectivePart

    try {
      const created = await createMutation.mutateAsync({
        title: defaultTitle,
        description: tpl.description,
        durationMinutes: tpl.duration,
        kind: isPractice ? "practice" : "mock",
        scoringMode: isPractice ? "raw" : "band",
        curriculum:
          isPractice && isSinglePartPractice
            ? { part: practicePart }
            : undefined,
        sections,
      })
      toast.success(isPractice ? "Đã tạo bản nháp bài luyện tập" : "Đã tạo bản nháp đề thi", {
        description: `Mẫu: ${tpl.name}`,
      })
      router.replace(`/teacher/exams/${created.id}/edit`)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tạo đề thi. Vui lòng thử lại."))
    }
  }

  const breadcrumbs = React.useMemo(
    () => [
      { label: "Tổng quan", href: "/teacher" },
      {
        label: "Đề thi & Bộ đề",
        href: `/teacher/materials/exams?tab=${isPractice ? "practice" : "mock"}`,
      },
      { label: isPractice ? "Tạo bài mới" : "Tạo đề mới" },
    ],
    [isPractice]
  )

  const headerActions = React.useMemo(
    () => (
      <Button variant="outline" size="sm" asChild>
        <Link href={isPractice ? "/teacher/exams/new" : "/teacher/exams/new?kind=practice"}>
          {isPractice ? "Chuyển sang tạo Đề thi (Mock)" : "Chuyển sang tạo Bài luyện tập"}
        </Link>
      </Button>
    ),
    [isPractice]
  )

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <WorkspaceHeader
        breadcrumbs={breadcrumbs}
        title={isPractice ? "Tạo bài luyện tập mới" : "Tạo đề thi mới"}
        description={
          isPractice
            ? "Chọn mẫu luyện tập theo từng phần lẻ (Passage/Part/Task), trọn bộ một kỹ năng hoặc tự phối nhiều phần cho học sinh tự do ôn luyện."
            : "Chọn mẫu để khởi tạo bản nháp đề thi chính thức. Bạn có thể thêm/xoá phần và câu hỏi trong trình soạn đề."
        }
        actions={headerActions}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {templates.map((tpl) => {
          const active = effectiveSelected === tpl.id
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => setSelected(tpl.id)}
              className={cn(
                "rounded-lg border p-4 text-left transition-all",
                active
                  ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                  : "border-border bg-surface hover:border-primary/40"
              )}
            >
              <div className="flex items-start justify-between">
                <span
                  className={cn(
                    "flex size-10 items-center justify-center rounded-lg",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <tpl.icon size={20} />
                </span>
                {active && <Badge variant="default">Đã chọn</Badge>}
              </div>
              <h2 className="mt-3 font-heading text-base font-bold text-foreground">
                {tpl.name}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">{tpl.description}</p>
              <div className="mt-3 flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1 font-mono tabular-nums">
                  <IconClock size={12} /> {tpl.duration} phút
                </span>
                <span>·</span>
                <span>{tpl.sections}</span>
              </div>
            </button>
          )
        })}
      </div>

      {showPartPicker && (
        <Card className="border-primary/25 bg-primary/5 shadow-none">
          <CardHeader className="mb-0 items-center">
            <CardTitle className="font-heading text-sm font-bold">
              {effectiveSelected === "practice_reading"
                ? "Chọn Passage muốn tạo"
                : "Chọn Part muốn tạo"}
            </CardTitle>
            <CardDescription className="text-xs">
              {effectiveSelected === "practice_reading"
                ? "Tạo bài đọc lẻ đúng số Passage (Passage 1, Passage 2 hoặc Passage 3)."
                : "Tạo bài nghe lẻ đúng số Part (Part 1–4)."}
            </CardDescription>
            <CardAction>
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                spacing={2}
                value={String(effectivePart)}
                onValueChange={(value) => {
                  if (value) setStandalonePart(Number(value))
                }}
              >
                {Array.from({ length: maxStandaloneParts }, (_, idx) => idx + 1).map((num) => (
                  <ToggleGroupItem key={num} value={String(num)} className="text-xs font-semibold">
                    {effectiveSelected === "practice_reading"
                      ? `Passage ${num}`
                      : `Part ${num}`}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </CardAction>
          </CardHeader>
        </Card>
      )}

      <Card className="border-border shadow-none">
        <CardHeader className="mb-0 items-center">
          <CardTitle className="font-heading text-base font-bold">
            {isPractice ? "Sẵn sàng soạn bài luyện tập?" : "Sẵn sàng soạn đề thi?"}
          </CardTitle>
          <CardDescription className="text-xs">
            Bản nháp sẽ được tạo và tự động lưu. Bạn có thể cập nhật học liệu (video, từ vựng)
            bất cứ lúc nào.
          </CardDescription>
          <CardAction>
            <Button
              variant="default"
              size="sm"
              className="font-semibold"
              onClick={handleCreate}
              disabled={createMutation.isPending}
            >
              {createMutation.isPending
                ? "Đang tạo…"
                : isPractice
                  ? "Tạo bài luyện tập"
                  : "Tạo đề thi"}
              <IconChevronRight data-icon="inline-end" aria-hidden />
            </Button>
          </CardAction>
        </CardHeader>
      </Card>
    </div>
  )
}
