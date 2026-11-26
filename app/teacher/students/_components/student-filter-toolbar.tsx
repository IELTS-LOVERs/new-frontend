"use client"

import { IconAlertTriangle, IconSearch } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { AccountTier, UserStatus } from "@/lib/api/types"

export interface StudentFilterToolbarProps {
  searchInput: string
  onSearchInputChange: (value: string) => void
  statusFilter: "all" | UserStatus
  onStatusFilterChange: (value: "all" | UserStatus) => void
  pendingCount: number
  tierFilter: "all" | AccountTier
  onTierFilterChange: (value: "all" | AccountTier) => void
  unassignedOnly: boolean
  onToggleUnassigned: () => void
  hasFilters: boolean
  onClearFilters: () => void
}

export function StudentFilterToolbar({
  searchInput,
  onSearchInputChange,
  statusFilter,
  onStatusFilterChange,
  pendingCount,
  tierFilter,
  onTierFilterChange,
  unassignedOnly,
  onToggleUnassigned,
  hasFilters,
  onClearFilters,
}: StudentFilterToolbarProps) {
  const statusTabs: Array<{
    value: "all" | UserStatus
    label: string
    badge?: number
  }> = [
    { value: "all", label: "Tất cả" },
    { value: "pending", label: "Chờ duyệt", badge: pendingCount },
    { value: "active", label: "Hoạt động" },
    { value: "suspended", label: "Đã khoá" },
    { value: "rejected", label: "Từ chối" },
  ]

  return (
    <Card className="border-border">
      <CardContent className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative w-full sm:max-w-xs">
          <IconSearch
            size={15}
            className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={searchInput}
            onChange={(event) => onSearchInputChange(event.target.value)}
            placeholder="Tìm theo tên hoặc email..."
            className="h-9 pl-9 text-sm"
          />
        </div>

        <div className="flex flex-wrap rounded-full border border-border p-0.5">
          {statusTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => onStatusFilterChange(tab.value)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                statusFilter === tab.value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.2 text-[10px] font-bold",
                    statusFilter === tab.value
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-[var(--warning-bg)] text-[var(--warning)]"
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {ENABLE_PREMIUM_TIERS && (
          <Select
            value={tierFilter}
            onValueChange={(v) => onTierFilterChange(v as "all" | AccountTier)}
          >
            <SelectTrigger size="sm" className="w-36">
              <SelectValue placeholder="Tất cả gói" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả gói</SelectItem>
              <SelectItem value="free">Gói Free</SelectItem>
              <SelectItem value="premium">Gói Premium</SelectItem>
            </SelectContent>
          </Select>
        )}

        <button
          type="button"
          onClick={onToggleUnassigned}
          className={cn(
            "flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
            unassignedOnly
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:text-foreground"
          )}
          aria-pressed={unassignedOnly}
        >
          <IconAlertTriangle size={13} />
          Chưa vào lớp
        </button>

        {hasFilters && (
          <Button variant="ghost" size="sm" className="text-xs" onClick={onClearFilters}>
            Xoá bộ lọc
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
