"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { IconClock, IconFlag, IconMusic, IconPlayerPlay } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { GroupRenderer } from "@/features/exam-engine/components/group-renderer"
import { MediaImages } from "@/features/exam-engine/components/exam-media"
import { formatQuestionRange, type BlankAnswers } from "@/features/exam-engine/lib/exam-flow"
import { RichDocView } from "@/features/rich-text/render"
import type { TeacherExamDetail, TeacherExamSection } from "@/lib/api/exams"
import type { MediaItem } from "@/lib/api/types"

export interface ExamPreviewBodyProps {
  exam: TeacherExamDetail
  current: TeacherExamSection
  activeSectionIndex: number
  onSelectSection: (index: number) => void
  showAnswers: boolean
  previewAnswers: BlankAnswers
  previewFlagged: Record<string, true>
  onPreviewAnswer: (questionId: string, value: string) => void
  onTogglePreviewFlag: (questionId: string) => void
}

export function ExamPreviewBody({
  exam,
  current,
  activeSectionIndex,
  onSelectSection,
  showAnswers,
  previewAnswers,
  previewFlagged,
  onPreviewAnswer,
  onTogglePreviewFlag,
}: ExamPreviewBodyProps) {
  const selectionBlocked = exam.disableTextSelection === true
  const currentQuestions = (current.questionGroups ?? []).flatMap((g) => g.questions ?? [])

  return (
    <div className="flex flex-col gap-6">
      <div
        className={cn(
          "mx-auto flex w-full max-w-4xl flex-col gap-6",
          selectionBlocked && "exam-no-select"
        )}
      >
        {current.skill === "listening" && (
          <div className="flex items-center gap-4 rounded-lg border border-border bg-surface p-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <IconPlayerPlay size={16} />
            </span>
            <div className="flex flex-1 flex-col gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <IconMusic size={13} className="text-primary" />
                {current.media?.[0]?.originalName ??
                  (current.mediaIds?.length
                    ? `${current.mediaIds.length} tệp audio`
                    : "Chưa gắn audio")}
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-sm bg-muted">
                <div className="h-full w-1/3 rounded-sm bg-primary" />
              </div>
            </div>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              --:-- / --:--
            </span>
          </div>
        )}

        {current.skill === "reading" && (current.passageText || current.passageDoc) && (
          <div className="rounded-lg border border-border bg-surface p-6">
            <Badge variant="outline" className="mb-3 text-primary">
              {current.title}
            </Badge>
            {current.passageDoc ? (
              <RichDocView
                doc={current.passageDoc}
                richMedia={exam.richMedia}
                className="exam-prose font-serif text-sm text-foreground/90"
              />
            ) : (
              <div className="exam-prose prose prose-sm max-w-none whitespace-pre-line font-serif text-sm leading-[1.8] text-foreground/90">
                <RichText text={current.passageText} />
              </div>
            )}
          </div>
        )}

        <MediaImages media={current.media} />

        <div className="flex flex-col gap-4">
          <div className="rounded-lg border border-border bg-muted/20 p-4">
            <h2 className="font-heading text-sm font-bold text-foreground">
              {formatQuestionRange(currentQuestions)}
            </h2>
            {current.instructionsDoc ? (
              <RichDocView
                doc={current.instructionsDoc}
                richMedia={exam.richMedia}
                className="text-xs text-muted-foreground"
              />
            ) : (
              current.instructions && (
                <p className="text-xs text-muted-foreground">
                  <RichText text={current.instructions} />
                </p>
              )
            )}
          </div>

          {current.skill === "writing" ? (
            <div className="flex flex-col gap-4">
              {(current.questionGroups ?? []).map((group) => {
                const minWords =
                  typeof group.config?.minWords === "number"
                    ? group.config.minWords
                    : group.groupType === "writing_task_1"
                      ? 150
                      : 250
                const taskLabel =
                  group.groupType === "writing_task_1"
                    ? "Task 1"
                    : group.groupType === "writing_task_2"
                      ? "Task 2"
                      : current.title
                return (
                  <div
                    key={group.id}
                    className="flex flex-col gap-3 rounded-lg border border-primary/20 bg-primary/5 p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                        Đề bài {taskLabel}
                      </p>
                      {showAnswers && (
                        <Badge variant="outline" className="font-mono text-[10px] tabular-nums">
                          Yêu cầu tối thiểu {minWords} từ
                        </Badge>
                      )}
                    </div>
                    {group.instructionsDoc ? (
                      <RichDocView
                        doc={group.instructionsDoc}
                        richMedia={exam.richMedia}
                        className="text-xs text-muted-foreground"
                      />
                    ) : (
                      group.instructions && (
                        <p className="text-xs text-muted-foreground">
                          <RichText text={group.instructions} />
                        </p>
                      )
                    )}
                    <MediaImages media={group.media} />
                    {group.questions.map((q) => {
                      const qMedia = (q as { media?: MediaItem[] }).media
                      return (
                        <div key={q.id} className="flex flex-col gap-2">
                          {q.promptDoc ? (
                            <RichDocView
                              doc={q.promptDoc}
                              richMedia={exam.richMedia}
                              className="text-sm text-foreground"
                            />
                          ) : (
                            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                              <RichText text={q.prompt} />
                            </p>
                          )}
                          <MediaImages media={qMedia} />
                        </div>
                      )
                    })}
                    <div className="rounded-md border border-dashed border-border bg-background/60 px-3 py-3 text-xs text-muted-foreground">
                      [Khu vực viết bài của học sinh]
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {(current.questionGroups ?? []).map((group) => {
                const keyRows = group.questions.filter(
                  (q) => (q.acceptedAnswers ?? []).length > 0
                )
                const explainedRows = group.questions.filter(
                  (q) => Boolean(q.explanationDoc || q.explanation)
                )
                return (
                  <div key={group.id} className="flex flex-col gap-2">
                    <GroupRenderer
                      group={group}
                      answers={previewAnswers}
                      flagged={previewFlagged}
                      onAnswer={onPreviewAnswer}
                      onToggleFlag={onTogglePreviewFlag}
                      highlightable={false}
                      richMedia={exam.richMedia}
                    />
                    {showAnswers && keyRows.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/25 bg-primary/5 px-4 py-2.5 text-xs">
                        <span className="font-semibold text-primary">Đáp án chuẩn:</span>
                        {keyRows.map((q) => (
                          <Badge
                            key={q.id}
                            variant="secondary"
                            className="gap-1 font-mono text-[11px] tabular-nums"
                          >
                            <span>Q{q.questionNumber}:</span>
                            <span className="font-bold text-primary">
                              {q.acceptedAnswers.join(" / ")}
                            </span>
                          </Badge>
                        ))}
                      </div>
                    )}
                    {showAnswers && explainedRows.length > 0 && (
                      <div className="flex flex-col gap-2 rounded-lg border border-border bg-bg-subtle/60 px-4 py-3 text-xs">
                        <span className="font-semibold text-foreground">
                          Giải thích đáp án:
                        </span>
                        <div className="divide-y divide-border/70">
                          {explainedRows.map((q) => (
                            <div
                              key={q.id}
                              className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0"
                            >
                              <span className="font-mono font-semibold text-primary">
                                Câu {q.questionNumber}
                              </span>
                              {q.explanationDoc ? (
                                <RichDocView
                                  doc={q.explanationDoc}
                                  richMedia={exam.richMedia}
                                  className="text-xs leading-relaxed text-muted-foreground"
                                />
                              ) : (
                                <p className="whitespace-pre-line leading-relaxed text-muted-foreground">
                                  {q.explanation}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border pt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={activeSectionIndex === 0}
            onClick={() => onSelectSection(Math.max(0, activeSectionIndex - 1))}
          >
            Phần trước
          </Button>
          <span className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums">
            <IconClock size={13} />
            {current.skill === "listening"
              ? "Part"
              : current.skill === "reading"
                ? "Passage"
                : "Task"}{" "}
            {current.part}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={activeSectionIndex === exam.sections.length - 1}
            onClick={() =>
              onSelectSection(Math.min(exam.sections.length - 1, activeSectionIndex + 1))
            }
          >
            Phần tiếp theo
          </Button>
        </div>
      </div>

      <footer className="flex items-center justify-center gap-2 border-t border-border pt-3 text-[11px] text-muted-foreground">
        <IconFlag size={12} />
        <span>Đây là bản xem trước dành cho giáo viên. Học sinh không thấy nội dung này.</span>
      </footer>
    </div>
  )
}
