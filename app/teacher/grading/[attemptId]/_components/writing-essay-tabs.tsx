"use client"

import { IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MediaImages } from "@/features/exam-engine/components/exam-media"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { partitionWritingInstructions } from "@/features/exam-engine/lib/writing-layout"
import { RichDocView } from "@/features/rich-text/render"
import { RevisionWorkspace } from "@/features/writing-revision/components/revision-workspace"
import type { WritingRevisionController } from "@/features/writing-revision/hooks/use-revision-controller"
import type {
  WritingOutlineDto,
  WritingRevision,
  WritingTaskGradingView,
  WritingTaskType,
  WritingTelemetryDto,
} from "@/lib/api/types"
import { WRITING_TASK_TYPE_LABEL } from "@/lib/format"
import { OutlineReferenceCard } from "./outline-reference-card"
import { TelemetryChip } from "./telemetry-chip"

export interface WritingEssayTabsProps {
  attemptId?: string
  activeTask: "task1" | "task2"
  onActiveTaskChange: (task: "task1" | "task2") => void
  studentName: string
  task1Data?: WritingTaskGradingView
  task2Data?: WritingTaskGradingView
  revisions?: {
    task1?: WritingRevision
    task2?: WritingRevision
  }
  revisionControllers?: {
    task1?: WritingRevisionController
    task2?: WritingRevisionController
  }
  writingOutlines?: WritingOutlineDto[]
  writingTelemetry?: WritingTelemetryDto[]
  readOnly?: boolean
  readOnlyReason?: string
}

interface WritingTaskPanelProps {
  attemptId?: string
  taskNumber: 1 | 2
  minWords: number
  studentName: string
  taskData?: WritingTaskGradingView
  revision?: WritingRevision
  revisionController?: WritingRevisionController
  outline?: WritingOutlineDto | null
  telemetry?: WritingTelemetryDto | null
  readOnly?: boolean
  readOnlyReason?: string
}

function resolveTaskTelemetry(
  taskNumber: 1 | 2,
  hasBothTasks: boolean,
  revision?: WritingRevision,
  outline?: WritingOutlineDto | null,
  telemetries: WritingTelemetryDto[] = []
): WritingTelemetryDto | null {
  if (telemetries.length === 0) return null
  const qId = revision?.questionId ?? outline?.questionId
  if (qId) {
    const matched = telemetries.find((t) => t.questionId === qId)
    if (matched) return matched
  }
  if (!hasBothTasks && telemetries.length === 1) {
    return telemetries[0]
  }
  return taskNumber === 1 ? (telemetries[0] ?? null) : (telemetries[1] ?? null)
}

function WritingTaskPanel({
  attemptId,
  taskNumber,
  minWords,
  studentName,
  taskData,
  revision,
  revisionController,
  outline,
  telemetry,
  readOnly = false,
  readOnlyReason,
}: WritingTaskPanelProps) {
  if (!taskData) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Bài thi này không có Writing Task {taskNumber}.
      </p>
    )
  }

  const subtypeLabel =
    taskData.writingTaskType &&
    taskData.writingTaskType in WRITING_TASK_TYPE_LABEL
      ? WRITING_TASK_TYPE_LABEL[taskData.writingTaskType as WritingTaskType]
      : null

  const instructionLayout = partitionWritingInstructions(
    taskNumber === 1 ? "task1" : "task2",
    taskData.instructions,
    taskData.instructionsDoc
  )

  return (
    <div className="flex flex-col gap-4">
      <Card padding="default" className="bg-muted/20">
        <CardHeader className="mb-2 flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="font-mono text-xs font-semibold tracking-wider text-primary uppercase">
              Đề bài Task {taskNumber}
            </CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {instructionLayout.headerGuidance}
            </p>
          </div>
          {subtypeLabel && (
            <Badge variant="outline" className="font-mono text-[10px] font-medium">
              {subtypeLabel}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-3 text-sm leading-relaxed text-foreground">
          {instructionLayout.leadIn && (
            <p className="text-xs font-medium text-foreground">
              {instructionLayout.leadIn}
            </p>
          )}

          <div className="rounded-md border border-border bg-surface p-3 text-[15px] leading-relaxed font-semibold text-foreground">
            {taskData.promptDoc ? (
              <RichDocView
                doc={taskData.promptDoc}
                className="text-[15px] leading-relaxed font-semibold text-foreground"
              />
            ) : taskData.prompt ? (
              <div className="whitespace-pre-line">
                <RichText text={taskData.prompt} />
              </div>
            ) : (
              <p className="text-xs font-normal text-muted-foreground">
                Không có nội dung đề bài cho phần này.
              </p>
            )}
          </div>

          {instructionLayout.afterPromptDoc ? (
            <div className="text-xs leading-relaxed text-muted-foreground">
              <RichDocView doc={instructionLayout.afterPromptDoc} />
            </div>
          ) : instructionLayout.afterPrompt ? (
            <div className="text-xs leading-relaxed whitespace-pre-line text-muted-foreground">
              {instructionLayout.afterPrompt}
            </div>
          ) : null}

          <MediaImages
            media={taskData.media}
            zoomable
            imageClassName="mx-auto max-h-[300px] w-auto bg-white p-2 object-contain"
            className="mt-2"
          />
        </CardContent>
      </Card>

      <OutlineReferenceCard outline={outline} />

      <Card padding="default">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex flex-col gap-0.5">
            <CardTitle className="font-heading text-sm font-bold">
              Bài viết của học sinh &amp; Sửa bài (Suggest Mode)
            </CardTitle>
            <CardDescription className="text-xs">
              Bài làm đã nộp của {studentName}
            </CardDescription>
          </div>
          <CardAction>
            {taskData.wordCount >= minWords ? (
              <Badge variant="success" className="gap-1 font-mono text-xs font-normal tabular-nums">
                <IconCircleCheck className="size-3" aria-hidden />
                <span>{taskData.wordCount} từ (Đủ số từ)</span>
              </Badge>
            ) : (
              <Badge variant="warning" className="gap-1 font-mono text-xs font-normal tabular-nums">
                <IconAlertTriangle className="size-3" aria-hidden />
                <span>{taskData.wordCount} từ (Dưới {minWords} từ)</span>
              </Badge>
            )}
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 pt-3">
          <TelemetryChip telemetry={telemetry} />

          {attemptId ? (
            <RevisionWorkspace
              attemptId={attemptId}
              task={taskNumber}
              role="teacher"
              initialRevision={revision ?? null}
              fallbackStudentContent={taskData.studentContent}
              readOnly={readOnly}
              readOnlyReason={readOnlyReason}
              controller={revisionController}
            />
          ) : (
            <div className="exam-prose whitespace-pre-line select-text text-foreground">
              {taskData.studentContent}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export function WritingEssayTabs({
  attemptId,
  activeTask,
  onActiveTaskChange,
  studentName,
  task1Data,
  task2Data,
  revisions,
  revisionControllers,
  writingOutlines = [],
  writingTelemetry = [],
  readOnly = false,
  readOnlyReason,
}: WritingEssayTabsProps) {
  const hasBothTasks = Boolean(task1Data && task2Data)
  const task1Outline = writingOutlines.find((o) => o.task === 1) ?? null
  const task2Outline = writingOutlines.find((o) => o.task === 2) ?? null
  const task1Telemetry = resolveTaskTelemetry(
    1,
    hasBothTasks,
    revisions?.task1,
    task1Outline,
    writingTelemetry
  )
  const task2Telemetry = resolveTaskTelemetry(
    2,
    hasBothTasks,
    revisions?.task2,
    task2Outline,
    writingTelemetry
  )

  return (
    <Tabs
      value={activeTask}
      onValueChange={(v) => onActiveTaskChange(v as "task1" | "task2")}
      className="flex w-full flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <TabsList className="bg-muted/50 p-1">
          <TabsTrigger value="task1" className="gap-2 text-xs" disabled={!task1Data}>
            <span>Task 1 (Biểu đồ / Thư)</span>
            <Badge variant="secondary" className="h-4 px-1.5 font-mono text-[10px] tabular-nums">
              {task1Data?.wordCount ?? 0} từ
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="task2" className="gap-2 text-xs" disabled={!task2Data}>
            <span>Task 2 (Bài luận)</span>
            <Badge variant="secondary" className="h-4 px-1.5 font-mono text-[10px] tabular-nums">
              {task2Data?.wordCount ?? 0} từ
            </Badge>
          </TabsTrigger>
        </TabsList>

        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {activeTask === "task1" ? "Yêu cầu ≥ 150 từ" : "Yêu cầu ≥ 250 từ"}
        </span>
      </div>

      <TabsContent value="task1" className="mt-0">
        <WritingTaskPanel
          attemptId={attemptId}
          taskNumber={1}
          minWords={150}
          studentName={studentName}
          taskData={task1Data}
          revision={revisions?.task1}
          revisionController={revisionControllers?.task1}
          outline={task1Outline}
          telemetry={task1Telemetry}
          readOnly={readOnly}
          readOnlyReason={readOnlyReason}
        />
      </TabsContent>

      <TabsContent value="task2" className="mt-0">
        <WritingTaskPanel
          attemptId={attemptId}
          taskNumber={2}
          minWords={250}
          studentName={studentName}
          taskData={task2Data}
          revision={revisions?.task2}
          revisionController={revisionControllers?.task2}
          outline={task2Outline}
          telemetry={task2Telemetry}
          readOnly={readOnly}
          readOnlyReason={readOnlyReason}
        />
      </TabsContent>
    </Tabs>
  )
}
