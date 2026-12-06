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
import { RichDocView } from "@/features/rich-text/render"
import { partitionWritingInstructions } from "@/features/exam-engine/lib/writing-layout"
import type { WritingTaskGradingView, WritingTaskType } from "@/lib/api/types"
import { WRITING_TASK_TYPE_LABEL } from "@/lib/format"

export interface WritingEssayTabsProps {
  activeTask: "task1" | "task2"
  onActiveTaskChange: (task: "task1" | "task2") => void
  studentName: string
  task1Data?: WritingTaskGradingView
  task2Data?: WritingTaskGradingView
}

interface WritingTaskPanelProps {
  taskNumber: 1 | 2
  minWords: number
  studentName: string
  taskData?: WritingTaskGradingView
}

function WritingTaskPanel({
  taskNumber,
  minWords,
  studentName,
  taskData,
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

      <Card padding="default">
        <CardHeader className="border-b border-border pb-3">
          <div className="flex flex-col gap-0.5">
            <CardTitle className="font-heading text-sm font-bold">
              Bài viết của học sinh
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
        <CardContent>
          <div className="exam-prose whitespace-pre-line select-text text-foreground">
            {taskData.studentContent}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export function WritingEssayTabs({
  activeTask,
  onActiveTaskChange,
  studentName,
  task1Data,
  task2Data,
}: WritingEssayTabsProps) {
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
          taskNumber={1}
          minWords={150}
          studentName={studentName}
          taskData={task1Data}
        />
      </TabsContent>

      <TabsContent value="task2" className="mt-0">
        <WritingTaskPanel
          taskNumber={2}
          minWords={250}
          studentName={studentName}
          taskData={task2Data}
        />
      </TabsContent>
    </Tabs>
  )
}
