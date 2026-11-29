import type { KubaiIconComponent } from "kubai-icons-react"

interface SidebarNavIconProps {
  item: {
    icon: KubaiIconComponent
    lineIcon: KubaiIconComponent
    iconColor: string
  }
  active: boolean
}

export function SidebarNavIcon({ item, active }: SidebarNavIconProps) {
  const { icon: ActiveIcon, lineIcon: LineIcon, iconColor } = item

  return active ? (
    <ActiveIcon
      aria-hidden
      size={18}
      variant="soft"
      color={iconColor}
      trigger="parent"
      className="shrink-0"
    />
  ) : (
    <LineIcon
      aria-hidden
      size={17}
      strokeWidth={1.75}
      className="shrink-0 text-muted-foreground transition-colors group-hover:text-foreground"
    />
  )
}
