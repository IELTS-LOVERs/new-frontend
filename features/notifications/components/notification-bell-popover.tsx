"use client"

import * as React from "react"
import Link from "next/link"
import { QueryClientContext } from "@tanstack/react-query"
import { IconBell, IconCheck, IconRefresh } from "@tabler/icons-react"
import { Bell } from "kubai-icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "@/hooks/use-notifications"
import { formatApiError } from "@/lib/api/error-messages"
import type { InAppNotification } from "@/lib/api/types/notifications"
import { formatDateShort } from "@/lib/format"
import { sanitizeNotificationPath } from "@/lib/redirect-utils"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth.store"

export function NotificationBellPopover({ className }: { className?: string }) {
  const queryClient = React.useContext(QueryClientContext)
  const accessToken = useAuthStore((s) => s.accessToken)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  if (!queryClient || !accessToken || !isAuthenticated) {
    return null
  }

  return <NotificationBellPopoverInner className={className} />
}

function NotificationBellPopoverInner({ className }: { className?: string }) {
  const [open, setOpen] = React.useState(false)

  const notificationsQuery = useNotificationsQuery({ limit: 20 }, true)
  const markReadMutation = useMarkNotificationReadMutation()
  const markAllReadMutation = useMarkAllNotificationsReadMutation()

  const items = notificationsQuery.data?.items ?? []
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0

  const handleSelectItem = async (item: InAppNotification) => {
    setOpen(false)
    if (!item.isRead) {
      try {
        await markReadMutation.mutateAsync(item.id)
      } catch {
        // Bỏ qua lỗi đánh dấu đọc để không chặn điều hướng
      }
    }
  }

  const ariaLabel =
    unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : "Thông báo"

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={ariaLabel}
          className={cn(
            "relative text-muted-foreground hover:text-foreground",
            className
          )}
        >
          <IconBell size={18} aria-hidden />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--brand-accent)] px-1 font-sans text-[10px] font-bold leading-none text-white tabular-nums"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-80 gap-0 overflow-hidden p-0 sm:w-96"
      >
        <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <h2 className="font-heading text-sm font-semibold text-foreground">
              Thông báo
            </h2>
            {unreadCount > 0 && (
              <Badge variant="pending" className="font-mono text-[10px] tabular-nums">
                {unreadCount} mới
              </Badge>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={markAllReadMutation.isPending}
              onClick={() => void markAllReadMutation.mutateAsync()}
              className="h-7 gap-1 px-2 text-[11px] font-medium text-primary hover:text-primary"
            >
              <IconCheck size={13} aria-hidden />
              <span>Đánh dấu đã đọc tất cả</span>
            </Button>
          )}
        </div>

        <ScrollArea className="max-h-96">
          {notificationsQuery.isLoading ? (
            <div className="flex flex-col gap-2 p-3">
              <Skeleton className="h-14 w-full rounded-md" />
              <Skeleton className="h-14 w-full rounded-md" />
              <Skeleton className="h-14 w-full rounded-md" />
            </div>
          ) : notificationsQuery.isError ? (
            <div className="flex flex-col items-center gap-2.5 p-5 text-center">
              <p className="text-xs text-muted-foreground">
                {formatApiError(
                  notificationsQuery.error,
                  "Không tải được thông báo."
                )}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void notificationsQuery.refetch()}
              >
                <IconRefresh data-icon="inline-start" aria-hidden />
                <span>Thử lại</span>
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="p-4">
              <Empty className="border-0 p-4">
                <EmptyHeader>
                  <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
                    <Bell aria-hidden />
                  </EmptyMedia>
                  <EmptyTitle className="text-xs font-semibold">
                    Chưa có thông báo mới
                  </EmptyTitle>
                  <EmptyDescription className="text-[11px]">
                    Kết quả chấm bài, kích hoạt gói PRO hoặc bài tập mới sẽ hiển thị tại đây.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {items.map((item) => {
                const safeTarget = sanitizeNotificationPath(item.linkUrl)
                const itemClassName = cn(
                  "flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-surface-hover",
                  !item.isRead && "bg-primary-soft/35"
                )
                const content = (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-1.5 size-2 shrink-0 rounded-full",
                        item.isRead ? "bg-transparent" : "bg-primary"
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p
                          className={cn(
                            "truncate text-xs text-foreground",
                            !item.isRead ? "font-semibold" : "font-medium"
                          )}
                        >
                          {item.title}
                        </p>
                        <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                          {formatDateShort(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                        {item.body}
                      </p>
                    </div>
                  </>
                )

                return safeTarget ? (
                  <Link
                    key={item.id}
                    href={safeTarget}
                    onClick={() => void handleSelectItem(item)}
                    className={itemClassName}
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleSelectItem(item)}
                    className={itemClassName}
                  >
                    {content}
                  </button>
                )
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
