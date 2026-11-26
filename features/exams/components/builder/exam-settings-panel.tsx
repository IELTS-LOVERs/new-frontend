"use client"

import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
import { Textarea } from "@/components/ui/textarea"
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconMusic,
  IconPhoto,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { BuilderExam } from "@/lib/api/types"
import type { Issue } from "@/features/exams/lib/exam-issues"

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
    <div className="space-y-4">
      <Card className="border-border">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="font-heading text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Cài đặt đề
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 p-4">
          <div className="space-y-1.5">
            <Label className="text-xs">Thời lượng (phút)</Label>
            <Input
              type="number"
              value={exam.durationMinutes}
              disabled={examReadonly}
              onChange={(e) => onUpdateExam({ durationMinutes: Number(e.target.value) })}
              className="h-9 font-mono text-sm"
            />
          </div>
          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/20 p-3">
            <Checkbox
              id="disable-text-selection"
              checked={exam.disableTextSelection === true}
              onCheckedChange={(checked) =>
                onUpdateExam({ disableTextSelection: checked === true })
              }
              disabled={examReadonly}
              className="mt-0.5"
            />
            <div className="space-y-0.5">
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
            <div className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/20 p-3">
              <Checkbox
                id="exam-is-premium"
                checked={exam.isPremium === true}
                onCheckedChange={(checked) =>
                  onUpdateExam({ isPremium: checked === true })
                }
                disabled={examReadonly}
                className="mt-0.5"
              />
              <div className="space-y-0.5">
                <Label htmlFor="exam-is-premium" className="cursor-pointer text-xs">
                  Đề Premium (chỉ tài khoản Premium)
                </Label>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  Học viên Free sẽ thấy nhãn PRO và cần nâng cấp khi chọn đề này ở danh mục
                  luyện tập (bài tập giao vẫn mở bình thường).
                </p>
              </div>
            </div>
          )}
          {exam.sections.some((s) => s.skill === "listening") && (
            <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
              <div className="space-y-0.5">
                <Label className="text-xs font-semibold">
                  Audio chung cho toàn bộ bài Listening (phát liên tục 4 Part)
                </Label>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  Dùng 1 file audio duy nhất cho cả bài Nghe. Học sinh chuyển qua lại giữa
                  Part 1–4 mà âm thanh không bị dừng hay phát lại.
                </p>
              </div>
              {exam.listeningAudioMediaId || exam.listeningAudio?.url ? (
                <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2">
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
                    <IconTrash size={14} />
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={examReadonly}
                  className="gap-1.5 text-xs"
                  onClick={onOpenSharedAudioPicker}
                >
                  <IconPlus size={13} /> Chọn audio chung từ thư viện
                </Button>
              )}
            </div>
          )}
          {exam.kind === "practice" ? (
            <p className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
              Bài luyện tập luôn hiển thị số câu đúng / sai / bỏ trống và không quy đổi sang
              band IELTS.
            </p>
          ) : (
            <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-3">
              <div className="space-y-1.5">
                <Label htmlFor="scoring-mode-select" className="text-xs">
                  Cách hiển thị điểm
                </Label>
                <Select
                  value={exam.scoringMode ?? "band"}
                  disabled={examReadonly}
                  onValueChange={(value) => {
                    const scoringMode = value as "band" | "raw"
                    onUpdateExam({
                      scoringMode,
                      bandConversion:
                        scoringMode === "band"
                          ? exam.bandConversion ?? {
                              mode: "auto",
                              readingType: "academic",
                            }
                          : undefined,
                    })
                  }}
                >
                  <SelectTrigger id="scoring-mode-select" className="w-full text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="raw">Không quy đổi — tính điểm thô</SelectItem>
                      <SelectItem value="band">Quy đổi sang band IELTS</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              {(exam.scoringMode ?? "band") === "band" && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="band-conversion-mode-select" className="text-xs">
                      Bảng quy đổi
                    </Label>
                    <Select
                      value={exam.bandConversion?.mode ?? "auto"}
                      disabled={examReadonly}
                      onValueChange={(value) => {
                        const mode = value as "auto" | "custom"
                        onUpdateExam({
                          bandConversion: {
                            mode,
                            readingType: exam.bandConversion?.readingType ?? "academic",
                            listeningThresholds: exam.bandConversion?.listeningThresholds,
                            readingThresholds: exam.bandConversion?.readingThresholds,
                          },
                        })
                      }}
                    >
                      <SelectTrigger id="band-conversion-mode-select" className="w-full text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="auto">Tự động — bảng chuẩn của app</SelectItem>
                          <SelectItem value="custom">Tùy chỉnh — giáo viên tự nhập</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  {(exam.bandConversion?.mode ?? "auto") === "auto" ? (
                    <div className="space-y-1.5">
                      <Label htmlFor="reading-type-select" className="text-xs">
                        Bảng quy đổi Reading
                      </Label>
                      <Select
                        value={exam.bandConversion?.readingType ?? "academic"}
                        disabled={examReadonly}
                        onValueChange={(value) =>
                          onUpdateExam({
                            bandConversion: {
                              mode: "auto",
                              readingType: value as "academic" | "general",
                            },
                          })
                        }
                      >
                        <SelectTrigger id="reading-type-select" className="w-full text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectItem value="academic">Reading Học thuật (Academic)</SelectItem>
                            <SelectItem value="general">Reading Tổng quát (General)</SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full"
                      disabled={examReadonly}
                      onClick={onOpenBandDialog}
                    >
                      Cấu hình bảng Listening / Reading
                    </Button>
                  )}
                </>
              )}
            </div>
          )}
          <div className="space-y-1.5">
            <Label className="text-xs">Mở lúc</Label>
            <Input
              type="datetime-local"
              value={openAt}
              disabled={examReadonly}
              onChange={(e) => onChangeOpenAt(e.target.value)}
              className="h-9 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Đóng lúc</Label>
            <Input
              type="datetime-local"
              value={closeAt}
              disabled={examReadonly}
              onChange={(e) => onChangeCloseAt(e.target.value)}
              className="h-9 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Mô tả</Label>
            <Textarea
              value={exam.description ?? ""}
              disabled={examReadonly}
              onChange={(e) => onUpdateExam({ description: e.target.value })}
              rows={3}
              className="resize-none text-sm"
            />
          </div>

          {/* Banner / Ảnh bìa đề thi */}
          <div className="space-y-1.5 border-t border-border/60 pt-2">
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
                      className="h-7 gap-1 text-xs font-semibold shadow-md"
                      onClick={onOpenBannerPicker}
                    >
                      <IconPhoto size={13} /> Thay đổi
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

      <Card className="border-border">
        <CardHeader className="border-b border-border pb-3">
          <CardTitle className="flex items-center justify-between font-heading text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Kiểm tra hợp lệ
            <Badge variant={errors.length ? "destructive" : warnings.length ? "outline" : "default"}>
              {errors.length
                ? `${errors.length} lỗi`
                : warnings.length
                  ? `${warnings.length} cảnh báo`
                  : "Hợp lệ"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 p-4">
          {issues.length === 0 ? (
            <div className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2.5 text-xs font-medium text-primary">
              <IconCircleCheck size={15} />
              Đề đã sẵn sàng xuất bản!
            </div>
          ) : (
            issues.map((issue, i) => (
              <button
                key={i}
                type="button"
                onClick={() =>
                  issue.sectionIndex !== undefined && onSelectSection(issue.sectionIndex)
                }
                className={cn(
                  "flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors",
                  issue.level === "error"
                    ? "bg-destructive/10 text-destructive"
                    : "bg-[var(--warning-bg)] text-[var(--warning)]"
                )}
              >
                <IconAlertTriangle size={13} className="mt-0.5 shrink-0" />
                <span>{issue.message}</span>
              </button>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
