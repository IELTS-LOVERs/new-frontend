"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { AppShellController, type AppShellRole } from "@/components/layout/app-shell-controller"
import { MobileTopBar, WorkspaceHeaderBar } from "@/components/layout/workspace-header"

interface AppHeaderProps {
  title?: string
  subtitle?: string
  children?: React.ReactNode
}

/**
 * Legacy compatibility header wrapper.
 * Role layouts now use `WorkspaceShell` (`TeacherShell` for `/teacher`) directly.
 */
export function AppHeader({ title, children }: AppHeaderProps) {
  const pathname = usePathname()
  const role: AppShellRole = pathname.startsWith("/admin")
    ? "admin"
    : pathname.startsWith("/teacher")
      ? "teacher"
      : "student"

  return (
    <>
      <MobileTopBar role={role} title={title} />
      {title && (
        <WorkspaceHeaderBar
          title={title}
          actions={children}
          className="hidden lg:flex"
        />
      )}
      <AppShellController role={role} />
    </>
  )
}
