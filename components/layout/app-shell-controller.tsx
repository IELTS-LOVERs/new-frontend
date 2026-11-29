"use client"

import * as React from "react"
import { CommandPalette } from "@/components/layout/command-palette"
import { OfflineBanner } from "@/components/layout/offline-banner"
import { ResumeBanner } from "@/components/layout/resume-banner"
import { useSidebarStore } from "@/stores/sidebar.store"

export type AppShellRole = "student" | "teacher" | "admin"

interface AppShellControllerProps {
  role: AppShellRole
}

function isTypingElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  )
}

export function AppShellController({ role }: AppShellControllerProps) {
  const toggleSidebar = useSidebarStore((s) => s.toggleSidebar)
  const commandPaletteOpen = useSidebarStore((s) => s.commandPaletteOpen)
  const setCommandPaletteOpen = useSidebarStore((s) => s.setCommandPaletteOpen)
  const toggleCommandPalette = useSidebarStore((s) => s.toggleCommandPalette)

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return
      const key = event.key.toLowerCase()

      if (key === "k") {
        event.preventDefault()
        toggleCommandPalette()
        return
      }

      if (key === "b" && !isTypingElement(event.target)) {
        event.preventDefault()
        toggleSidebar()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [toggleCommandPalette, toggleSidebar])

  return (
    <>
      <OfflineBanner />
      {role === "student" && <ResumeBanner />}
      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
        isTeacher={role === "teacher"}
      />
    </>
  )
}
