"use client"

import * as React from "react"
import {
  SIDEBAR_COLLAPSED_STORAGE_KEY,
  useSidebarStore,
} from "@/stores/sidebar.store"

export function useSidebarCollapse(isMobile = false) {
  const { isCollapsed, toggleSidebar, setCollapsed } = useSidebarStore()

  // Trên mobile sheet luôn ở chế độ mở rộng
  const collapsed = !isMobile && isCollapsed

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY)
      if (saved !== null) {
        const parsed: unknown = JSON.parse(saved)
        if (typeof parsed === "boolean") {
          setCollapsed(parsed)
        }
      }
    } catch (err) {
      console.warn("Không thể đọc trạng thái thu gọn thanh điều hướng", err)
    }
  }, [setCollapsed])

  return { collapsed, toggleSidebar }
}
