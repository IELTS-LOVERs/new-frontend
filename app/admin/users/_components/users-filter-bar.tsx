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
import { IconSearch } from "@tabler/icons-react"

export interface UsersFilterBarProps {
  query: string
  onQueryChange: (value: string) => void
  role: string
  onRoleChange: (value: string) => void
  status: string
  onStatusChange: (value: string) => void
  pendingCount: number
}

export function UsersFilterBar({
  query,
  onQueryChange,
  role,
  onRoleChange,
  status,
  onStatusChange,
  pendingCount,
}: UsersFilterBarProps) {
  const statusOptions = [
    { value: "all", label: "Tất cả" },
    { value: "pending", label: "Chờ duyệt", badge: pendingCount },
    { value: "active", label: "Hoạt động" },
    { value: "suspended", label: "Bị khoá" },
    { value: "rejected", label: "Từ chối" },
  ]

  return (
    <Card className="border-border shadow-xs">
      <CardContent className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative w-full sm:max-w-xs">
          <IconSearch
            size={15}
            className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Tìm theo tên hoặc email..."
            className="h-9 pl-9 text-sm"
          />
        </div>
        <Select value={role} onValueChange={onRoleChange}>
          <SelectTrigger size="sm" className="w-40">
            <SelectValue placeholder="Vai trò" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Mọi vai trò</SelectItem>
            <SelectItem value="student">Học sinh</SelectItem>
            <SelectItem value="teacher">Giáo viên</SelectItem>
            <SelectItem value="admin">Quản trị</SelectItem>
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
                    "rounded-full px-1.5 text-[10px] font-bold",
                    status === s.value
                      ? "bg-white/20 text-white"
                      : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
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
