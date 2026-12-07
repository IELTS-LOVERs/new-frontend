"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { dbFSToMeterLevel } from "../lib/vad"

export interface WaveformMeterProps {
  analyser: AnalyserNode | null
  active?: boolean
  currentDbFS?: number
  className?: string
  height?: number
}

export function WaveformMeter({
  analyser,
  active = false,
  currentDbFS = -100,
  className,
  height = 56,
}: WaveformMeterProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const level = dbFSToMeterLevel(currentDbFS)

  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let rafId = 0
    const dataArray = analyser ? new Uint8Array(analyser.frequencyBinCount) : null

    const draw = () => {
      const width = canvas.width
      const h = canvas.height
      ctx.clearRect(0, 0, width, h)

      const bars = 36
      const gap = 3
      const barWidth = Math.max(2, (width - gap * (bars - 1)) / bars)
      const primaryColor =
        getComputedStyle(canvas).getPropertyValue("--primary").trim() || "#1749b8"
      const mutedColor =
        getComputedStyle(canvas).getPropertyValue("--border-strong").trim() || "#7e8898"

      if (analyser && dataArray && active) {
        analyser.getByteFrequencyData(dataArray)
        const step = Math.max(1, Math.floor(dataArray.length / bars))
        for (let i = 0; i < bars; i += 1) {
          const v = dataArray[i * step] / 255
          const barH = Math.max(4, v * (h - 8))
          const x = i * (barWidth + gap)
          const y = (h - barH) / 2
          ctx.fillStyle = v > 0.08 ? primaryColor : mutedColor
          ctx.beginPath()
          ctx.roundRect?.(x, y, barWidth, barH, 2)
          if (!ctx.roundRect) ctx.rect(x, y, barWidth, barH)
          ctx.fill()
        }
        rafId = requestAnimationFrame(draw)
      } else {
        for (let i = 0; i < bars; i += 1) {
          const barH = active ? Math.max(4, level * (h - 10) * (0.6 + (i % 3) * 0.2)) : 4
          const x = i * (barWidth + gap)
          const y = (h - barH) / 2
          ctx.fillStyle = active && level > 0.1 ? primaryColor : mutedColor
          ctx.fillRect(x, y, barWidth, barH)
        }
      }
    }

    draw()
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [analyser, active, level])

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <canvas
        ref={canvasRef}
        width={360}
        height={height}
        aria-label="Biểu đồ mức âm thanh micro"
        className="h-14 w-full rounded-lg border border-border bg-bg-subtle/60"
      />
      <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
        <span>{active ? "Đang thu tín hiệu micro" : "Chưa bật micro"}</span>
        <span>
          Mức hiện tại: {currentDbFS > -99 ? `${Math.round(currentDbFS)} dBFS` : "—"}
        </span>
      </div>
    </div>
  )
}
