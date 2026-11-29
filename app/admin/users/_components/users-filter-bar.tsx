"use client"

import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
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
import { cn } from "@/lib/utils"
import { IconSearch, IconX } from "@tabler/icons-react"
import { ROLE_LABEL, STATUS_LABEL } from "../user-helpers"

export type QuickUserTab = "all" | "pending" | "student" | "teacher" | "suspended"

export interface UsersFilterBarProps {
  query: string
  onQueryChange: (value: string) => void
  onQueryClear?: () => void
  role: string
  onRoleChange: (value: string) => void
  status: string
  onStatusChange: (value: string) => void
  onQuickTabChange: (tab: QuickUserTab) => void
  onClearFilters?: () => void
  pendingCount: number
}

function resolveActiveQuickTab(role: string, status: string): QuickUserTab | "" {
  if (role === "all" && status === "all") return "all"
  if (role === "all" && status === "pending") return "pending"
  if (role === "student" && status === "all") return "student"
  if (role === "teacher" && status === "all") return "teacher"
  if (role === "all" && status === "suspended") return "suspended"
  return ""
}

export function UsersFilterBar({
  query,
  onQueryChange,
  onQueryClear,
  role,
  onRoleChange,
  status,
  onStatusChange,
  onQuickTabChange,
  onClearFilters,
  pendingCount,
}: UsersFilterBarProps) {
  const activeTab = resolveActiveQuickTab(role, status)
  const hasFilters = Boolean(query.trim()) || role !== "all" || status !== "all"

  const quickTabs: Array<{ value: QuickUserTab; label: string; badge?: number }> = [
    { value: "all", label: "Tất cả" },
    { value: "pending", label: "Chờ duyệt", badge: pendingCount },
    { value: "student", label: "Học sinh" },
    { value: "teacher", label: "Giáo viên" },
    { value: "suspended", label: "Tạm khóa" },
  ]

  return (
    <div
      data-testid="users-filter-bar"
      className="flex flex-wrap items-center gap-2"
    >
      <InputGroup className="w-full sm:max-w-xs">
        <InputGroupAddon align="inline-start">
          <IconSearch aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Tìm theo tên hoặc email..."
          aria-label="Tìm theo tên hoặc email"
          className="text-sm"
        />
        {query.length > 0 && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label="Xoá từ khoá tìm kiếm"
              onClick={() => (onQueryClear ? onQueryClear() : onQueryChange(""))}
            >
              <IconX aria-hidden />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>

      <div className="scrollbar-clean w-full max-w-full overflow-x-auto pb-0.5 sm:w-auto sm:overflow-visible sm:pb-0">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={0}
          value={activeTab}
          onValueChange={(val) => {
            if (val) onQuickTabChange(val as QuickUserTab)
          }}
          aria-label="Lọc nhanh người dùng"
        >
          {quickTabs.map((tab, idx) => (
            <ToggleGroupItem
              key={tab.value}
              value={tab.value}
              data-testid={`users-filter-tab-${tab.value}`}
              className={cn(
                "gap-1 px-2 text-[11px] font-medium sm:gap-1.5 sm:px-3 sm:text-xs",
                idx === 0 && "rounded-l-md",
                idx === quickTabs.length - 1 && "rounded-r-md"
              )}
            >
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span
                  className={cn(
                    "rounded-sm px-1 py-0.5 font-mono text-[10px] leading-none font-semibold tabular-nums",
                    activeTab === tab.value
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
      </div>

      <Select value={role} onValueChange={onRoleChange}>
        <SelectTrigger size="sm" className="w-36" aria-label="Lọc theo vai trò">
          <SelectValue placeholder="Vai trò" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="all">Mọi vai trò</SelectItem>
            <SelectItem value="student">{ROLE_LABEL.student}</SelectItem>
            <SelectItem value="teacher">{ROLE_LABEL.teacher}</SelectItem>
            <SelectItem value="admin">{ROLE_LABEL.admin}</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select value={status} onValueChange={onStatusChange}>
        <SelectTrigger size="sm" className="w-40" aria-label="Lọc theo trạng thái">
          <SelectValue placeholder="Trạng thái" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="all">Mọi trạng thái</SelectItem>
            <SelectItem value="pending">{STATUS_LABEL.pending}</SelectItem>
            <SelectItem value="active">{STATUS_LABEL.active}</SelectItem>
            <SelectItem value="inactive">{STATUS_LABEL.inactive}</SelectItem>
            <SelectItem value="suspended">{STATUS_LABEL.suspended}</SelectItem>
            <SelectItem value="rejected">{STATUS_LABEL.rejected}</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>

      {hasFilters && onClearFilters && (
        <Button type="button" variant="ghost" size="sm" onClick={onClearFilters}>
          Xoá bộ lọc
        </Button>
      )}
    </div>
  )
}
