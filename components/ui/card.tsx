import * as React from "react"
import { cn } from "@/lib/utils"

type CardPadding = "default" | "compact" | "none"

function Card({
  className,
  padding,
  isFlushList = false,
  ...props
}: React.ComponentProps<"section"> & {
  padding?: CardPadding
  /** @deprecated Prefer `padding="none"` or `padding="compact"` */
  isFlushList?: boolean
}) {
  const paddingClass =
    padding === "none"
      ? "p-0"
      : padding === "compact"
        ? "p-3.5"
        : padding === "default"
          ? "p-4"
          : isFlushList
            ? "py-4"
            : "p-4"

  return (
    <section
      data-slot="card"
      className={cn(
        "flex min-w-0 flex-col rounded-lg border border-border bg-surface text-card-foreground shadow-[var(--elevation-card)]",
        paddingClass,
        className
      )}
      {...props}
    />
  )
}

function CardHeader({
  className,
  hasAction = false,
  ...props
}: React.ComponentProps<"header"> & {
  /** @deprecated Automatic via `has-[>[data-slot=card-action]]` */
  hasAction?: boolean
}) {
  return (
    <header
      data-slot="card-header"
      className={cn(
        "mb-3 flex flex-col gap-1 has-[>[data-slot=card-action]]:grid has-[>[data-slot=card-action]]:grid-cols-[minmax(0,1fr)_auto] has-[>[data-slot=card-action]]:items-start has-[>[data-slot=card-action]]:gap-x-3 has-[>[data-slot=card-action]]:gap-y-1 [&>[data-slot=card-action]]:col-start-2 [&>[data-slot=card-action]]:row-span-2 [&>[data-slot=card-action]]:row-start-1 [&>[data-slot=card-action]]:self-start",
        hasAction && "min-h-10",
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2
      data-slot="card-title"
      className={cn("font-heading text-base font-semibold text-foreground leading-tight", className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="card-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn("shrink-0", className)}
      {...props}
    />
  )
}

function CardContent({
  className,
  isFlushList = false,
  ...props
}: React.ComponentProps<"div"> & {
  /** @deprecated Pass layout classes directly */
  isFlushList?: boolean
}) {
  return (
    <div
      data-slot="card-content"
      className={cn("min-h-0 min-w-0 flex-1", isFlushList && "px-2", className)}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<"footer">) {
  return (
    <footer
      data-slot="card-footer"
      className={cn("mt-4 flex items-center justify-end gap-2 border-t border-border pt-3", className)}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
