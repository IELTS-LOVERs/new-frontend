"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { initials } from "@/lib/format"

export interface UserAvatarProps {
  fullName?: string | null
  avatarUrl?: string | null
  size?: "xs" | "sm" | "md" | "lg" | "xl"
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps["size"]>, string> = {
  xs: "size-6 text-[10px] rounded-md",
  sm: "size-8 text-xs rounded-lg",
  md: "size-10 text-sm rounded-xl",
  lg: "size-12 text-base rounded-xl",
  xl: "size-16 text-xl rounded-lg",
}

export function UserAvatar({
  fullName,
  avatarUrl,
  size = "sm",
  className,
}: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null)

  const showImg = Boolean(avatarUrl && failedUrl !== avatarUrl)
  const label = fullName?.trim() ? initials(fullName) : "U"

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-primary/10 font-heading font-bold text-primary ring-1 ring-border/80 select-none",
        SIZE_CLASSES[size],
        className
      )}
    >
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl!}
          alt={fullName || "Ảnh đại diện"}
          onError={() => setFailedUrl(avatarUrl ?? null)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{label}</span>
      )}
    </div>
  )
}
