"use client"

import * as React from "react"
import {
  IconAlertTriangle,
  IconAward,
  IconChevronDown,
  IconCircleCheck,
  IconCircleX,
  IconClock,
  IconFileText,
  IconHeadphones,
  IconMinus,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { formatBand } from "@/lib/format"
import { isAttemptScoreHidden } from "@/lib/score-format"
import type {
  AttemptResult,
  AttemptResultDetail,
  AttemptReviewResponse,
  CandidateQuestionGroup,
  CandidateSection,
} from "@/lib/api/types"
import { SharedListeningAudioBar } from "@/features/exam-engine/components/shared-listening-audio-bar"
import { GroupRenderer } from "@/features/exam-engine/components/group-renderer"
import { MediaImages } from "@/features/exam-engine/components/exam-media"
import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichDocView } from "@/features/rich-text/render"
import { countWords } from "@/features/exam-engine/lib/exam-flow"

const NOOP = () => {}

function detectWritingTask(sec: CandidateSection): 1 | 2 | "both" {
  const groups = sec.questionGroups ?? []
  const hasTask1 = groups.some((g) => g.groupType === "writing_task_1")
  const hasTask2 = groups.some((g) => g.groupType === "writing_task_2")
  if (hasTask1 && hasTask2) return "both"
  if (hasTask2) return 2
  if (hasTask1) return 1
  return sec.part === 2 ? 2 : 1
}

function formatSectionTabLabel(sec: CandidateSection, idx: number): string {
  if (sec.skill === "reading") return `Reading P${sec.part || idx + 1}`
  if (sec.skill === "listening") return `Listening Part ${sec.part || idx + 1}`
  if (sec.skill === "writing") {
    const task = detectWritingTask(sec)
    if (task === "both") return sec.title || "Writing"
    return `Writing Task ${task}`
  }
  return sec.title || `Phần ${idx + 1}`
}

export interface AttemptReviewViewProps {
  review: AttemptReviewResponse
  result: AttemptResult
  attemptId: string
}

export function AttemptReviewView({
  review,
  result,
  attemptId,
}: AttemptReviewViewProps) {
  const sections = review.exam.sections ?? []
  const [activeIndex, setActiveIndex] = React.useState(0)

  const answersMap = React.useMemo(() => {
    const map: Record<string, { value: string; updatedAt: number; dirty: boolean }> = {}
    for (const ans of review.answers ?? []) {
      map[ans.questionId] = { value: ans.value, updatedAt: 0, dirty: false }
    }
    return map
  }, [review.answers])

  const detailByQid = React.useMemo(() => {
    const map = new Map<string, AttemptResultDetail>()
    for (const d of result.details ?? []) {
      map.set(d.questionId, d)
    }
    return map
  }, [result.details])

  if (sections.length === 0) {
    return (
      <Card className="border-border">
        <CardContent className="text-center text-sm text-muted-foreground">
          Đề thi không có dữ liệu chi tiết để hiển thị.
        </CardContent>
      </Card>
    )
  }

  const safeIndex = Math.min(activeIndex, sections.length - 1)
  const currentSection = sections[safeIndex]
  const sharedAudio = review.exam.listeningAudio ?? null
  const sectionAudio = currentSection.media?.find((m) => m.type === "audio") ?? null
  const scoreHidden = !review.showScore || isAttemptScoreHidden(result)
  const showScore = !scoreHidden

  return (
    <div className="space-y-4">
      {scoreHidden && (
        <div className="flex items-start gap-2.5 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)] p-3.5 text-xs">
          <IconAlertTriangle size={16} className="mt-0.5 shrink-0 text-[var(--warning)]" />
          <p className="text-foreground/90">
            Giáo viên đã tắt chế độ hiện đáp án sau khi nộp bài. Bạn vẫn có thể xem lại
            đề thi và câu trả lời mình đã chọn.
          </p>
        </div>
      )}

      {/* Section switcher */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-muted/40 p-1.5">
        {sections.map((sec, idx) => (
          <button
            key={sec.id || `${sec.skill}-${sec.part}-${idx}`}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              safeIndex === idx
                ? "bg-card text-foreground shadow-2xs ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {formatSectionTabLabel(sec, idx)}
          </button>
        ))}
      </div>

      {/* Listening review audio bar + collapsible transcript */}
      {currentSection.skill === "listening" && (
        <div className="space-y-3">
          {(sharedAudio?.url || sectionAudio?.url) && (
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <SharedListeningAudioBar
                audioMedia={sharedAudio?.url ? sharedAudio : sectionAudio}
                audioMode="practice"
                audioScope={
                  sharedAudio?.url
                    ? `${attemptId}:review`
                    : `${attemptId}:review:sec-${safeIndex}`
                }
                className="border-b-0"
              />
            </div>
          )}

          {showScore && currentSection.transcript && (
            <details className="group rounded-lg border border-border bg-card">
              <summary className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 text-xs font-semibold text-foreground select-none hover:bg-muted/30">
                <span className="flex items-center gap-2">
                  <IconHeadphones size={15} className="text-primary" />
                  Xem Transcript bài nghe
                </span>
                <IconChevronDown
                  size={15}
                  className="text-muted-foreground transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="border-t border-border px-4 py-3 text-xs sm:text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap exam-prose">
                {currentSection.transcript}
              </div>
            </details>
          )}
        </div>
      )}

      {/* Reading split pane / Listening single pane / Writing review */}
      {currentSection.skill === "writing" ? (
        <WritingSectionReview
          section={currentSection}
          answersMap={answersMap}
          result={result}
          showScore={showScore}
        />
      ) : currentSection.skill === "reading" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
          {/* Left: Reading passage */}
          <Card className="border-border bg-card lg:sticky lg:top-18 lg:max-h-[78vh] lg:overflow-y-auto">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center gap-2 font-heading text-sm font-bold">
                <IconFileText size={16} className="text-primary" />
                {currentSection.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {currentSection.instructionsDoc ? (
                <RichDocView
                  doc={currentSection.instructionsDoc}
                  className="text-xs italic text-muted-foreground"
                />
              ) : currentSection.instructions ? (
                <p className="text-xs italic text-muted-foreground">
                  <RichText text={currentSection.instructions} />
                </p>
              ) : null}

              <MediaImages media={currentSection.media} />

              <div className="exam-prose text-sm sm:text-base leading-relaxed text-foreground">
                {currentSection.passageDoc ? (
                  <RichDocView doc={currentSection.passageDoc} />
                ) : currentSection.passageText ? (
                  <RichText text={currentSection.passageText} />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Không có nội dung bài đọc.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Right: Questions in read-only paper layout + inline answer key */}
          <div className="space-y-5">
            {(currentSection.questionGroups ?? []).map((group) => (
              <ReviewGroupCard
                key={group.id}
                group={group}
                answersMap={answersMap}
                detailByQid={detailByQid}
                showScore={showScore}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <Card className="border-border bg-card">
            <CardContent className="space-y-2">
              <h2 className="font-heading text-sm font-bold text-foreground">
                {currentSection.title}
              </h2>
              {currentSection.instructionsDoc ? (
                <RichDocView
                  doc={currentSection.instructionsDoc}
                  className="text-xs text-muted-foreground"
                />
              ) : currentSection.instructions ? (
                <p className="text-xs text-muted-foreground">
                  <RichText text={currentSection.instructions} />
                </p>
              ) : null}
              <MediaImages media={currentSection.media} />
            </CardContent>
          </Card>

          {(currentSection.questionGroups ?? []).map((group) => (
            <ReviewGroupCard
              key={group.id}
              group={group}
              answersMap={answersMap}
              detailByQid={detailByQid}
              showScore={showScore}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function ReviewGroupCard({
  group,
  answersMap,
  detailByQid,
  showScore,
}: {
  group: CandidateQuestionGroup
  answersMap: Record<string, { value: string; updatedAt: number; dirty: boolean }>
  detailByQid: Map<string, AttemptResultDetail>
  showScore: boolean
}) {
  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-2.5 sm:p-4">
      {/* Real exam layout rendered read-only with the student's saved answers */}
      <div className="pointer-events-none select-text opacity-95">
        <GroupRenderer
          group={group}
          answers={answersMap}
          flagged={{}}
          onAnswer={NOOP}
          onToggleFlag={NOOP}
        />
      </div>

      {/* Inline per-question answer comparison & explanation */}
      {showScore && (group.questions ?? []).length > 0 && (
        <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Đáp án &amp; giải thích
          </p>
          <div className="divide-y divide-border/70">
            {group.questions.map((q) => {
              const d = detailByQid.get(q.id)
              const studentAns = d?.studentAnswer ?? answersMap[q.id]?.value ?? ""
              const isBlank = !studentAns || !studentAns.trim()
              const isCorrect = Boolean(d?.isCorrect)
              const accepted = d?.acceptedAnswers ?? []

              return (
                <div key={q.id} className="space-y-1 py-2 first:pt-0 last:pb-0 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-foreground">
                      Câu {q.questionNumber}
                    </span>
                    {isBlank ? (
                      <Badge variant="secondary" className="h-5 gap-1 px-1.5 text-[10px]">
                        <IconMinus size={11} /> Bỏ trống
                      </Badge>
                    ) : isCorrect ? (
                      <Badge variant="success" className="h-5 gap-1 px-1.5 text-[10px]">
                        <IconCircleCheck size={11} /> Đúng
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="h-5 gap-1 px-1.5 text-[10px]">
                        <IconCircleX size={11} /> Sai
                      </Badge>
                    )}

                    <span className="text-muted-foreground">
                      Bạn chọn:{" "}
                      <span
                        className={cn(
                          "font-mono font-semibold",
                          isBlank
                            ? "text-muted-foreground"
                            : isCorrect
                              ? "text-[var(--success)]"
                              : "text-destructive"
                        )}
                      >
                        {isBlank ? "(bỏ trống)" : studentAns}
                      </span>
                    </span>

                    {!isCorrect && accepted.length > 0 && (
                      <span className="text-muted-foreground">
                        · Đáp án đúng:{" "}
                        <span className="font-mono font-semibold text-[var(--success)]">
                          {accepted.join(" / ")}
                        </span>
                      </span>
                    )}
                  </div>

                  {d?.explanation && (
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      <span className="font-semibold text-foreground">Giải thích: </span>
                      {d.explanation}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function WritingSectionReview({
  section,
  answersMap,
  result,
  showScore,
}: {
  section: CandidateSection
  answersMap: Record<string, { value: string; updatedAt: number; dirty: boolean }>
  result: AttemptResult
  showScore: boolean
}) {
  const detectedTask = detectWritingTask(section)
  const sampleAnswers = (section.questionGroups ?? [])
    .map((g, idx) => {
      const text = (g.config?.sampleAnswer as string | undefined) ?? ""
      const label =
        g.groupType === "writing_task_1"
          ? "Task 1"
          : g.groupType === "writing_task_2"
            ? "Task 2"
            : `Phần ${idx + 1}`
      return { id: g.id || `${idx}`, label, text }
    })
    .filter((item) => item.text.trim().length > 0)

  const review = result.writingReview
  const taskScore =
    detectedTask === "both"
      ? undefined
      : detectedTask === 2
        ? review?.task2
        : review?.task1

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Prompt */}
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="font-heading text-sm font-bold">
              Đề bài{" "}
              {section.title ||
                (detectedTask === "both" ? "Writing" : `Writing Task ${detectedTask}`)}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {section.instructionsDoc ? (
              <RichDocView doc={section.instructionsDoc} className="text-sm leading-relaxed" />
            ) : section.instructions ? (
              <p className="text-sm leading-relaxed">
                <RichText text={section.instructions} />
              </p>
            ) : null}

            {(section.questionGroups ?? []).map((g) => (
              <div key={g.id} className="space-y-3">
                {g.instructionsDoc ? (
                  <RichDocView doc={g.instructionsDoc} className="text-sm leading-relaxed" />
                ) : g.instructions ? (
                  <p className="text-sm leading-relaxed">
                    <RichText text={g.instructions} />
                  </p>
                ) : null}
                <MediaImages media={g.media} />
                {(g.questions ?? []).map((q) => (
                  <div key={q.id} className="space-y-2 text-sm leading-relaxed">
                    {q.promptDoc ? (
                      <RichDocView doc={q.promptDoc} />
                    ) : q.prompt ? (
                      <RichText text={q.prompt} />
                    ) : null}
                    <MediaImages media={q.media} />
                  </div>
                ))}
              </div>
            ))}

            <MediaImages media={section.media} />
          </CardContent>
        </Card>

        {/* Student Essay + Teacher Review */}
        <div className="space-y-4">
          {(section.questionGroups ?? []).flatMap((g) => g.questions ?? []).map((q) => {
            const text = answersMap[q.id]?.value ?? ""
            const words = countWords(text)
            return (
              <Card key={q.id} className="border-border bg-card">
                <CardHeader className="items-center border-b border-border pb-3">
                  <CardTitle className="font-heading text-sm font-bold">
                    Bài viết đã nộp
                  </CardTitle>
                  <CardAction>
                    <Badge variant="outline" className="font-mono text-[11px]">
                      {words} từ
                    </Badge>
                  </CardAction>
                </CardHeader>
                <CardContent>
                  {text.trim() ? (
                    <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground exam-prose">
                      {text}
                    </div>
                  ) : (
                    <p className="text-xs italic text-muted-foreground">
                      (Thí sinh không nhập bài viết cho phần này)
                    </p>
                  )}
                </CardContent>
              </Card>
            )
          })}

          {showScore ? (
            review ? (
              <Card className="border-primary/25 bg-primary/5">
                <CardContent className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-semibold text-foreground">
                      <IconAward size={15} className="text-primary" />
                      Nhận xét của giáo viên
                    </span>
                    <Badge variant="default" className="font-mono text-xs font-bold">
                      {taskScore && detectedTask !== "both"
                        ? `Task ${detectedTask}: ${formatBand(taskScore.score)}`
                        : `Writing: ${formatBand(review.overallWritingScore)}`}
                    </Badge>
                  </div>
                  {taskScore?.comment && (
                    <p className="text-foreground/90 leading-relaxed">{taskScore.comment}</p>
                  )}
                  {review.generalFeedback && (
                    <p className="text-muted-foreground leading-relaxed">
                      <span className="font-semibold text-foreground">Nhận xét chung: </span>
                      {review.generalFeedback}
                    </p>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-dashed border-border bg-muted/20 p-3.5 text-xs text-muted-foreground">
                <IconClock size={15} className="text-[var(--warning)]" />
                Bài viết đang chờ giáo viên chấm điểm.
              </div>
            )
          ) : null}

          {showScore && sampleAnswers.length > 0 && (
            <details className="group rounded-lg border border-border bg-card">
              <summary className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 text-xs font-semibold text-foreground select-none hover:bg-muted/30">
                <span>Xem bài mẫu tham khảo</span>
                <IconChevronDown
                  size={15}
                  className="text-muted-foreground transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="divide-y divide-border border-t border-border">
                {sampleAnswers.map((item) => (
                  <div
                    key={item.id}
                    className="space-y-1.5 px-4 py-3 text-xs sm:text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap exam-prose"
                  >
                    {(sampleAnswers.length > 1 || detectedTask === "both") && (
                      <p className="font-heading text-xs font-semibold text-foreground">
                        Bài mẫu {item.label}
                      </p>
                    )}
                    <div>{item.text}</div>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      </div>
    </div>
  )
}
