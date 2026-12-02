"use client"

import * as React from "react"
import { useExamSessionStore } from "@/stores/exam-session.store"

/**
 * Timer đếm ngược: dùng deadlineMono (performance.now-based) đồng bộ từ server.
 * Cập nhật mỗi 250ms; khi resync từ server, lệch > 2s sẽ nhảy về giá trị server.
 */
export function useExamTimer(onExpire?: () => void) {
  const deadlineMono = useExamSessionStore((s) => s.deadlineMono)
  const isUnlimitedTime = useExamSessionStore((s) => s.isUnlimitedTime)
  const startedAtMs = useExamSessionStore((s) => s.startedAtMs)
  const phase = useExamSessionStore((s) => s.phase)
  const [secondsLeft, setSecondsLeft] = React.useState<number>(0)
  const [elapsedSeconds, setElapsedSeconds] = React.useState<number>(0)
  const expiredRef = React.useRef(false)
  const onExpireRef = React.useRef(onExpire)

  React.useEffect(() => {
    onExpireRef.current = onExpire
  }, [onExpire])

  React.useEffect(() => {
    if (isUnlimitedTime) {
      expiredRef.current = false
      const anchor = startedAtMs ?? Date.now()
      const tickElapsed = () => {
        setElapsedSeconds(Math.max(0, Math.floor((Date.now() - anchor) / 1000)))
      }
      tickElapsed()
      const id = setInterval(tickElapsed, 1000)
      return () => clearInterval(id)
    }

    if (deadlineMono === null) return
    expiredRef.current = false

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadlineMono - performance.now()) / 1000))
      setSecondsLeft(remaining)
      if (remaining === 0 && !expiredRef.current) {
        expiredRef.current = true
        onExpireRef.current?.()
      }
    }

    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [deadlineMono, isUnlimitedTime, startedAtMs])

  return {
    secondsLeft,
    elapsedSeconds,
    isUnlimitedTime,
    isActive: phase === "active",
  }
}
