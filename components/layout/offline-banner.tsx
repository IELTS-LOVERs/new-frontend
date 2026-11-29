"use client"

import * as React from "react"
import { IconWifiOff } from "@tabler/icons-react"

export function OfflineBanner() {
  const [offline, setOffline] = React.useState(false)

  React.useEffect(() => {
    const update = () => setOffline(!navigator.onLine)
    update()
    window.addEventListener("online", update)
    window.addEventListener("offline", update)
    return () => {
      window.removeEventListener("online", update)
      window.removeEventListener("offline", update)
    }
  }, [])

  if (!offline) return null

  return (
    <div className="flex items-center justify-center gap-2 bg-destructive px-4 py-2 text-xs font-medium text-destructive-foreground">
      <IconWifiOff className="size-3.5 shrink-0" aria-hidden />
      Mất kết nối mạng. Dữ liệu đang được lưu an toàn trên máy và sẽ đồng bộ khi có mạng trở lại.
    </div>
  )
}
