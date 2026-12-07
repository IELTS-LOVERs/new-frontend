"use client"

import { IconAlertTriangle, IconCalendarEvent, IconSearch } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { AccountTier, UserStatus } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { cn } from "@/lib/utils"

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
  examSoonOnly?: boolean
  upcomingExamCount?: number
  onToggleExamSoon?: () => void
  hasFilters: boolean
  onClearFilters: () => void
  readOnly?: boolean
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
  examSoonOnly = false,
  upcomingExamCount = 0,
  onToggleExamSoon,
  hasFilters,
  onClearFilters,
  readOnly = false,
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
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3">
      <InputGroup className="w-full sm:max-w-xs">
        <InputGroupAddon align="inline-start">
          <IconSearch size={15} className="text-muted-foreground" aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          value={searchInput}
          onChange={(event) => onSearchInputChange(event.target.value)}
          placeholder="Tìm theo tên hoặc email..."
          className="text-sm"
        />
      </InputGroup>

      {!readOnly && (
        <>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            spacing={0}
            value={statusFilter}
            onValueChange={(val) => {
              if (val) onStatusFilterChange(val as "all" | UserStatus)
            }}
            className="flex-wrap"
            aria-label="Lọc trạng thái học viên"
          >
            {statusTabs.map((tab, idx) => (
              <ToggleGroupItem
                key={tab.value}
                value={tab.value}
                className={cn(
                  "gap-1.5 px-3 text-xs font-medium",
                  idx === 0 && "rounded-l-md",
                  idx === statusTabs.length - 1 && "rounded-r-md"
                )}
              >
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={cn(
                      "rounded-sm px-1 py-0.5 font-mono text-[10px] leading-none font-semibold tabular-nums",
                      statusFilter === tab.value
                        ? "bg-primary text-primary-foreground"
                        : "bg-[var(--warning-bg)] text-[var(--warning)]"
                    )}
                  >
                    {tab.badge}
                  </span>
                )}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          {ENABLE_PREMIUM_TIERS && (
            <Select
              value={tierFilter}
              onValueChange={(v) => onTierFilterChange(v as "all" | AccountTier)}
            >
              <SelectTrigger size="sm" className="w-44">
                <SelectValue placeholder="Tất cả tài khoản" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">Tất cả tài khoản</SelectItem>
                  <SelectItem value="free">Tài khoản Cơ bản</SelectItem>
                  <SelectItem value="premium">Tài khoản Nâng cao</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleUnassigned}
            aria-pressed={unassignedOnly}
            className={cn(
              "text-xs font-medium",
              unassignedOnly &&
                "border-primary/40 bg-primary-soft text-primary hover:bg-primary-soft/80"
            )}
          >
            <IconAlertTriangle data-icon="inline-start" aria-hidden />
            <span>Chưa vào lớp</span>
          </Button>
        </>
      )}

      {onToggleExamSoon && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onToggleExamSoon}
          aria-pressed={examSoonOnly}
          className={cn(
            "gap-1.5 text-xs font-medium",
            examSoonOnly &&
              "border-[var(--status-error)]/40 bg-[var(--status-error-muted)] text-[var(--status-error-foreground)]"
          )}
        >
          <IconCalendarEvent data-icon="inline-start" aria-hidden />
          <span>Sắp thi (≤ 2 tháng)</span>
          {upcomingExamCount > 0 && (
            <span className="rounded-sm bg-surface/80 px-1 py-0.5 font-mono text-[10px] leading-none font-semibold text-foreground tabular-nums">
              {upcomingExamCount}
            </span>
          )}
        </Button>
      )}

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={onClearFilters}>
          Xoá bộ lọc
        </Button>
      )}
    </div>
  )
}
