"use client"

import * as React from "react"
import Link from "next/link"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  IconAlertTriangle,
  IconAward,
  IconCircleCheck,
  IconClockHour4,
  IconCrown,
  IconInfoCircle,
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
  IconVolume,
} from "@tabler/icons-react"
import type { MyAttemptItem, PracticeTimerMode } from "@/lib/api/attempts"
import type { AttemptResult, CandidateExam, MyAssignment } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { formatDate, SKILL_LABEL } from "@/lib/format"
import { DiscussionPanel } from "@/features/discussions/components/discussion-panel"
import type {
  AssignmentStatusFlags,
  ExamSectionsSummary,
  LobbySoundCheckState,
} from "@/features/exam-engine/hooks/use-exam-lobby"

export interface ExamLobbyAssignmentProps {
  assignment: MyAssignment
  result?: AttemptResult
  isLoadingResult: boolean
  isResultError: boolean
  onRetryResult: () => void
  statusFlags: AssignmentStatusFlags
  hasAgreedRules: boolean
  onAgreedRulesChange: (agreed: boolean) => void
}

export interface ExamLobbyPracticeProps {
  practiceMode?: "free" | "premium"
  onPracticeModeChange?: (mode: "free" | "premium") => void
  timerMode?: PracticeTimerMode
  onTimerModeChange?: (mode: PracticeTimerMode) => void
  customDurationMinutes?: number
  onCustomDurationMinutesChange?: (minutes: number) => void
  premiumBlockedMessage?: string | null
  onSwitchToFree?: () => void
  activePracticeAttempt: MyAttemptItem | null
  conflictingAssignmentAttempt: MyAttemptItem | null
}

export interface ExamLobbyBodyProps {
  variant: "dialog" | "page"
  mode: "assignment" | "practice"
  exam: CandidateExam
  sectionSummary: ExamSectionsSummary
  soundCheck: LobbySoundCheckState
  isPending: boolean
  onStart: () => void
  onCancel?: () => void
  backHref?: string
  backLabel?: string
  assignmentState?: ExamLobbyAssignmentProps
  practiceState?: ExamLobbyPracticeProps
}

export function ExamLobbyBody({
  variant,
  mode,
  exam,
  sectionSummary,
  soundCheck,
  isPending,
  onStart,
  onCancel,
  backHref,
  backLabel,
  assignmentState,
  practiceState,
}: ExamLobbyBodyProps) {
  const agreeCheckboxId = React.useId()

  const isAssignment = mode === "assignment" && assignmentState
  const isPractice = mode === "practice" && practiceState

  const renderHeader = () => {
    const badgeContent = isAssignment ? (
      <Badge variant="default">
        {exam.kind === "mock" ? "Phòng thi trực tuyến" : "Bài tập được giao"}
      </Badge>
    ) : (
      <>
        <Badge variant="default">Luyện tập tự do</Badge>
        {ENABLE_PREMIUM_TIERS && practiceState?.practiceMode && (
          <Badge
            variant={practiceState.practiceMode === "premium" ? "pending" : "neutral"}
          >
            {practiceState.practiceMode === "premium" && (
              <IconCrown aria-hidden />
            )}
            <span>
              {practiceState.practiceMode === "premium"
                ? "Chế độ gói Nâng cao"
                : "Chế độ miễn phí"}
            </span>
          </Badge>
        )}
      </>
    )

    const curriculumLabel =
      exam.curriculum?.collectionName
        ? `${exam.curriculum.collectionName}${
            exam.curriculum.testNumber ? ` · Test ${exam.curriculum.testNumber}` : ""
          }`
        : null

    const subtitleText = isAssignment
      ? `GV: ${assignmentState.assignment.teacherName}${
          assignmentState.assignment.className
            ? ` · Lớp ${assignmentState.assignment.className}`
            : ""
        }`
      : (exam.description ??
        "Kiểm tra thiết bị và thông tin bài làm trước khi bắt đầu.")

    if (variant === "dialog") {
      return (
        <DialogHeader className="pr-8 md:pr-0">
          <div className="flex flex-wrap items-center gap-2">
            {badgeContent}
            {curriculumLabel && (
              <span className="text-xs text-muted-foreground">
                {curriculumLabel}
              </span>
            )}
          </div>
          <DialogTitle className="mt-1 font-heading text-xl font-bold leading-snug text-foreground">
            {exam.title}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            {subtitleText}
          </DialogDescription>
        </DialogHeader>
      )
    }

    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          {badgeContent}
          {curriculumLabel && (
            <span className="text-xs text-muted-foreground">
              {curriculumLabel}
            </span>
          )}
        </div>
        <h1 className="mt-1 font-heading text-xl font-bold leading-snug text-foreground sm:text-2xl">
          {exam.title}
        </h1>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {subtitleText}
        </p>
      </div>
    )
  }

  const renderSoundCheck = () => {
    if (!sectionSummary.hasListening) return null

    return (
      <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-muted/30 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <IconVolume className="size-4 shrink-0 text-primary" aria-hidden />
            <span>Kiểm tra tai nghe / âm thanh</span>
          </div>
          {soundCheck.hasTestedAudio && (
            <Badge variant="success">
              <IconCircleCheck aria-hidden />
              <span>Đã kiểm tra</span>
            </Badge>
          )}
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Đeo tai nghe và kiểm tra âm lượng trước khi bắt đầu phần thi Listening.
        </p>
        <div>
          <Button
            type="button"
            size="sm"
            variant={soundCheck.isPlayingAudio ? "destructive" : "outline"}
            onClick={soundCheck.toggleSoundCheck}
          >
            {soundCheck.isPlayingAudio ? (
              <IconPlayerPause data-icon="inline-start" aria-hidden />
            ) : (
              <IconPlayerPlay data-icon="inline-start" aria-hidden />
            )}
            <span>
              {soundCheck.isPlayingAudio
                ? "Dừng âm thanh thử"
                : "Phát âm thanh thử nghiệm"}
            </span>
          </Button>
        </div>
      </div>
    )
  }

  const renderAssignmentBody = () => {
    if (!isAssignment) return null
    const {
      assignment,
      result,
      isLoadingResult,
      isResultError,
      onRetryResult,
      statusFlags,
      hasAgreedRules,
      onAgreedRulesChange,
    } = assignmentState

    if (isLoadingResult) {
      return <Skeleton className="h-24 w-full rounded-lg" />
    }

    if (statusFlags.showExpiredResultError) {
      return (
        <Alert>
          <IconAlertTriangle className="text-[var(--warning)]" aria-hidden />
          <AlertTitle>Lượt làm bài trước đã hết giờ</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>
              Không kiểm tra được trạng thái làm lại lúc này. Bạn có thể thử lại
              hoặc xem kết quả lượt trước.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="default" onClick={onRetryResult}>
                <IconRefresh data-icon="inline-start" aria-hidden />
                <span>Thử lại</span>
              </Button>
              {assignment.attemptId && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/student/results/${assignment.attemptId}`}>
                    <IconAward data-icon="inline-start" aria-hidden />
                    <span>Xem kết quả</span>
                  </Link>
                </Button>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )
    }

    if (statusFlags.showDeadlineBlocked) {
      return (
        <Alert variant="destructive">
          <IconAlertTriangle aria-hidden />
          <AlertTitle>Bài tập đã quá hạn nộp</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>
              {assignment.deadline
                ? `Hạn nộp đã kết thúc lúc ${formatDate(assignment.deadline)}.`
                : "Thời hạn làm bài tập này đã kết thúc."}
            </span>
            {assignment.attemptId &&
              (statusFlags.isSubmittedStatus || statusFlags.isExpiredStatus) && (
                <div>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/student/results/${assignment.attemptId}`}>
                      <IconAward data-icon="inline-start" aria-hidden />
                      <span>Xem kết quả</span>
                    </Link>
                  </Button>
                </div>
              )}
          </AlertDescription>
        </Alert>
      )
    }

    if (statusFlags.showExpiredBlocked) {
      return (
        <Alert variant="destructive">
          <IconAlertTriangle aria-hidden />
          <AlertTitle>
            {assignment.attemptId
              ? "Lượt làm bài trước đã hết giờ"
              : "Bài tập đã hết giờ"}
          </AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>
              {assignment.attemptId
                ? result?.maxAttempts != null
                  ? `Bạn đã sử dụng hết ${result.attemptsUsed ?? result.maxAttempts}/${result.maxAttempts} lượt làm bài cho phép.`
                  : "Bạn đã hết lượt làm bài cho bài tập này."
                : "Thời hạn làm bài cho bài tập này có thể đã kết thúc."}
            </span>
            {assignment.attemptId && (
              <div>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/student/results/${assignment.attemptId}`}>
                    <IconAward data-icon="inline-start" aria-hidden />
                    <span>Xem kết quả</span>
                  </Link>
                </Button>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )
    }

    if (statusFlags.showSubmittedCompleted) {
      return (
        <Alert>
          <IconCircleCheck className="text-[var(--success)]" aria-hidden />
          <AlertTitle>Bạn đã hoàn thành bài tập này</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>
              {result?.maxAttempts != null
                ? `Đã sử dụng ${result.attemptsUsed ?? 1}/${result.maxAttempts} lượt làm bài.`
                : "Bài làm của bạn đã được ghi nhận trên hệ thống."}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {assignment.attemptId && (
                <Button variant="default" size="sm" asChild>
                  <Link href={`/student/results/${assignment.attemptId}`}>
                    <IconAward data-icon="inline-start" aria-hidden />
                    <span>Xem kết quả &amp; coi lại bài làm</span>
                  </Link>
                </Button>
              )}
              {isResultError && (
                <Button variant="outline" size="sm" onClick={onRetryResult}>
                  <IconRefresh data-icon="inline-start" aria-hidden />
                  <span>Thử lại</span>
                </Button>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )
    }

    if (statusFlags.showInProgress) {
      return (
        <Alert className="border-primary/30 bg-primary-soft/50">
          <IconInfoCircle className="text-primary" aria-hidden />
          <AlertTitle>Bạn đang có lượt làm bài chưa nộp</AlertTitle>
          <AlertDescription>
            Bấm Tiếp tục để quay lại bài làm và khôi phục các đáp án đã lưu.
          </AlertDescription>
        </Alert>
      )
    }

    const retakeTitle =
      result?.maxAttempts != null
        ? statusFlags.isExpiredStatus
          ? `Lượt làm bài trước đã hết giờ (${result.attemptsUsed ?? 1}/${result.maxAttempts} lượt) — còn lượt làm lại`
          : `Bạn đã nộp ${result.attemptsUsed ?? 1}/${result.maxAttempts} lượt — còn lượt làm lại`
        : statusFlags.isExpiredStatus
          ? "Lượt làm bài trước đã hết giờ — còn lượt làm lại"
          : "Bạn đã nộp bài trước đó — còn lượt làm lại"

    return (
      <div className="flex flex-col gap-4">
        {statusFlags.canRetake && assignment.attemptId && (
          <Alert className="border-primary/30 bg-primary-soft/50">
            <IconInfoCircle className="text-primary" aria-hidden />
            <AlertTitle>{retakeTitle}</AlertTitle>
            <AlertDescription className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <span>Xác nhận quy chế bên dưới để bắt đầu lượt làm mới.</span>
              <Button variant="outline" size="sm" asChild className="shrink-0">
                <Link href={`/student/results/${assignment.attemptId}`}>
                  Xem kết quả lần trước
                </Link>
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <Alert className="border-[var(--warning-border)] bg-[var(--warning-bg)]">
          <IconAlertTriangle className="text-[var(--warning)]" aria-hidden />
          <AlertTitle className="text-[var(--warning)]">
            Quy chế phòng thi IELTS LOVERs
          </AlertTitle>
          <AlertDescription>
            <ul className="mt-1 flex list-inside list-disc flex-col gap-1 text-xs leading-relaxed text-foreground/85">
              <li>
                Đồng hồ đếm ngược tính theo máy chủ và{" "}
                <strong>không dừng lại</strong> khi tải lại trang.
              </li>
              <li>
                Hệ thống tự động lưu đáp án liên tục; khi mất kết nối, dữ liệu
                vẫn được giữ an toàn trên thiết bị.
              </li>
              <li>
                Không chuyển tab hoặc thoát toàn màn hình; mọi hành vi bất
                thường sẽ được ghi nhận vào nhật ký nộp bài.
              </li>
              <li>
                Khi hết thời gian, bài thi tự động khóa và nộp lên hệ thống.
              </li>
            </ul>
          </AlertDescription>
        </Alert>

        <Field orientation="horizontal" className="items-start rounded-md border border-border bg-surface p-3">
          <Checkbox
            id={agreeCheckboxId}
            checked={hasAgreedRules}
            onCheckedChange={(checked) => onAgreedRulesChange(checked === true)}
            className="mt-0.5"
          />
          <FieldLabel
            htmlFor={agreeCheckboxId}
            className="cursor-pointer text-xs font-medium leading-normal text-foreground"
          >
            Tôi xác nhận đã kiểm tra âm thanh, hiểu rõ quy chế phòng thi và sẵn
            sàng bước vào bài làm.
          </FieldLabel>
        </Field>
      </div>
    )
  }

  const renderPracticeBody = () => {
    if (!isPractice) return null
    const {
      practiceMode,
      onPracticeModeChange,
      timerMode = "default",
      onTimerModeChange,
      customDurationMinutes = exam.durationMinutes,
      onCustomDurationMinutesChange,
      premiumBlockedMessage,
      onSwitchToFree,
      activePracticeAttempt,
      conflictingAssignmentAttempt,
    } = practiceState

    return (
      <div className="flex flex-col gap-4">
        {!activePracticeAttempt && onTimerModeChange && (
          <Field>
            <FieldLabel>Thời gian luyện tập</FieldLabel>
            <div className="flex flex-col gap-2.5">
              <ToggleGroup
                type="single"
                variant="outline"
                spacing={0}
                value={timerMode}
                onValueChange={(value) => {
                  if (
                    value === "default" ||
                    value === "unlimited" ||
                    value === "custom"
                  ) {
                    onTimerModeChange(value)
                  }
                }}
              >
                <ToggleGroupItem value="default" className="text-xs">
                  Mặc định ({exam.durationMinutes}p)
                </ToggleGroupItem>
                <ToggleGroupItem value="unlimited" className="text-xs">
                  Không giới hạn (∞)
                </ToggleGroupItem>
                <ToggleGroupItem value="custom" className="text-xs">
                  Tuỳ chọn phút
                </ToggleGroupItem>
              </ToggleGroup>

              {timerMode === "custom" && onCustomDurationMinutesChange && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/25 p-2.5">
                  <label
                    htmlFor="practice-custom-minutes"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Số phút:
                  </label>
                  <input
                    id="practice-custom-minutes"
                    type="number"
                    min={1}
                    max={300}
                    inputMode="numeric"
                    value={customDurationMinutes}
                    onChange={(e) => {
                      const val = Number(e.target.value)
                      if (Number.isFinite(val)) onCustomDurationMinutesChange(val)
                    }}
                    className="h-8 w-20 rounded-md border border-border bg-surface px-2.5 font-mono text-xs font-semibold tabular-nums text-foreground"
                  />
                  <div className="flex flex-wrap gap-1">
                    {[15, 20, 30, 40, 60].map((preset) => (
                      <Button
                        key={preset}
                        type="button"
                        size="sm"
                        variant={customDurationMinutes === preset ? "default" : "outline"}
                        className="h-7 px-2 font-mono text-[11px] tabular-nums"
                        onClick={() => onCustomDurationMinutesChange(preset)}
                      >
                        {preset}p
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Field>
        )}

        {ENABLE_PREMIUM_TIERS && onPracticeModeChange && (
          <Field>
            <FieldLabel>Chế độ luyện tập</FieldLabel>
            <ToggleGroup
              type="single"
              variant="outline"
              spacing={0}
              value={practiceMode ?? "free"}
              onValueChange={(value) => {
                if (value === "free" || value === "premium") {
                  onPracticeModeChange(value)
                }
              }}
            >
              <ToggleGroupItem value="free">Luyện đề miễn phí</ToggleGroupItem>
              <ToggleGroupItem value="premium">
                <IconCrown data-icon="inline-start" aria-hidden />
                <span>Chế độ gói Nâng cao</span>
              </ToggleGroupItem>
            </ToggleGroup>
          </Field>
        )}

        <Alert>
          <IconInfoCircle className="text-primary" aria-hidden />
          <AlertTitle>Lưu ý khi luyện tập</AlertTitle>
          <AlertDescription>
            <ul className="mt-1 flex list-inside list-disc flex-col gap-1 text-xs leading-relaxed">
              <li>Bài luyện tập không áp dụng giám sát chống gian lận.</li>
              <li>
                Làm bài ở cửa sổ thông thường, không bắt buộc toàn màn hình.
              </li>
              {sectionSummary.hasWriting ? (
                <>
                  <li>
                    Bài Writing được giáo viên chấm và nhận xét sau khi bạn nộp
                    bài.
                  </li>
                  <li>
                    Sau khi nộp, bạn có thể xem lại đề bài và bài viết của mình.
                  </li>
                </>
              ) : (
                <li>
                  Sau khi nộp bài, bạn xem ngay đáp án giải thích chi tiết và
                  danh sách từ vựng.
                </li>
              )}
            </ul>
          </AlertDescription>
        </Alert>

        {premiumBlockedMessage && (
          <Alert variant="destructive">
            <IconCrown aria-hidden />
            <AlertTitle>Nội dung dành cho tài khoản Nâng cao</AlertTitle>
            <AlertDescription className="flex flex-col gap-2.5">
              <span>{premiumBlockedMessage}</span>
              <div className="flex flex-wrap items-center gap-2">
                {ENABLE_PREMIUM_TIERS && (
                  <Button asChild size="sm" variant="default">
                    <Link href="/student/upgrade">Nâng cấp PRO ngay</Link>
                  </Button>
                )}
                {practiceMode === "premium" && !exam.isPremium && onSwitchToFree && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onSwitchToFree}
                  >
                    Chuyển sang Luyện đề miễn phí
                  </Button>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {activePracticeAttempt && (
          <Alert className="border-primary/30 bg-primary-soft/50">
            <IconInfoCircle className="text-primary" aria-hidden />
            <AlertTitle>Bạn đang có bài luyện tập chưa nộp</AlertTitle>
            <AlertDescription className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Tiếp tục phiên làm bài đang mở để không mất câu trả lời đã lưu.
              </span>
              <Button size="sm" variant="outline" asChild className="shrink-0">
                <Link href={`/exam/${activePracticeAttempt.id}`}>
                  Mở lại bài làm
                </Link>
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {!activePracticeAttempt && conflictingAssignmentAttempt && (
          <Alert className="border-[var(--warning-border)] bg-[var(--warning-bg)]">
            <IconAlertTriangle className="text-[var(--warning)]" aria-hidden />
            <AlertTitle className="text-[var(--warning)]">
              Đang có bài tập được giao chưa nộp cho đề này
            </AlertTitle>
            <AlertDescription className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Hãy hoàn thành hoặc nộp bài tập được giao trước khi bắt đầu
                luyện tập tự do.
              </span>
              <Button size="sm" variant="outline" asChild className="shrink-0">
                <Link href={`/exam/${conflictingAssignmentAttempt.id}`}>
                  Tiếp tục bài tập được giao
                </Link>
              </Button>
            </AlertDescription>
          </Alert>
        )}
      </div>
    )
  }

  const renderPrimaryActions = () => {
    if (isAssignment) {
      const { statusFlags, hasAgreedRules } = assignmentState
      if (statusFlags.isBlockedOrCompleted) {
        return (
          <div className="flex flex-col gap-2">
            {variant === "page" ? (
              <Button variant="outline" asChild className="w-full">
                <Link href={backHref ?? "/student/exams"}>
                  {backLabel ?? "Về danh sách đề thi"}
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="w-full"
              >
                Đóng
              </Button>
            )}
          </div>
        )
      }

      if (statusFlags.showInProgress) {
        return (
          <div className="flex flex-col gap-2">
            <Button
              size="lg"
              variant="default"
              disabled={isPending}
              onClick={onStart}
              className="w-full font-semibold"
            >
              {isPending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <IconPlayerPlay data-icon="inline-start" aria-hidden />
              )}
              <span>{isPending ? "Đang vào phòng thi…" : "Tiếp tục làm bài"}</span>
            </Button>
            {variant === "dialog" && onCancel && (
              <Button
                type="button"
                variant="ghost"
                onClick={onCancel}
                className="w-full"
              >
                Để sau
              </Button>
            )}
          </div>
        )
      }

      return (
        <div className="flex flex-col gap-2">
          <Button
            size="lg"
            variant="default"
            disabled={!hasAgreedRules || isPending}
            onClick={onStart}
            className="w-full font-semibold"
          >
            {isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <IconPlayerPlay data-icon="inline-start" aria-hidden />
            )}
            <span>
              {isPending ? "Đang vào phòng thi…" : "Bắt đầu làm bài thi"}
            </span>
          </Button>
          {variant === "dialog" && onCancel && (
            <Button
              type="button"
              variant="ghost"
              onClick={onCancel}
              className="w-full"
            >
              Để sau
            </Button>
          )}
        </div>
      )
    }

    if (isPractice) {
      const { activePracticeAttempt, conflictingAssignmentAttempt } = practiceState
      return (
        <div className="flex flex-col gap-2">
          {activePracticeAttempt ? (
            <Button
              asChild
              size="lg"
              variant="default"
              className="w-full font-semibold"
            >
              <Link href={`/exam/${activePracticeAttempt.id}`}>
                <IconPlayerPlay data-icon="inline-start" aria-hidden />
                <span>Tiếp tục luyện tập</span>
              </Link>
            </Button>
          ) : (
            <Button
              size="lg"
              variant="default"
              onClick={onStart}
              disabled={isPending || Boolean(conflictingAssignmentAttempt)}
              className="w-full font-semibold"
            >
              {isPending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <IconPlayerPlay data-icon="inline-start" aria-hidden />
              )}
              <span>{isPending ? "Đang chuẩn bị…" : "Bắt đầu luyện tập"}</span>
            </Button>
          )}
          {variant === "dialog" ? (
            <Button
              type="button"
              variant="ghost"
              onClick={onCancel}
              className="w-full"
            >
              Để sau
            </Button>
          ) : (
            <Button variant="ghost" asChild className="w-full">
              <Link href={backHref ?? "/student/practice"}>
                {backLabel ?? "Để sau"}
              </Link>
            </Button>
          )}
        </div>
      )
    }

    return null
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-[1.55fr_1fr]">
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        {renderHeader()}
        {renderSoundCheck()}
        {isAssignment && renderAssignmentBody()}
        {isPractice && renderPracticeBody()}
      </div>

      <aside className="flex flex-col justify-between gap-5 border-t border-border bg-muted/35 p-5 sm:p-6 md:border-t-0 md:border-l">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Thông tin bài thi
            </p>
            <div className="flex flex-col gap-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <IconClockHour4 className="size-3.5 shrink-0" aria-hidden />
                  <span>Thời lượng</span>
                </span>
                <span className="font-mono font-semibold tabular-nums text-foreground">
                  {isPractice && practiceState.timerMode === "unlimited"
                    ? "Không giới hạn (∞)"
                    : isPractice && practiceState.timerMode === "custom"
                      ? `${practiceState.customDurationMinutes ?? exam.durationMinutes} phút (tuỳ chọn)`
                      : `${exam.durationMinutes} phút`}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Kỹ năng</span>
                <span className="font-medium text-foreground">
                  {sectionSummary.skillLabel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Hình thức</span>
                <span className="font-medium text-foreground">
                  {exam.kind === "mock" ? "Thi thật" : "Luyện tập"}
                </span>
              </div>
              {isAssignment && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Hạn nộp</span>
                  <span className="font-mono text-right tabular-nums text-foreground">
                    {assignmentState.assignment.deadline
                      ? formatDate(assignmentState.assignment.deadline)
                      : "Không giới hạn"}
                  </span>
                </div>
              )}
            </div>
          </div>

          <Separator />

          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Cấu trúc phần thi
            </p>
            <div className="flex flex-col gap-1.5">
              {(["listening", "reading", "writing", "speaking"] as const)
                .filter((skill) => skill !== "speaking" || Boolean(sectionSummary.bySkill.speaking))
                .map((skill) => {
                const agg = sectionSummary.bySkill[skill]
                return (
                  <div
                    key={skill}
                    className="flex items-center justify-between rounded-md border border-border bg-surface px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-muted-foreground">
                      {SKILL_LABEL[skill]}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">
                      {agg
                        ? skill === "writing"
                          ? `${agg.questions} bài viết`
                          : `${agg.parts} phần · ${agg.questions} câu`
                        : "—"}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {renderPrimaryActions()}
      </aside>
    </div>

    {isPractice &&
      exam.kind === "practice" &&
      exam.purpose !== "placement" &&
      exam.discussionEnabled !== false && (
        <div className="border-t border-border p-5 sm:p-6">
          <DiscussionPanel
            examId={exam.id}
            questionCount={sectionSummary.totalQuestions}
            compact={variant === "dialog"}
            lockedPreview
          />
        </div>
      )}
    </>
  )
}
