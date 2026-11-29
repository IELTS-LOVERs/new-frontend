import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-3.5",
  {
    variants: {
      variant: {
        default:
          "border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info)]",
        neutral:
          "border-[var(--neutral-border)] bg-[var(--neutral-bg)] text-[var(--neutral)]",
        success:
          "border-transparent bg-status-success-muted text-status-success-foreground",
        pending:
          "border-transparent bg-status-warning-muted text-status-warning-foreground",
        overdue:
          "border-transparent bg-status-error-muted text-status-error-foreground",
        warning:
          "border-transparent bg-status-warning-muted text-status-warning-foreground",
        destructive:
          "border-transparent bg-status-error-muted text-status-error-foreground",
        info:
          "border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info)]",
        categoryBlue: "border-transparent bg-cat-blue text-cat-blue-foreground",
        categoryCyan: "border-transparent bg-cat-cyan text-cat-cyan-foreground",
        categoryGray: "border-transparent bg-cat-gray text-cat-gray-foreground",
        categoryGreen: "border-transparent bg-cat-green text-cat-green-foreground",
        categoryOrange: "border-transparent bg-cat-orange text-cat-orange-foreground",
        categoryPink: "border-transparent bg-cat-pink text-cat-pink-foreground",
        categoryPurple: "border-transparent bg-cat-purple text-cat-purple-foreground",
        categoryRed: "border-transparent bg-cat-red text-cat-red-foreground",
        categoryTeal: "border-transparent bg-cat-teal text-cat-teal-foreground",
        categoryYellow: "border-transparent bg-cat-yellow text-cat-yellow-foreground",
        outline:
          "border-border-strong bg-surface text-foreground",
        secondary:
          "border-border bg-secondary text-secondary-foreground",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

export interface BadgeProps
  extends React.ComponentProps<"span">,
    VariantProps<typeof badgeVariants> {
  asChild?: boolean
  withDot?: boolean
}

function Badge({
  className,
  variant = "neutral",
  asChild = false,
  withDot = false,
  children,
  ...props
}: BadgeProps) {
  const Comp = asChild ? Slot.Root : "span"
  const dotClass = variant === "success"
    ? "bg-status-success"
    : variant === "pending" || variant === "warning"
      ? "bg-status-warning"
      : variant === "overdue" || variant === "destructive"
        ? "bg-status-error"
        : "bg-current"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    >
      {withDot && (
        <span className={cn("size-1.5 shrink-0 rounded-full", dotClass)} aria-hidden />
      )}
      {asChild ? <Slot.Slottable>{children}</Slot.Slottable> : children}
    </Comp>
  )
}

export { Badge, badgeVariants }
