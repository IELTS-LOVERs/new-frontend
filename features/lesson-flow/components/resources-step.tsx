"use client"

import * as React from "react"
import Link from "next/link"
import { IconCheck, IconCrown, IconLock } from "@tabler/icons-react"
import { ResultDetailTable } from "@/app/student/results/[attemptId]/_components/result-detail-table"
import { buildRowsBySkill } from "@/app/student/results/[attemptId]/_components/result-helpers"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { DiscussionPanel } from "@/features/discussions/components/discussion-panel"
import { PostSubmissionResources } from "@/features/practice/components/post-submission-resources"
import { useAttemptResultQuery } from "@/hooks/use-attempts"
import { useExamDetailQuery } from "@/hooks/use-exams"
import { isAttemptScoreHidden } from "@/lib/score-format"
import type { IExamPostSubmissionResources, SkillType } from "@/lib/api/types"

export interface ResourcesStepProps {
  attemptId: string
  resources: IExamPostSubmissionResources | null
  resourcesLocked: boolean
  richMedia?: Record<string, string>
  readOnly?: boolean
  isCompleted?: boolean
  onCompleteStep: () => void
}

export function ResourcesStep({
  attemptId,
  resources,
  resourcesLocked,
  richMedia,
  readOnly = false,
  isCompleted = false,
  onCompleteStep,
}: ResourcesStepProps) {
  const resultQuery = useAttemptResultQuery(attemptId)
  const examId = resultQuery.data?.examId ?? ""
  const examQuery = useExamDetailQuery(examId, Boolean(examId))

  const result = resultQuery.data
  const isScoreHidden = result ? isAttemptScoreHidden(result) : false

  const rowsBySkill = React.useMemo(
    () => (result ? buildRowsBySkill(result, examQuery.data) : null),
    [result, examQuery.data]
  )

  const availableSkills = React.useMemo(() => {
    if (!rowsBySkill) return [] as SkillType[]
    return (["listening", "reading", "writing"] as const).filter(
      (s) => rowsBySkill[s].length > 0
    )
  }, [rowsBySkill])

  const [activeTab, setActiveTab] = React.useState<SkillType>("listening")
  const [filter, setFilter] = React.useState<string>("all")

  const currentTab: SkillType = availableSkills.includes(activeTab)
    ? activeTab
    : (availableSkills[0] ?? "listening")

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-lg font-bold text-foreground">
            Học liệu &amp; giải thích chi tiết
          </h2>
          <p className="text-xs text-muted-foreground">
            Xem video chữa bài, tài liệu hướng dẫn và giải thích đáp án từng câu.
          </p>
        </div>

        {!readOnly && (
          <Button
            type="button"
            variant={isCompleted ? "secondary" : "default"}
            size="sm"
            onClick={onCompleteStep}
          >
            <IconCheck data-icon="inline-start" aria-hidden />
            <span>
              {isCompleted ? "Đã hoàn thành bước" : "Đánh dấu hoàn thành"}
            </span>
          </Button>
        )}
      </div>

      {resourcesLocked ? (
        <Empty className="border border-border bg-bg-subtle">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <IconLock aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Học liệu nâng cao đang được khoá</EmptyTitle>
            <EmptyDescription>
              Video bài giảng, tài liệu PDF và bộ từ vựng chuyên sâu dành cho
              tài khoản Nâng cao (PRO). Bạn vẫn có thể xem phần giải thích đáp án
              bên dưới.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="sm" asChild>
              <Link href="/student/upgrade">
                <IconCrown data-icon="inline-start" aria-hidden />
                <span>Nâng cấp PRO ngay</span>
              </Link>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        resources && (
          <PostSubmissionResources
            resources={resources}
            richMedia={richMedia}
          />
        )
      )}

      {resultQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-48 w-full rounded-lg" />
        </div>
      ) : (
        result &&
        rowsBySkill &&
        availableSkills.length > 0 && (
          <ResultDetailTable
            rowsBySkill={rowsBySkill}
            availableSkills={availableSkills}
            hasWritingSection={availableSkills.includes("writing")}
            isScoreHidden={isScoreHidden}
            richMedia={{ ...result.richMedia, ...richMedia }}
            currentTab={currentTab}
            filter={filter}
            onSelectTab={(t) => setActiveTab(t)}
            onSelectFilter={(f) => setFilter(f ?? "all")}
          />
        )
      )}

      {result &&
        !isScoreHidden &&
        (result.examKind ?? examQuery.data?.kind) === "practice" &&
        examQuery.data?.purpose !== "placement" &&
        examQuery.data?.discussionEnabled !== false &&
        Boolean(examId) && (
          <DiscussionPanel
            examId={examId}
            questionCount={result.questionCount ?? 0}
          />
        )}
    </div>
  )
}
