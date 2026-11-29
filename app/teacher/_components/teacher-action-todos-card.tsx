"use client"

import Link from "next/link"
import { CircleCheck, type KubaiIconComponent } from "kubai-icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

export type TeacherTodoPriority = "urgent" | "high" | "normal" | "low"

export interface TeacherTodoItem {
  key: string
  icon: KubaiIconComponent
  iconColor?: string
  label: string
  href: string
  actionLabel: string
  priority?: TeacherTodoPriority
  category?: string
}

export interface TeacherActionTodosCardProps {
  todos: TeacherTodoItem[]
}

const PRIORITY_ICON_CLASSES: Record<TeacherTodoPriority, string> = {
  urgent: "bg-[var(--danger-bg)]/70",
  high: "bg-[var(--pending-bg)]/70",
  normal: "bg-[var(--info-bg)]/70",
  low: "bg-bg-subtle",
}

const PRIORITY_ICON_COLORS: Record<TeacherTodoPriority, string> = {
  urgent: "#DC2626",
  high: "#D97706",
  normal: "#2563EB",
  low: "#64748B",
}

export function TeacherActionTodosCard({ todos }: TeacherActionTodosCardProps) {
  return (
    <Card padding="none" className="h-fit overflow-hidden lg:sticky lg:top-4">
      <CardHeader className="mb-0 border-b border-border px-5 py-4">
        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
          <CardTitle>Cần xử lý</CardTitle>
          <CardDescription className="text-xs">
            Ưu tiên theo mức độ cần hành động
          </CardDescription>
        </div>
        {todos.length > 0 && (
          <CardAction>
            <Badge
              variant="neutral"
              className="border-transparent font-sans font-semibold tabular-nums"
            >
              {todos.length}
            </Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="p-0">
        {todos.length === 0 ? (
          <div className="flex items-center gap-2.5 px-5 py-6 text-xs text-muted-foreground">
            <CircleCheck
              size={20}
              variant="soft"
              color="#059669"
              className="shrink-0"
              aria-hidden
            />
            <span>Mọi việc đã hoàn tất.</span>
          </div>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {todos.map((todo) => {
              const Icon = todo.icon
              const priority = todo.priority ?? "normal"
              const iconColor = todo.iconColor ?? PRIORITY_ICON_COLORS[priority]
              return (
                <li
                  key={todo.key}
                  data-kubai-trigger
                  className="group flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-item-hover"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-md",
                        PRIORITY_ICON_CLASSES[priority]
                      )}
                    >
                      <Icon
                        size={20}
                        variant="soft"
                        color={iconColor}
                        trigger="parent"
                        aria-hidden
                      />
                    </div>
                    <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                      {todo.category && (
                        <span className="text-[11px] leading-none font-medium text-muted-foreground">
                          {todo.category}
                        </span>
                      )}
                      <span className="text-[13px] leading-snug font-medium text-foreground">
                        {todo.label}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="h-7 shrink-0 border-border bg-surface px-2.5 text-xs font-medium text-muted-foreground transition-colors group-hover:border-primary/30 group-hover:bg-primary-soft group-hover:text-primary"
                  >
                    <Link href={todo.href}>{todo.actionLabel}</Link>
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
