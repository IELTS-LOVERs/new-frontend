"use client"

import * as React from "react"
import {
  IconAlertTriangle,
  IconCheck,
  IconMicrophone,
  IconPlayerPlay,
  IconRefresh,
} from "@tabler/icons-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { UseMicCheckReturn } from "../hooks/use-mic-check"
import { MIC_CHECK_MIN_DBFS } from "../lib/vad"
import { WaveformMeter } from "./waveform-meter"

export interface MicCheckDialogProps {
  open: boolean
  mode: "mock" | "practice"
  micState: UseMicCheckReturn
  onContinue: () => void
  onBypassPractice?: () => void
}

export function MicCheckDialog({
  open,
  mode,
  micState,
  onContinue,
  onBypassPractice,
}: MicCheckDialogProps) {
  const {
    status,
    errorType,
    errorMessage,
    devices,
    selectedDeviceId,
    setSelectedDeviceId,
    analyser,
    peakDbFS,
    currentDbFS,
    passed,
    isTesting5s,
    testSecondsLeft,
    testAudioUrl,
    requestMic,
    start5sTest,
  } = micState

  return (
    <Dialog open={open}>
      <DialogContent
        className="max-w-lg"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <IconMicrophone size={18} aria-hidden />
            </div>
            <div>
              <DialogTitle className="font-heading text-base font-bold">
                Kiểm tra Micro trước khi vào bài Speaking
              </DialogTitle>
              <DialogDescription className="text-xs">
                Nói thử một câu ngắn để hệ thống kiểm tra tín hiệu âm thanh ổn định.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-1">
          {errorType && errorMessage && (
            <Alert variant="destructive">
              <IconAlertTriangle aria-hidden />
              <AlertTitle>
                {errorType === "NotAllowedError"
                  ? "Chưa được cấp quyền Micro"
                  : errorType === "NotFoundError"
                    ? "Không tìm thấy thiết bị Micro"
                    : "Lỗi kết nối Micro"}
              </AlertTitle>
              <AlertDescription className="flex flex-col gap-2 text-xs">
                <p>{errorMessage}</p>
                {errorType === "NotAllowedError" && (
                  <ul className="list-disc space-y-1 pl-4 text-foreground/90">
                    <li>
                      <strong>Chrome / Edge:</strong> Nhấp vào biểu tượng ổ khóa bên trái thanh địa chỉ → bật quyền Micro → tải lại hoặc bấm Thử lại.
                    </li>
                    <li>
                      <strong>Safari iOS:</strong> Vào Cài đặt &gt; Safari &gt; Micro → chọn Cho phép.
                    </li>
                  </ul>
                )}
              </AlertDescription>
            </Alert>
          )}

          {devices.length > 0 && (
            <Field className="gap-1.5">
              <FieldLabel className="text-xs font-medium text-foreground">
                Thiết bị thu âm
              </FieldLabel>
              <Select value={selectedDeviceId} onValueChange={setSelectedDeviceId}>
                <SelectTrigger className="w-full text-xs">
                  <SelectValue placeholder="Chọn micro" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {devices.map((d, idx) => (
                      <SelectItem key={d.deviceId || `mic-${idx}`} value={d.deviceId}>
                        {d.label || `Micro ${idx + 1}`}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          )}

          <WaveformMeter
            analyser={analyser}
            active={status === "ready"}
            currentDbFS={currentDbFS}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-bg-subtle/50 px-3 py-2 text-xs">
            <div className="flex items-center gap-2">
              {passed ? (
                <Badge variant="success" withDot>
                  <IconCheck size={12} aria-hidden />
                  Tín hiệu đạt chuẩn
                </Badge>
              ) : (
                <Badge variant="warning" withDot>
                  Cần đạt ≥ {MIC_CHECK_MIN_DBFS} dBFS trong 1 giây
                </Badge>
              )}
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                Đỉnh: {peakDbFS > -99 ? `${Math.round(peakDbFS)} dBFS` : "—"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {status !== "ready" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isLoading={status === "requesting"}
                  onClick={() => void requestMic()}
                >
                  <IconRefresh data-icon="inline-start" aria-hidden />
                  {status === "error" ? "Thử lại quyền Micro" : "Bật kiểm tra Micro"}
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isTesting5s}
                  onClick={() => void start5sTest()}
                >
                  <IconPlayerPlay data-icon="inline-start" aria-hidden />
                  {isTesting5s ? `Đang thu thử (${testSecondsLeft}s)…` : "Thu thử 5 giây"}
                </Button>
              )}
            </div>
          </div>

          {testAudioUrl && (
            <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-surface p-3">
              <span className="text-xs font-medium text-foreground">
                Nghe lại đoạn thu thử 5 giây:
              </span>
              <audio controls src={testAudioUrl} className="h-9 w-full" />
            </div>
          )}
        </div>

        <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          {mode === "practice" && onBypassPractice ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBypassPractice}
              className="text-xs text-muted-foreground"
            >
              Vẫn tiếp tục (chỉ xem đề &amp; luyện Builder)
            </Button>
          ) : (
            <span className="text-[11px] text-muted-foreground">
              Bài thi thật yêu cầu micro hoạt động tốt trước khi bắt đầu.
            </span>
          )}

          <Button
            type="button"
            disabled={!passed}
            onClick={onContinue}
            className="font-semibold"
          >
            Micro hoạt động tốt, vào bài
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
