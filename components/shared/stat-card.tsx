import * as React from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import type { TablerIcon } from "@tabler/icons-react"

interface StatCardProps {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon?: TablerIcon
  accent?: boolean
  className?: string
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = false,
  className,
}: StatCardProps) {
  return (
    <Card
      padding="compact"
      className={cn(
        "border-border bg-card transition-colors",
        className
      )}
    >
      <CardContent className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
          <span className="truncate">{label}</span>
          {Icon && (
            <Icon
              size={15}
              className={accent ? "shrink-0 text-primary" : "shrink-0 text-muted-foreground/80"}
            />
          )}
        </div>
        <div
          data-slot="stat-value"
          className={cn(
            "font-sans text-2xl leading-tight font-semibold tracking-[-0.03em] tabular-nums",
            accent ? "text-primary" : "text-foreground"
          )}
        >
          {value}
        </div>
        {hint && (
          <p className="text-xs leading-tight text-muted-foreground">
            {hint}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
