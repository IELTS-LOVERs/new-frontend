"use client"

import * as React from "react"
import { IconCircleCheck } from "@tabler/icons-react"
import {
  LESSON_STEP_LABEL,
  type LessonStepKey,
} from "@/features/lesson-flow/lib/lesson-steps"
import { cn } from "@/lib/utils"

export interface LessonStepperProps {
  steps: LessonStepKey[]
  currentStep: LessonStepKey
  completedSteps: LessonStepKey[]
  onSelectStep: (step: LessonStepKey) => void
}

export function LessonStepper({
  steps,
  currentStep,
  completedSteps,
  onSelectStep,
}: LessonStepperProps) {
  const currentIndex = Math.max(0, steps.indexOf(currentStep))

  return (
    <nav
      aria-label="Tiến trình bài học"
      className="flex flex-col gap-3 border-b border-border pb-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold text-primary tabular-nums">
          Bước {currentIndex + 1}/{steps.length} ·{" "}
          <span className="font-sans text-foreground">
            {LESSON_STEP_LABEL[currentStep]}
          </span>
        </span>
      </div>

      <ol className="flex flex-wrap items-center gap-2">
        {steps.map((step, idx) => {
          const isPreOrAttempt = step === "pre_vocabulary" || step === "attempt"
          const isCurrent = step === currentStep
          const isDone = isPreOrAttempt || completedSteps.includes(step)
          const isClickable = !isPreOrAttempt

          return (
            <li key={step}>
              <button
                type="button"
                disabled={!isClickable}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => {
                  if (isClickable) onSelectStep(step)
                }}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  isCurrent
                    ? "border-primary bg-primary-soft text-primary font-semibold"
                    : isDone
                      ? "border-border bg-bg-subtle text-foreground hover:bg-item-hover"
                      : "border-border bg-surface text-muted-foreground hover:bg-item-hover hover:text-foreground",
                  !isClickable && "cursor-default opacity-80"
                )}
              >
                {isDone && !isCurrent ? (
                  <IconCircleCheck
                    size={14}
                    className="text-[var(--status-success)]"
                    aria-hidden
                  />
                ) : (
                  <span className="font-mono text-[11px] tabular-nums">
                    {idx + 1}.
                  </span>
                )}
                <span>{LESSON_STEP_LABEL[step]}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
