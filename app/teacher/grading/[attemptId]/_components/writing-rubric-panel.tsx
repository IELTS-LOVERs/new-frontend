"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { IconCircleCheck } from "@tabler/icons-react"
import { BAND_OPTIONS } from "../grading-helpers"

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
  hasAnyScore: boolean
  isPending: boolean
  onSaveStay: () => void
  onSubmit: () => void
}

interface TaskScoreCardProps {
  taskNumber: 1 | 2
  score: string | null
  onScoreChange: (score: string) => void
  comment: string
  onCommentChange: (comment: string) => void
  commentPlaceholder: string
}

function TaskScoreCard({
  taskNumber,
  score,
  onScoreChange,
  comment,
  onCommentChange,
  commentPlaceholder,
}: TaskScoreCardProps) {
  return (
    <Card className="border-border">
      <CardHeader className="p-4 pb-2 border-b border-border">
        <div className="flex justify-between items-center">
          <CardTitle className="font-heading text-sm font-bold">
            Task {taskNumber} Band Score
          </CardTitle>
          <Badge variant="outline" className="font-mono font-bold text-primary">
            {score ? `Band ${score}` : "Chưa chọn"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-4 space-y-3">
        <div>
          <Label className="text-xs text-muted-foreground mb-1.5 block">Chọn Band điểm:</Label>
          <div className="flex flex-wrap gap-1.5">
            {BAND_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => onScoreChange(option)}
                className={`h-7 px-2.5 rounded text-xs font-mono font-semibold transition-colors ${
                  score === option
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-foreground hover:bg-muted"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">
            Nhận xét chi tiết Task {taskNumber}:
          </Label>
          <Textarea
            value={comment}
            onChange={(e) => onCommentChange(e.target.value)}
            placeholder={commentPlaceholder}
            rows={3}
            className="text-xs resize-none"
          />
        </div>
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
  hasAnyScore,
  isPending,
  onSaveStay,
  onSubmit,
}: WritingRubricPanelProps) {
  return (
    <div className="lg:col-span-5 space-y-6">
      {/* Overall Writing Band Preview Card */}
      <Card className="border-primary/40 bg-primary/5">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <CardDescription className="text-xs font-semibold text-primary uppercase">
              Dự kiến Writing Band
            </CardDescription>
            <span className="text-[10px] text-muted-foreground font-mono">
              {hasTask1 && hasTask2 ? "(Task 1 + Task 2 × 2) / 3" : "Theo band Task duy nhất"}
            </span>
          </div>
          <CardTitle className="font-mono text-4xl font-black text-primary">
            {previewOverall ?? "—"}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 text-[11px] text-muted-foreground">
          Chỉ là dự kiến — band chính thức lấy từ kết quả lưu của hệ thống.
        </CardContent>
      </Card>

      {hasTask1 && (
        <TaskScoreCard
          taskNumber={1}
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
          score={task2Score}
          onScoreChange={onTask2ScoreChange}
          comment={task2Comment}
          onCommentChange={onTask2CommentChange}
          commentPlaceholder="Nhập nhận xét về Task Response, Cohesion, Grammar..."
        />
      )}

      {/* General Feedback */}
      <Card className="border-border">
        <CardHeader className="p-4 pb-2 border-b border-border">
          <CardTitle className="font-heading text-sm font-bold">
            Nhận xét tổng quan của Giáo viên
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <Textarea
            value={generalFeedback}
            onChange={(e) => onGeneralFeedbackChange(e.target.value)}
            placeholder="Lời nhắn động viên hoặc hướng dẫn cải thiện gửi đến học sinh..."
            rows={3}
            className="text-xs resize-none"
          />
        </CardContent>
      </Card>

      {/* Final Action Buttons */}
      <div className="flex flex-wrap gap-3 pt-2">
        <Button
          variant="outline"
          className="h-10 font-medium"
          onClick={onSaveStay}
          disabled={isPending || !hasAnyScore}
          title={!hasAnyScore ? "Chọn band điểm cho ít nhất 1 task" : "Lưu điểm và ở lại trang này"}
        >
          <span>Lưu &amp; ở lại</span>
        </Button>
        <Button
          className="flex-1 font-semibold h-10 gap-2"
          onClick={onSubmit}
          disabled={isPending || !hasAnyScore}
          title={!hasAnyScore ? "Chọn band điểm cho ít nhất 1 task" : undefined}
        >
          <IconCircleCheck size={16} />
          <span>{isPending ? "Đang lưu..." : "Hoàn tất & Lưu đánh giá"}</span>
        </Button>
      </div>
    </div>
  )
}
