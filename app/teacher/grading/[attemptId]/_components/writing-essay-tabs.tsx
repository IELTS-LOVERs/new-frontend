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
import type { WritingTaskGradingView } from "@/lib/api/types"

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

  return (
    <div className="flex flex-col gap-4">
      <Card padding="default" className="bg-muted/20">
        <CardHeader className="mb-2">
          <CardTitle className="font-mono text-xs font-semibold tracking-wider text-primary uppercase">
            Đề bài Task {taskNumber}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed font-medium text-foreground/90">
          {taskData.promptDoc ? (
            <RichDocView
              doc={taskData.promptDoc}
              className="text-sm leading-relaxed font-medium text-foreground/90"
            />
          ) : (
            <div className="whitespace-pre-line">
              <RichText text={taskData.prompt} />
            </div>
          )}
          <MediaImages media={taskData.media} className="mt-3" />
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
