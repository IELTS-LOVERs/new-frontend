import * as React from "react"
import type { TablerIcon } from "@tabler/icons-react"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { cn } from "@/lib/utils"

interface EmptyStateProps {
  icon: TablerIcon
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <Empty
      className={cn(
        "border border-dashed border-border bg-surface/60 px-6 py-12",
        className
      )}
    >
      <EmptyHeader>
        <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
          <Icon stroke={1.75} />
        </EmptyMedia>
        <EmptyTitle className="font-heading text-base font-semibold text-foreground">
          {title}
        </EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  )
}
