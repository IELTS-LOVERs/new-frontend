"use client"

import * as React from "react"
import Link from "next/link"
import { EmptyState } from "@/components/shared/empty-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  IconBallpen,
  IconBook,
  IconHeadphones,
  IconMicrophone,
  IconMusic,
  type TablerIcon,
} from "@tabler/icons-react"
import { isRichDocEmpty } from "@/features/rich-text/plain-text"
import { SKILL_LABEL } from "@/lib/format"
import type { TeacherExamSection } from "@/lib/api/exams"
import type { SkillType } from "@/lib/api/types"

const SKILL_ICON: Record<SkillType, TablerIcon> = {
  listening: IconHeadphones,
  reading: IconBook,
  writing: IconBallpen,
  speaking: IconMicrophone,
}

export interface ExamDetailOverviewTabProps {
  examId: string
  sections: TeacherExamSection[]
}

export function ExamDetailOverviewTab({ examId, sections }: ExamDetailOverviewTabProps) {
  if (sections.length === 0) {
    return (
      <EmptyState
        icon={IconBook}
        title="Đề chưa có phần nào"
        description="Mở trình soạn đề để thêm phần và câu hỏi."
        action={
          <Button asChild>
            <Link href={`/teacher/exams/${examId}/edit`}>Soạn đề</Link>
          </Button>
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {sections.map((section, index) => {
        const sectionAny = section as TeacherExamSection & { media?: Array<{ type: string }> }
        const hasAudio =
          (sectionAny.media ?? []).some((m) => m.type === "audio") ||
          (sectionAny.mediaIds?.length ?? 0) > 0
        const questionCount = (section.questionGroups ?? []).reduce(
          (sum, g) => sum + g.questions.length,
          0
        )
        const firstGroupType = section.questionGroups?.[0]?.groupType
        const hasPassage =
          Boolean(section.passageText?.trim()) || !isRichDocEmpty(section.passageDoc)

        return (
          <Card key={`${section.skill}-${index}`} padding="compact" className="border-border">
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  {React.createElement(SKILL_ICON[section.skill], { size: 19 })}
                </span>
                <div className="flex flex-col gap-1">
                  <p className="font-medium text-foreground">{section.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {SKILL_LABEL[section.skill]} ·{" "}
                    <span className="font-mono tabular-nums">{questionCount}</span> câu hỏi
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {section.skill === "listening" && (
                      <Badge
                        variant={hasAudio ? "secondary" : "destructive"}
                        className="gap-1 text-[10px] font-normal"
                      >
                        <IconMusic size={10} />
                        {hasAudio ? "Có audio" : "Thiếu audio"}
                      </Badge>
                    )}
                    {section.skill === "reading" && (
                      <Badge
                        variant={hasPassage ? "secondary" : "destructive"}
                        className="text-[10px] font-normal"
                      >
                        {hasPassage ? "Có bài đọc" : "Thiếu bài đọc"}
                      </Badge>
                    )}
                    {questionCount > 0 && firstGroupType && (
                      <Badge variant="outline" className="text-[10px] font-normal">
                        {firstGroupType.replace(/_/g, " ")}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <Badge variant="outline" className="h-fit w-fit font-mono tabular-nums">
                {section.skill === "reading"
                  ? `Passage ${section.part}`
                  : section.skill === "writing"
                    ? `Task ${section.part}`
                    : `Part ${section.part}`}
              </Badge>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
