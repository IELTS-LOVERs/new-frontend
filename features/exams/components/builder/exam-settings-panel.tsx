"use client"

import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import {
  IconMusic,
  IconPhoto,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { BuilderExam } from "@/lib/api/types"
import type { Issue } from "@/features/exams/lib/exam-issues"
import { ExamScoringSettings } from "./exam-scoring-settings"
import { ExamValidationIssuesCard } from "./exam-validation-issues-card"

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
