import * as React from "react"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 md:h-9 w-full min-w-0 rounded-md border border-border-strong bg-surface px-3 text-base md:text-sm text-foreground placeholder:text-muted-foreground transition-colors outline-hidden focus:border-focus focus:ring-2 focus:ring-focus disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:focus:ring-2 aria-invalid:focus:ring-destructive/15",
        className
      )}
      {...props}
    />
  )
}

export { Input }
