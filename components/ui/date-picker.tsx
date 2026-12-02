"use client"

import * as React from "react"
import { IconCalendar, IconX } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export interface DatePickerProps {
  id?: string
  value?: string
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel?: string
  disabled?: boolean
  size?: "default" | "compact"
  className?: string
}

const ISO_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/

function parsePlainDateValue(value?: string): Date | undefined {
  if (!value) return undefined
  const match = ISO_PREFIX_RE.exec(value.trim())
  if (!match) return undefined
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return undefined
  return new Date(year, month - 1, day)
}

function toIsoDateValue(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function formatDisplayDate(value?: string): string | null {
  if (!value) return null
  const match = ISO_PREFIX_RE.exec(value.trim())
  if (!match) return null
  return `${match[3]}/${match[2]}/${match[1]}`
}

export function DatePicker({
  id,
  value = "",
  onChange,
  placeholder = "Chọn ngày",
  ariaLabel,
  disabled = false,
  size = "default",
  className,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const selectedDate = React.useMemo(() => parsePlainDateValue(value), [value])
  const display = React.useMemo(() => formatDisplayDate(value), [value])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-label={ariaLabel}
          className={cn(
            "justify-start gap-1.5 bg-surface font-mono font-normal tabular-nums",
            size === "compact" ? "h-7 w-[112px] px-2 text-[11px]" : "h-9 w-full px-3 text-xs",
            !display && "font-sans text-muted-foreground",
            className
          )}
        >
          <IconCalendar
            size={size === "compact" ? 12 : 14}
            className="shrink-0 text-muted-foreground"
            aria-hidden
          />
          <span className="truncate">{display ?? placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selectedDate}
          defaultMonth={selectedDate}
          captionLayout="dropdown"
          startMonth={new Date(2020, 0)}
          endMonth={new Date(2035, 11)}
          onSelect={(date) => {
            if (!date) return
            onChange(toIsoDateValue(date))
            setOpen(false)
          }}
        />
        <div className="flex items-center justify-between border-t border-border px-3 py-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => {
              onChange("")
              setOpen(false)
            }}
          >
            <IconX size={12} aria-hidden />
            <span>Xoá ngày</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs font-medium text-primary"
            onClick={() => {
              onChange(toIsoDateValue(new Date()))
              setOpen(false)
            }}
          >
            Hôm nay
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
