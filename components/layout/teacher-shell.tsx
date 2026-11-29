"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { WorkspaceShell } from "@/components/layout/workspace-header"

const TEACHER_STUDIO_PATTERN = /^\/teacher\/(exams\/[^/]+\/edit|grading\/[^/]+)(\/|$)/

export function isTeacherStudioPath(pathname: string): boolean {
  return TEACHER_STUDIO_PATTERN.test(pathname)
}

export function TeacherShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isStudio = isTeacherStudioPath(pathname)

  return (
    <WorkspaceShell role="teacher" hideChrome={isStudio}>
      {children}
    </WorkspaceShell>
  )
}
