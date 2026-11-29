import Link from "next/link"
import Image from "next/image"
import { cn } from "@/lib/utils"

interface BrandLogoProps {
  className?: string
  href?: string
  compact?: boolean
  size?: "sm" | "md" | "lg"
}

export function BrandLogo({
  className,
  href = "/",
  compact = false,
  size = "md",
}: BrandLogoProps) {
  const sizeConfig = {
    sm: {
      gap: "gap-2",
      icon: "h-6",
      text: "text-[15px] tracking-[-0.025em]",
    },
    md: {
      gap: "gap-2.5",
      icon: "h-7",
      text: "text-base tracking-[-0.025em]",
    },
    lg: {
      gap: "gap-3",
      icon: "h-9",
      text: "text-lg tracking-[-0.03em]",
    },
  }[size]

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center rounded-sm transition-opacity hover:opacity-85 select-none",
        !compact && sizeConfig.gap,
        className
      )}
    >
      <Image
        src="/logo.png"
        alt="IELTS LOVERs"
        width={50}
        height={34}
        className={cn(sizeConfig.icon, "w-auto shrink-0 object-contain")}
        priority
      />

      {!compact && (
        <span
          className={cn(
            "truncate whitespace-nowrap font-sans font-semibold leading-none text-foreground",
            sizeConfig.text
          )}
        >
          IELTS LOVERs
        </span>
      )}
    </Link>
  )
}
