"use client"

import * as React from "react"
import Image from "next/image"
import { Switch as SwitchPrimitive } from "radix-ui"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import {
  IconMusic,
  IconPhoto,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { BuilderExam } from "@/lib/api/types"
import type { Issue } from "@/features/exams/lib/exam-issues"
import { ExamScoringSettings } from "./exam-scoring-settings"
import { ExamValidationIssuesCard } from "./exam-validation-issues-card"

const SUGGESTED_TOPIC_TAGS = [
  "education",
  "technology",
  "environment",
  "health",
  "work",
  "society",
  "crime",
  "government",
  "media",
  "travel",
  "family",
  "culture",
] as const

function normalizeTopicTag(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 40)
}

export interface ExamSettingsPanelProps {
  exam: BuilderExam
  examReadonly: boolean
  openAt: string
  closeAt: string
  issues: Issue[]
  errors: Issue[]
  warnings: Issue[]
  onUpdateExam: (patch: Partial<BuilderExam>) => void
  onChangeOpenAt: (value: string) => void
  onChangeCloseAt: (value: string) => void
  onOpenSharedAudioPicker: () => void
  onOpenBandDialog: () => void
  onOpenBannerPicker: () => void
  onSelectSection: (index: number) => void
}

export function ExamSettingsPanel({
  exam,
  examReadonly,
  openAt,
  closeAt,
  issues,
  errors,
  warnings,
  onUpdateExam,
  onChangeOpenAt,
  onChangeCloseAt,
  onOpenSharedAudioPicker,
  onOpenBandDialog,
  onOpenBannerPicker,
  onSelectSection,
}: ExamSettingsPanelProps) {
  const [topicInput, setTopicInput] = React.useState("")
  const topicTags = exam.topicTags ?? []
  const hasWritingSection = exam.sections.some((s) => s.skill === "writing")
  const isPracticeWriting = exam.kind === "practice" && hasWritingSection
  const blockClipboard = exam.writingDiscipline?.blockClipboard ?? true
  const timeLimitMinutes = exam.writingDiscipline?.timeLimitMinutes
  const [timeLimitDraft, setTimeLimitDraft] = React.useState<string>("")
  const [isEditingTimeLimit, setIsEditingTimeLimit] = React.useState(false)

  const handleToggleTopic = (tag: string) => {
    const normalized = normalizeTopicTag(tag)
    if (!normalized) return
    if (topicTags.includes(normalized)) {
      onUpdateExam({ topicTags: topicTags.filter((t) => t !== normalized) })
    } else if (topicTags.length < 10) {
      onUpdateExam({ topicTags: [...topicTags, normalized] })
    }
  }

  const handleAddCustomTopic = () => {
    const normalized = normalizeTopicTag(topicInput)
    if (!normalized || topicTags.includes(normalized) || topicTags.length >= 10) return
    onUpdateExam({ topicTags: [...topicTags, normalized] })
    setTopicInput("")
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="border-border">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="font-heading text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Cài đặt đề
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Thời lượng (phút)</Label>
            <Input
              type="number"
              value={exam.durationMinutes}
              disabled={examReadonly}
              onChange={(e) => onUpdateExam({ durationMinutes: Number(e.target.value) })}
              className="h-9 font-sans text-sm tabular-nums"
            />
          </div>

          <div className="flex flex-col gap-1.5 border-t border-border pt-3">
            <Label htmlFor="exam-purpose-select" className="text-xs">
              Mục đích đề
            </Label>
            <Select
              value={exam.kind === "practice" ? "standard" : (exam.purpose ?? "standard")}
              disabled={examReadonly || exam.kind === "practice"}
              onValueChange={(value) =>
                onUpdateExam({ purpose: value as "standard" | "placement" })
              }
            >
              <SelectTrigger id="exam-purpose-select" className="w-full text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="standard">Đề tiêu chuẩn</SelectItem>
                  <SelectItem value="placement">Kiểm tra đầu vào</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            {exam.kind === "practice" && (
              <p className="text-[11px] leading-snug text-muted-foreground">
                Bài luyện tập luôn là đề tiêu chuẩn.
              </p>
            )}
          </div>

          {exam.kind === "practice" && (
            <div className="flex items-start justify-between gap-3 border-t border-border pt-3">
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="exam-discussion-enabled" className="cursor-pointer text-xs">
                  Bật thảo luận (Practice)
                </Label>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  Cho phép học viên đặt câu hỏi và xem lời giải được ghim sau khi nộp bài.
                </p>
              </div>
              <SwitchPrimitive.Root
                id="exam-discussion-enabled"
                checked={exam.discussionEnabled !== false}
                disabled={examReadonly}
                onCheckedChange={(checked) =>
                  onUpdateExam({ discussionEnabled: checked })
                }
                className="peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-input transition-colors outline-hidden focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary"
              >
                <SwitchPrimitive.Thumb className="pointer-events-none block size-4 rounded-full bg-surface shadow-xs ring-0 transition-transform data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0.5" />
              </SwitchPrimitive.Root>
            </div>
          )}

          <div className="flex items-start gap-2.5 border-t border-border pt-3">
            <Checkbox
              id="disable-text-selection"
              checked={exam.disableTextSelection === true}
              onCheckedChange={(checked) =>
                onUpdateExam({ disableTextSelection: checked === true })
              }
              disabled={examReadonly}
              className="mt-0.5"
            />
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="disable-text-selection" className="cursor-pointer text-xs">
                Chặn sao chép văn bản
              </Label>
              <p className="text-[11px] leading-snug text-muted-foreground">
                Học sinh vẫn có thể bôi đen để highlight/ghi chú, nhưng không thể sao chép,
                cắt hoặc dán.
              </p>
            </div>
          </div>

          {ENABLE_PREMIUM_TIERS && (
            <div className="flex items-start gap-2.5 border-t border-border pt-3">
              <Checkbox
                id="exam-is-premium"
                checked={exam.isPremium === true}
                onCheckedChange={(checked) =>
                  onUpdateExam({ isPremium: checked === true })
                }
                disabled={examReadonly}
                className="mt-0.5"
              />
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="exam-is-premium" className="cursor-pointer text-xs">
                  Đề Nâng cao (chỉ tài khoản Nâng cao)
                </Label>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  Học viên tài khoản Cơ bản sẽ thấy nhãn nâng cao và cần nâng cấp khi chọn đề
                  này ở danh mục luyện tập (bài tập giao vẫn mở bình thường).
                </p>
              </div>
            </div>
          )}

          {exam.sections.some((s) => s.skill === "listening") && (
            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <div className="flex flex-col gap-0.5">
                <Label className="text-xs font-semibold">
                  Audio chung cho toàn bộ bài Listening (phát liên tục 4 Part)
                </Label>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  Dùng 1 file audio duy nhất cho cả bài Nghe. Học sinh chuyển qua lại giữa
                  Part 1–4 mà âm thanh không bị dừng hay phát lại.
                </p>
              </div>
              {exam.listeningAudioMediaId || exam.listeningAudio?.url ? (
                <div className="flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2">
                  <IconMusic size={15} className="shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">
                    {exam.listeningAudio?.originalName ||
                      `Audio chung (${exam.listeningAudioMediaId})`}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Gỡ audio chung"
                    disabled={examReadonly}
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() =>
                      onUpdateExam({
                        listeningAudioMediaId: null,
                        listeningAudio: null,
                      })
                    }
                    title="Gỡ audio chung"
                  >
                    <IconTrash />
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={examReadonly}
                  className="text-xs"
                  onClick={onOpenSharedAudioPicker}
                >
                  <IconPlus data-icon="inline-start" aria-hidden />
                  Chọn audio chung từ thư viện
                </Button>
              )}
            </div>
          )}

          <ExamScoringSettings
            exam={exam}
            examReadonly={examReadonly}
            onUpdateExam={onUpdateExam}
            onOpenBandDialog={onOpenBandDialog}
          />

          {exam.kind === "practice" && (
            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Chủ đề (Topic tags)</Label>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {topicTags.length}/10
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_TOPIC_TAGS.map((tag) => {
                  const active = topicTags.includes(tag)
                  return (
                    <button
                      key={tag}
                      type="button"
                      disabled={examReadonly || (!active && topicTags.length >= 10)}
                      onClick={() => handleToggleTopic(tag)}
                      className={
                        active
                          ? "rounded-md border border-primary/50 bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary"
                          : "rounded-md border border-border bg-surface px-2 py-0.5 text-[11px] text-muted-foreground hover:border-border-strong hover:text-foreground disabled:opacity-50"
                      }
                    >
                      {tag}
                    </button>
                  )
                })}
              </div>
              {topicTags.filter((t) => !SUGGESTED_TOPIC_TAGS.includes(t as (typeof SUGGESTED_TOPIC_TAGS)[number])).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {topicTags
                    .filter((t) => !SUGGESTED_TOPIC_TAGS.includes(t as (typeof SUGGESTED_TOPIC_TAGS)[number]))
                    .map((tag) => (
                      <Badge key={tag} variant="secondary" className="gap-1 px-2 py-0.5 text-[11px]">
                        <span>{tag}</span>
                        {!examReadonly && (
                          <button
                            type="button"
                            aria-label={`Xóa chủ đề ${tag}`}
                            onClick={() => handleToggleTopic(tag)}
                            className="hover:text-destructive"
                          >
                            <IconX className="size-3" />
                          </button>
                        )}
                      </Badge>
                    ))}
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <Input
                  type="text"
                  value={topicInput}
                  disabled={examReadonly || topicTags.length >= 10}
                  onChange={(e) => setTopicInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleAddCustomTopic()
                    }
                  }}
                  placeholder="Thêm chủ đề mới..."
                  className="h-8 text-xs"
                  maxLength={40}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={examReadonly || !topicInput.trim() || topicTags.length >= 10}
                  onClick={handleAddCustomTopic}
                  className="h-8 text-xs"
                >
                  Thêm
                </Button>
              </div>
            </div>
          )}

          {isPracticeWriting && (
            <div className="flex flex-col gap-2.5 border-t border-border pt-3">
              <Label className="text-xs font-semibold">Kỷ luật phòng viết (Writing)</Label>
              <div className="flex items-start gap-2.5">
                <Checkbox
                  id="writing-block-clipboard"
                  checked={blockClipboard}
                  disabled={examReadonly}
                  onCheckedChange={(checked) =>
                    onUpdateExam({
                      writingDiscipline: {
                        ...(exam.writingDiscipline ?? {}),
                        blockClipboard: checked === true,
                      },
                    })
                  }
                  className="mt-0.5"
                />
                <div className="flex flex-col gap-0.5">
                  <Label htmlFor="writing-block-clipboard" className="cursor-pointer text-xs">
                    Chặn sao chép / dán trong phòng viết
                  </Label>
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    Mặc định bật cho Writing luyện tập để hạn chế dán bài có sẵn.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <Label htmlFor="writing-time-limit" className="text-xs">
                  Thời gian khuyến nghị (phút, 5–120)
                </Label>
                <Input
                  id="writing-time-limit"
                  type="number"
                  min={5}
                  max={120}
                  value={isEditingTimeLimit ? timeLimitDraft : (timeLimitMinutes ?? "")}
                  disabled={examReadonly}
                  placeholder="Không giới hạn"
                  onFocus={() => {
                    setIsEditingTimeLimit(true)
                    setTimeLimitDraft(
                      timeLimitMinutes !== undefined ? String(timeLimitMinutes) : ""
                    )
                  }}
                  onChange={(e) => {
                    const raw = e.target.value
                    setIsEditingTimeLimit(true)
                    setTimeLimitDraft(raw)
                    const trimmed = raw.trim()
                    if (!trimmed) {
                      onUpdateExam({
                        writingDiscipline: {
                          ...(exam.writingDiscipline ?? {}),
                          timeLimitMinutes: undefined,
                        },
                      })
                      return
                    }
                    const parsed = Number(trimmed)
                    if (Number.isFinite(parsed)) {
                      const rounded = Math.round(parsed)
                      if (rounded >= 5 && rounded <= 120) {
                        onUpdateExam({
                          writingDiscipline: {
                            ...(exam.writingDiscipline ?? {}),
                            timeLimitMinutes: rounded,
                          },
                        })
                      }
                    }
                  }}
                  onBlur={() => {
                    setIsEditingTimeLimit(false)
                    const trimmed = timeLimitDraft.trim()
                    if (!trimmed) {
                      setTimeLimitDraft("")
                      onUpdateExam({
                        writingDiscipline: {
                          ...(exam.writingDiscipline ?? {}),
                          timeLimitMinutes: undefined,
                        },
                      })
                      return
                    }
                    const parsed = Number(trimmed)
                    if (Number.isFinite(parsed)) {
                      const clamped = Math.max(5, Math.min(120, Math.round(parsed)))
                      setTimeLimitDraft(String(clamped))
                      onUpdateExam({
                        writingDiscipline: {
                          ...(exam.writingDiscipline ?? {}),
                          timeLimitMinutes: clamped,
                        },
                      })
                    } else {
                      setTimeLimitDraft(
                        timeLimitMinutes !== undefined ? String(timeLimitMinutes) : ""
                      )
                    }
                  }}
                  className="h-8 font-mono text-xs tabular-nums"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Mở lúc</Label>
            <Input
              type="datetime-local"
              value={openAt}
              disabled={examReadonly}
              onChange={(e) => onChangeOpenAt(e.target.value)}
              className="h-9 text-sm"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Đóng lúc</Label>
            <Input
              type="datetime-local"
              value={closeAt}
              disabled={examReadonly}
              onChange={(e) => onChangeCloseAt(e.target.value)}
              className="h-9 text-sm"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Mô tả</Label>
            <Textarea
              value={exam.description ?? ""}
              disabled={examReadonly}
              onChange={(e) => onUpdateExam({ description: e.target.value })}
              rows={3}
              className="resize-none text-sm"
            />
          </div>

          <Separator />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Ảnh bìa / Banner đề thi</Label>
              {exam.bannerUrl && !examReadonly && (
                <button
                  type="button"
                  onClick={() => onUpdateExam({ bannerUrl: null })}
                  className="cursor-pointer text-[11px] text-destructive hover:underline"
                >
                  Xóa ảnh
                </button>
              )}
            </div>

            {exam.bannerUrl ? (
              <div className="group relative overflow-hidden rounded-lg border border-border bg-muted/20">
                <Image
                  src={exam.bannerUrl}
                  alt="Banner đề thi"
                  width={1200}
                  height={224}
                  unoptimized
                  className="h-28 w-full object-cover transition-transform group-hover:scale-105"
                />
                {!examReadonly && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="h-7 text-xs font-semibold shadow-md"
                      onClick={onOpenBannerPicker}
                    >
                      <IconPhoto data-icon="inline-start" aria-hidden />
                      Thay đổi
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={examReadonly}
                onClick={onOpenBannerPicker}
                className="flex h-20 w-full cursor-pointer flex-col items-center justify-center gap-1.5 border-dashed border-border text-xs text-muted-foreground hover:border-primary/60 hover:text-foreground"
              >
                <IconPhoto size={18} className="text-muted-foreground" />
                <span>+ Tải lên hoặc chọn ảnh banner</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <ExamValidationIssuesCard
        issues={issues}
        errors={errors}
        warnings={warnings}
        onSelectSection={onSelectSection}
      />
    </div>
  )
}
