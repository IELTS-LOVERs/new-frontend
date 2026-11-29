"use client"

import { IconMoon, IconSun } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

export interface SettingsAppearanceCardProps {
  theme?: string
  onSelectTheme: (theme: string) => void
}

const THEME_OPTIONS = [
  { value: "light", label: "Sáng", icon: IconSun },
  { value: "dark", label: "Tối", icon: IconMoon },
] as const

export function SettingsAppearanceCard({
  theme,
  onSelectTheme,
}: SettingsAppearanceCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Giao diện</CardTitle>
        <CardDescription className="text-xs">
          Chọn chế độ sáng hoặc tối cho không gian làm việc.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon
            const isSelected = theme === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSelectTheme(opt.value)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-lg border p-4 transition-colors",
                  isSelected
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border bg-surface text-muted-foreground hover:bg-item-hover hover:text-foreground"
                )}
              >
                <Icon size={20} aria-hidden />
                <span className="text-xs font-medium">{opt.label}</span>
                {isSelected && (
                  <Badge variant="default" className="text-[10px]">
                    Đang dùng
                  </Badge>
                )}
              </button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
