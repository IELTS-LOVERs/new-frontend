"use client"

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
import { IconSearch, IconX } from "@tabler/icons-react"
import { ROLE_LABEL, STATUS_LABEL } from "../user-helpers"

export interface UsersFilterBarProps {
  query: string
  onQueryChange: (value: string) => void
  onQueryClear?: () => void
  role: string
  onRoleChange: (value: string) => void
  status: string
  onStatusChange: (value: string) => void
  pendingCount: number
}

export function UsersFilterBar({
  query,
  onQueryChange,
  onQueryClear,
  role,
  onRoleChange,
  status,
  onStatusChange,
  pendingCount,
}: UsersFilterBarProps) {
  const statusOptions = [
    { value: "all", label: "Tất cả" },
    { value: "pending", label: STATUS_LABEL.pending, badge: pendingCount },
    { value: "active", label: STATUS_LABEL.active },
    { value: "inactive", label: STATUS_LABEL.inactive },
    { value: "suspended", label: STATUS_LABEL.suspended },
    { value: "rejected", label: STATUS_LABEL.rejected },
  ]

  return (
    <Card className="border-border shadow-xs">
      <CardContent className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative w-full sm:max-w-xs">
          <IconSearch
            size={15}
            aria-hidden
            className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Tìm theo tên hoặc email..."
            aria-label="Tìm theo tên hoặc email"
            className={cn("h-9 pl-9 text-sm", query.length > 0 && "pr-8")}
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => (onQueryClear ? onQueryClear() : onQueryChange(""))}
              aria-label="Xoá từ khoá tìm kiếm"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
            >
              <IconX size={14} aria-hidden />
            </button>
          )}
        </div>
        <Select value={role} onValueChange={onRoleChange}>
          <SelectTrigger size="sm" className="w-40" aria-label="Lọc theo vai trò">
            <SelectValue placeholder="Vai trò" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Mọi vai trò</SelectItem>
            <SelectItem value="student">{ROLE_LABEL.student}</SelectItem>
            <SelectItem value="teacher">{ROLE_LABEL.teacher}</SelectItem>
            <SelectItem value="admin">{ROLE_LABEL.admin}</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex flex-wrap rounded-full border border-border p-0.5">
          {statusOptions.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => onStatusChange(s.value)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                status === s.value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{s.label}</span>
              {s.badge !== undefined && s.badge > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[10px] font-bold tabular-nums",
                    status === s.value
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-[var(--warning-bg)] text-[var(--warning)]"
                  )}
                >
                  {s.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
