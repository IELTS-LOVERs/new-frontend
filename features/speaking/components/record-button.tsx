"use client"

import { IconMicrophone, IconPlayerStop } from "@tabler/icons-react"
import { cn } from "@/lib/utils"

export interface RecordButtonProps {
  isRecording: boolean
  disabled?: boolean
  onToggle: () => void
  className?: string
  label?: string
}

export function RecordButton({
  isRecording,
  disabled = false,
  onToggle,
  className,
  label,
}: RecordButtonProps) {
  const defaultLabel = isRecording ? "Dừng ghi âm" : "Bắt đầu ghi âm"

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      aria-label={label ?? defaultLabel}
      aria-pressed={isRecording}
      className={cn(
        "group inline-flex min-h-16 min-w-16 items-center justify-center gap-2.5 rounded-full px-6 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        isRecording
          ? "bg-[var(--status-error)] text-white shadow-md hover:opacity-90"
          : "bg-[var(--brand-accent)] text-[var(--brand-accent-foreground)] shadow-sm hover:opacity-95",
        className
      )}
    >
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-full bg-white/20",
          isRecording && "animate-pulse"
        )}
      >
        {isRecording ? (
          <IconPlayerStop size={18} aria-hidden />
        ) : (
          <IconMicrophone size={18} aria-hidden />
        )}
      </span>
      <span>{label ?? defaultLabel}</span>
    </button>
  )
}
