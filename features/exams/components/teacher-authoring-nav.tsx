"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconBook,
  IconChevronRight,
  IconDatabase,
  IconFileText,
  IconFolders,
  type TablerIcon,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type TeacherAuthoringSection = "exams" | "practices" | "collections"

export interface TeacherAuthoringNavProps {
  activeSection: TeacherAuthoringSection
  /** Optional active workflow step (1..5) to highlight when used on a specific stage */
  activeStep?: 1 | 2 | 3 | 4 | 5
  /** Show the 5-step Authoring Workflow bar below the workspace switcher (default: true) */
  showWorkflow?: boolean
  className?: string
}

interface AuthoringSectionItem {
  id: TeacherAuthoringSection
  label: string
  description: string
  href: string
  icon: TablerIcon
}

const AUTHORING_SECTIONS: AuthoringSectionItem[] = [
  {
    id: "exams",
    label: "Kho đề thi",
    description: "Thi thử & giao bài",
    href: "/teacher/exams",
    icon: IconFileText,
  },
  {
    id: "practices",
    label: "Bài luyện tập",
    description: "Luyện tự do theo kỹ năng",
    href: "/teacher/practices",
    icon: IconBook,
  },
  {
    id: "collections",
    label: "Bộ đề",
    description: "Cấu trúc cây bộ đề",
    href: "/teacher/collections",
    icon: IconFolders,
  },
]

interface WorkflowStepItem {
  step: 1 | 2 | 3 | 4 | 5
  label: string
  href: string
}

function getWorkflowSteps(
  activeSection: TeacherAuthoringSection
): WorkflowStepItem[] {
  const isPractices = activeSection === "practices"
  return [
    {
      step: 1,
      label: "Ngân hàng câu hỏi",
      href: "/teacher/questions",
    },
    {
      step: 2,
      label: "Tạo đề / Luyện tập",
      href: isPractices ? "/teacher/exams/new?kind=practice" : "/teacher/exams/new",
    },
    {
      step: 3,
      label: "Xem trước",
      href: isPractices ? "/teacher/practices?status=draft" : "/teacher/exams?status=draft",
    },
    {
      step: 4,
      label: "Xuất bản",
      href: isPractices
        ? "/teacher/practices?status=published"
        : "/teacher/exams?status=published",
    },
    activeSection === "exams"
      ? {
          step: 5,
          label: "Giao bài",
          href: "/teacher/assignments?action=assign",
        }
      : {
          step: 5,
          label: "Xếp vào Bộ đề",
          href: "/teacher/collections",
        },
  ]
}

export function TeacherAuthoringNav({
  activeSection,
  activeStep,
  showWorkflow = true,
  className,
}: TeacherAuthoringNavProps) {
  const workflowSteps = React.useMemo(
    () => getWorkflowSteps(activeSection),
    [activeSection]
  )

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-none",
        className
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav
          aria-label="Phân hệ biên soạn học liệu"
          className="flex flex-wrap items-center gap-2"
        >
          {AUTHORING_SECTIONS.map((section) => {
            const isActive = activeSection === section.id
            const Icon = section.icon
            return (
              <Link
                key={section.id}
                href={section.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-xs transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "bg-muted/60 text-foreground hover:bg-muted"
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="flex flex-col leading-tight">
                  <span>{section.label}</span>
                  <span
                    className={cn(
                      "text-[11px] font-normal",
                      isActive ? "text-primary-foreground/85" : "text-muted-foreground"
                    )}
                  >
                    {section.description}
                  </span>
                </span>
              </Link>
            )
          })}
        </nav>

        <Button variant="outline" size="sm" asChild className="w-fit">
          <Link href="/teacher/questions">
            <IconDatabase data-icon="inline-start" aria-hidden />
            <span>Ngân hàng câu hỏi</span>
          </Link>
        </Button>
      </div>

      {showWorkflow && (
        <ol
          aria-label="Quy trình biên soạn học liệu"
          className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5 text-xs"
        >
          {workflowSteps.map((item, idx) => {
            const isStepActive = activeStep === item.step
            return (
              <React.Fragment key={item.step}>
                {idx > 0 && (
                  <li aria-hidden className="flex items-center text-muted-foreground">
                    <IconChevronRight className="size-3.5" />
                  </li>
                )}
                <li>
                  <Link
                    href={item.href}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-muted",
                      isStepActive
                        ? "bg-primary/10 text-primary font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex size-4 items-center justify-center rounded-sm font-mono text-[11px] tabular-nums",
                        isStepActive
                          ? "bg-primary text-primary-foreground font-semibold"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {item.step}
                    </span>
                    <span>{item.label}</span>
                  </Link>
                </li>
              </React.Fragment>
            )
          })}
        </ol>
      )}
    </div>
  )
}
