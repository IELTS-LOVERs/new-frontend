"use client"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { BuilderExam } from "@/lib/api/types"

export interface ExamScoringSettingsProps {
  exam: BuilderExam
  examReadonly: boolean
  onUpdateExam: (patch: Partial<BuilderExam>) => void
  onOpenBandDialog: () => void
}

export function ExamScoringSettings({
  exam,
  examReadonly,
  onUpdateExam,
  onOpenBandDialog,
}: ExamScoringSettingsProps) {
  if (exam.kind === "practice") {
    return (
      <p className="border-t border-border pt-3 text-[11px] leading-snug text-muted-foreground">
        Bài luyện tập luôn hiển thị số câu đúng / sai / bỏ trống và không quy đổi sang
        band IELTS.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-3">
      <div className="flex flex-col gap-1.5">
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
          <SelectTrigger id="scoring-mode-select" className="w-full text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="raw">Không quy đổi (điểm thô)</SelectItem>
              <SelectItem value="band">Quy đổi sang band IELTS</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {(exam.scoringMode ?? "band") === "band" && (
        <>
          <div className="flex flex-col gap-1.5">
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
              <SelectTrigger id="band-conversion-mode-select" className="w-full text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="auto">Tự động (Chuẩn IELTS)</SelectItem>
                  <SelectItem value="custom">Tùy chỉnh (GV tự nhập)</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          {(exam.bandConversion?.mode ?? "auto") === "auto" ? (
            <div className="flex flex-col gap-1.5">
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
                <SelectTrigger id="reading-type-select" className="w-full text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="academic">Academic (Học thuật)</SelectItem>
                    <SelectItem value="general">General (Tổng quát)</SelectItem>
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
  )
}
