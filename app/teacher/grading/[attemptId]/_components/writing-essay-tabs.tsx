"use client"

import { IconAlertTriangle, IconCircleCheck } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
    <>
      <Card className="border-border bg-muted/20">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-xs font-semibold text-primary uppercase tracking-wider font-mono">
            Đề bài Task {taskNumber}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 text-xs leading-relaxed text-foreground/90 font-medium">
          {taskData.promptDoc ? (
            <RichDocView
              doc={taskData.promptDoc}
              className="text-xs leading-relaxed text-foreground/90 font-medium"
            />
          ) : (
            <div className="whitespace-pre-line">
              <RichText text={taskData.prompt} />
            </div>
          )}
          <MediaImages media={taskData.media} className="mt-3" />
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between p-5 border-b border-border">
          <div className="space-y-0.5">
            <CardTitle className="font-heading text-sm font-bold">
              Bài viết của học sinh
            </CardTitle>
            <CardDescription className="text-xs">
              Bài làm đã nộp của {studentName}
            </CardDescription>
          </div>
          {taskData.wordCount >= minWords ? (
            <Badge
              variant="outline"
              className="gap-1 font-mono text-[var(--success)] bg-[var(--success-bg)] border-[var(--success)]/20 text-xs"
            >
              <IconCircleCheck size={12} />
              <span>{taskData.wordCount} từ (Đủ số từ)</span>
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="gap-1 font-mono text-[var(--warning)] bg-[var(--warning-bg)] border-[var(--warning)]/20 text-xs"
            >
              <IconAlertTriangle size={12} />
              <span>{taskData.wordCount} từ (Dưới {minWords} từ)</span>
            </Badge>
          )}
        </CardHeader>
        <CardContent className="p-6">
          <div className="font-serif text-sm leading-[1.8] text-foreground whitespace-pre-line select-text">
            {taskData.studentContent}
          </div>
        </CardContent>
      </Card>
    </>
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
    <div className="lg:col-span-7 space-y-4">
      <Tabs
        value={activeTask}
        onValueChange={(v) => onActiveTaskChange(v as "task1" | "task2")}
        className="w-full"
      >
        <div className="flex items-center justify-between border-b border-border pb-2">
          <TabsList className="bg-muted/50 p-1">
            <TabsTrigger value="task1" className="gap-2 text-xs" disabled={!task1Data}>
              <span>Task 1 (Biểu đồ / Thư)</span>
              <Badge variant="secondary" className="font-mono text-[10px] h-4 px-1">
                {task1Data?.wordCount ?? 0} từ
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="task2" className="gap-2 text-xs" disabled={!task2Data}>
              <span>Task 2 (Bài luận)</span>
              <Badge variant="secondary" className="font-mono text-[10px] h-4 px-1">
                {task2Data?.wordCount ?? 0} từ
              </Badge>
            </TabsTrigger>
          </TabsList>

          <span className="text-xs text-muted-foreground font-mono">
            {activeTask === "task1" ? "Yêu cầu ≥ 150 từ" : "Yêu cầu ≥ 250 từ"}
          </span>
        </div>

        <TabsContent value="task1" className="space-y-4 mt-4">
          <WritingTaskPanel
            taskNumber={1}
            minWords={150}
            studentName={studentName}
            taskData={task1Data}
          />
        </TabsContent>

        <TabsContent value="task2" className="space-y-4 mt-4">
          <WritingTaskPanel
            taskNumber={2}
            minWords={250}
            studentName={studentName}
            taskData={task2Data}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
