"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconAward,
  IconChevronLeft,
  IconChevronRight,
  IconCircleCheck,
  IconCloudOff,
} from "@tabler/icons-react"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  InlineLookupProvider,
  useInlineLookupOptional,
} from "@/features/dictionary/components/inline-lookup-provider"
import { useTextSelectionLookup } from "@/features/dictionary/hooks/use-text-selection-lookup"
import type { LessonSyncStatus } from "@/features/lesson-flow/hooks/use-lesson-progress"
import {
  LESSON_STEP_LABEL,
  type LessonStepKey,
} from "@/features/lesson-flow/lib/lesson-steps"
import { LessonStepper } from "./lesson-stepper"

export interface LessonShellProps {
  attemptId: string
  steps: LessonStepKey[]
  currentStep: LessonStepKey
  completedSteps: LessonStepKey[]
  syncStatus: LessonSyncStatus
  readOnly?: boolean
  onSelectStep: (step: LessonStepKey) => void
  children: React.ReactNode
}

export function LessonShell({
  attemptId,
  steps,
  currentStep,
  completedSteps,
  syncStatus,
  readOnly = false,
  onSelectStep,
  children,
}: LessonShellProps) {
  return (
    <InlineLookupProvider enabled sourceContext={{ attemptId }}>
      <LessonShellFrame
        attemptId={attemptId}
        steps={steps}
        currentStep={currentStep}
        completedSteps={completedSteps}
        syncStatus={syncStatus}
        readOnly={readOnly}
        onSelectStep={onSelectStep}
      >
        {children}
      </LessonShellFrame>
    </InlineLookupProvider>
  )
}

function LessonShellFrame({
  attemptId,
  steps,
  currentStep,
  completedSteps,
  syncStatus,
  readOnly = false,
  onSelectStep,
  children,
}: LessonShellProps) {
  const containerRef = React.useRef<HTMLElement>(null)
  const inlineLookup = useInlineLookupOptional()

  useTextSelectionLookup({
    containerRef,
    enabled: Boolean(inlineLookup?.enabled),
    onSelect: (match) => {
      inlineLookup?.openLookup({
        text: match.text,
        contextSentence: match.contextSentence,
        rect: match.rect,
      })
    },
  })

  const postSteps = React.useMemo(
    () =>
      steps.filter(
        (s): s is LessonStepKey => s !== "pre_vocabulary" && s !== "attempt"
      ),
    [steps]
  )
  const postIndex = postSteps.indexOf(currentStep)
  const prevStep = postIndex > 0 ? postSteps[postIndex - 1] : null
  const nextStep =
    postIndex >= 0 && postIndex < postSteps.length - 1
      ? postSteps[postIndex + 1]
      : null

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" href="/student" />
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Bài học luyện tập sau khi nộp
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!readOnly && syncStatus === "unsynced" && (
              <Badge variant="warning" className="gap-1">
                <IconCloudOff size={13} aria-hidden />
                <span>Chưa đồng bộ</span>
              </Badge>
            )}
            {!readOnly && syncStatus === "saved" && (
              <Badge variant="success" className="gap-1">
                <IconCircleCheck size={13} aria-hidden />
                <span>Đã lưu</span>
              </Badge>
            )}
            <Button variant="outline" size="sm" asChild>
              <Link href={`/student/results/${attemptId}`}>
                <IconAward data-icon="inline-start" aria-hidden />
                <span>Xem kết quả</span>
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main
        ref={containerRef}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6"
      >
        <div className="flex flex-col gap-6 rounded-xl border border-border bg-surface p-4 shadow-[var(--elevation-card)] sm:p-6">
          <LessonStepper
            steps={steps}
            currentStep={currentStep}
            completedSteps={completedSteps}
            onSelectStep={onSelectStep}
          />

          <div className="min-w-0">{children}</div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div>
              {prevStep ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onSelectStep(prevStep)}
                >
                  <IconChevronLeft data-icon="inline-start" aria-hidden />
                  <span>Bước trước: {LESSON_STEP_LABEL[prevStep]}</span>
                </Button>
              ) : (
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/student/results/${attemptId}`}>
                    <IconChevronLeft data-icon="inline-start" aria-hidden />
                    <span>Về kết quả bài làm</span>
                  </Link>
                </Button>
              )}
            </div>

            <div>
              {nextStep ? (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => onSelectStep(nextStep)}
                >
                  <span>Bước tiếp: {LESSON_STEP_LABEL[nextStep]}</span>
                  <IconChevronRight data-icon="inline-end" aria-hidden />
                </Button>
              ) : (
                <Button variant="default" size="sm" asChild>
                  <Link href={`/student/results/${attemptId}`}>
                    <span>Hoàn thành &amp; xem kết quả</span>
                    <IconChevronRight data-icon="inline-end" aria-hidden />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
