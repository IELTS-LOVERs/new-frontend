"use client"

import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { WRITING_ERROR_TAGS, type CriterionScores } from "../grading-helpers"
import { CriterionCalculator } from "./criterion-calculator"

export interface WritingRubricPanelProps {
  hasTask1: boolean
  hasTask2: boolean
  previewOverall: string | null
  task1Score: string | null
  onTask1ScoreChange: (score: string) => void
  task1Comment: string
  onTask1CommentChange: (comment: string) => void
  task2Score: string | null
  onTask2ScoreChange: (score: string) => void
  task2Comment: string
  onTask2CommentChange: (comment: string) => void
  generalFeedback: string
  onGeneralFeedbackChange: (feedback: string) => void
  task1Criteria?: CriterionScores
  task2Criteria?: CriterionScores
  onCriteriaChange: (task: 1 | 2, scores: CriterionScores, band: string | null) => void
  errorTags?: string[]
  onToggleErrorTag: (tag: string) => void
}

interface TaskScoreCardProps {
  taskNumber: 1 | 2
  score: string | null
  onScoreChange: (score: string) => void
  comment: string
  onCommentChange: (comment: string) => void
  commentPlaceholder: string
  criteria?: CriterionScores
  onCriteriaChange: (scores: CriterionScores, band: string | null) => void
}

function TaskScoreCard({
  taskNumber,
  score,
  onScoreChange,
  comment,
  onCommentChange,
  commentPlaceholder,
  criteria,
  onCriteriaChange,
}: TaskScoreCardProps) {
  const commentId = `task-${taskNumber}-comment`

  return (
    <Card padding="default">
      <CardHeader className="border-b border-border pb-3">
        <CardTitle className="font-heading text-sm font-bold">
          Điểm Band Task {taskNumber}
        </CardTitle>
        <CardAction>
          <Badge variant="outline" className="font-sans font-bold text-primary tabular-nums">
            {score ? `Band ${score}` : "Chưa chọn"}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <FieldGroup className="gap-3">
          <Field className="gap-1.5">
            <FieldLabel className="text-xs text-muted-foreground">
              Chọn Band điểm:
            </FieldLabel>
            <div className="flex flex-wrap gap-1.5">
              {["5.0", "5.5", "6.0", "6.5", "7.0", "7.5", "8.0"].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => onScoreChange(option)}
                  className={cn(
                    "h-7 rounded-md px-2 font-sans text-xs font-semibold tabular-nums transition-colors",
                    score === option
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-surface text-foreground hover:bg-muted"
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </Field>

          <Input type="number" min={0} max={9} step={0.5} aria-label={`Nhập Band Task ${taskNumber}`}
            value={score ?? ""} className="h-8 w-24 tabular-nums"
            onChange={(event) => {
              const value = event.target.valueAsNumber
              if (Number.isFinite(value) && value >= 0 && value <= 9 && Number.isInteger(value * 2)) onScoreChange(value.toFixed(1))
            }} />
          <CriterionCalculator taskNumber={taskNumber} criteria={criteria} onCriteriaChange={onCriteriaChange} />

          <Field className="gap-1.5">
            <FieldLabel htmlFor={commentId} className="text-xs text-muted-foreground">
              Nhận xét chi tiết Task {taskNumber}:
            </FieldLabel>
            <Textarea
              id={commentId}
              value={comment}
              onChange={(e) => onCommentChange(e.target.value)}
              placeholder={commentPlaceholder}
              rows={3}
              className="resize-none text-xs"
            />
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}

export function WritingRubricPanel({
  hasTask1,
  hasTask2,
  previewOverall,
  task1Score,
  onTask1ScoreChange,
  task1Comment,
  onTask1CommentChange,
  task2Score,
  onTask2ScoreChange,
  task2Comment,
  onTask2CommentChange,
  generalFeedback,
  onGeneralFeedbackChange,
  task1Criteria,
  task2Criteria,
  onCriteriaChange,
  errorTags = [],
  onToggleErrorTag,
}: WritingRubricPanelProps) {
  return (
    <div className="flex flex-col gap-4">
      <Card padding="default" className="border-primary/40 bg-primary-soft/50">
        <CardHeader className="mb-1">
          <div className="flex items-center justify-between gap-2">
            <CardDescription className="text-xs font-semibold text-primary uppercase">
              Dự kiến Writing Band
            </CardDescription>
            <span className="font-sans text-[10px] text-muted-foreground tabular-nums">
              {hasTask1 && hasTask2 ? "(Task 1 + Task 2 × 2) / 3" : "Theo band Task duy nhất"}
            </span>
          </div>
          <CardTitle className="font-sans text-3xl font-bold text-primary tabular-nums">
            {previewOverall ?? "—"}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-[11px] text-muted-foreground">
          Chỉ là dự kiến — band chính thức lấy từ kết quả lưu của hệ thống.
        </CardContent>
      </Card>

      {hasTask1 && (
        <TaskScoreCard
          taskNumber={1}
          criteria={task1Criteria}
          onCriteriaChange={(scores, band) => onCriteriaChange(1, scores, band)}
          score={task1Score}
          onScoreChange={onTask1ScoreChange}
          comment={task1Comment}
          onCommentChange={onTask1CommentChange}
          commentPlaceholder="Nhập nhận xét về Task Achievement, Coherence, Lexical..."
        />
      )}

      {hasTask2 && (
        <TaskScoreCard
          taskNumber={2}
          criteria={task2Criteria}
          onCriteriaChange={(scores, band) => onCriteriaChange(2, scores, band)}
          score={task2Score}
          onScoreChange={onTask2ScoreChange}
          comment={task2Comment}
          onCommentChange={onTask2CommentChange}
          commentPlaceholder="Nhập nhận xét về Task Response, Cohesion, Grammar..."
        />
      )}

      <Card padding="default">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="font-heading text-sm font-bold">
            Nhận xét tổng quan của Giáo viên
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Field>
            <FieldLabel htmlFor="general-feedback" className="sr-only">
              Nhận xét tổng quan
            </FieldLabel>
            <Textarea
              id="general-feedback"
              value={generalFeedback}
              onChange={(e) => onGeneralFeedbackChange(e.target.value)}
              placeholder="Lời nhắn động viên hoặc hướng dẫn cải thiện gửi đến học sinh..."
              rows={3}
              className="resize-none text-xs"
            />
          </Field>
        </CardContent>
      </Card>

      <fieldset className="flex flex-wrap gap-1.5 border-t pt-3">
        <legend className="pr-2 text-xs font-semibold">Lỗi cần sửa</legend>
        {WRITING_ERROR_TAGS.map(([id, label]) => (
          <Badge key={id} asChild variant={errorTags.includes(id) ? "categoryOrange" : "categoryGray"}>
            <button type="button" aria-pressed={errorTags.includes(id)} onClick={() => onToggleErrorTag(id)}>{label}</button>
          </Badge>
        ))}
      </fieldset>
    </div>
  )
}
