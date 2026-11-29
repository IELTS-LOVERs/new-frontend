"use client"

import * as React from "react"
import { IconCheck, IconX } from "@tabler/icons-react"
import { cn } from "@/lib/utils"

function toRgb(color: string, backdrop = "#ffffff"): number[] | null {
  if (typeof document === "undefined") return null
  if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent)) {
    return null
  }
  const canvas = document.createElement("canvas")
  canvas.width = 1
  canvas.height = 1
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context) return null
  context.fillStyle = backdrop
  context.fillRect(0, 0, 1, 1)
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data
  return [r, g, b]
}

function toHex(rgb: number[]): string {
  return `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase()
}

function luminance([r, g, b]: number[]): number {
  const [R, G, B] = [r, g, b].map((value) => {
    const channel = value / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * R + 0.7152 * G + 0.0722 * B
}

function contrastRatio(a: number[], b: number[]): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

export function ColorPair({
  name,
  background,
  foreground,
  className,
}: {
  name: string
  background: string
  foreground: string
  className?: string
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [info, setInfo] = React.useState<{ ratio: number; bg: string } | null>(null)

  React.useEffect(() => {
    const element = ref.current
    if (!element) return

    const measure = () => {
      const style = getComputedStyle(element)
      const page = getComputedStyle(document.body).backgroundColor
      const bg = toRgb(style.backgroundColor, page || "#ffffff")
      if (!bg) return
      const fg = toRgb(style.color, toHex(bg))
      if (fg) {
        setInfo({ ratio: contrastRatio(bg, fg), bg: toHex(bg) })
      }
    }

    measure()
    const observer = new MutationObserver(measure)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] })
    return () => observer.disconnect()
  }, [])

  const level = !info
    ? ""
    : info.ratio >= 7
      ? "AAA"
      : info.ratio >= 4.5
        ? "AA"
        : info.ratio >= 3
          ? "AA Large"
          : "Fail"

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]",
        className
      )}
    >
      <div
        ref={ref}
        style={{
          backgroundColor: `var(--${background})`,
          color: `var(--${foreground})`,
        }}
        className="flex h-20 items-end justify-between border-b border-border p-3.5"
      >
        <span className="font-serif text-2xl font-medium leading-none">Aa</span>
        {info && (
          <span className="rounded-md border border-current/25 px-2 py-0.5 font-mono text-xs font-medium tabular-nums">
            {info.ratio.toFixed(2)} {level}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-0.5 bg-surface p-3">
        <span className="text-xs font-semibold text-foreground">{name}</span>
        <span className="font-mono text-xs text-muted-foreground">
          --{background} / --{foreground}
        </span>
        {info && (
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {info.bg}
          </span>
        )}
      </div>
    </div>
  )
}

export function DoDontPair({
  rule,
  doTitle = "Nên",
  dontTitle = "Tránh",
  doContent,
  dontContent,
}: {
  rule: string
  doTitle?: string
  dontTitle?: string
  doContent: React.ReactNode
  dontContent: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-[var(--elevation-card)]">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="flex flex-col gap-2.5 rounded-md border border-[var(--success-border)] bg-background p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--success)]">
            <IconCheck className="size-4" aria-hidden />
            <span>{doTitle}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">{doContent}</div>
        </div>

        <div className="flex flex-col gap-2.5 rounded-md border border-[var(--error-border)] bg-background p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
            <IconX className="size-4" aria-hidden />
            <span>{dontTitle}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">{dontContent}</div>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{rule}</p>
    </div>
  )
}
