"use client"

import * as React from "react"
import Link from "next/link"
import { IconChevronRight, IconPlus, IconSchool } from "@tabler/icons-react"
import { JoinClassDialog } from "@/components/shared/join-class-dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { ClassSummary } from "@/lib/api/types"

interface ProfileClassesCardProps {
  classes: ClassSummary[]
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  onRetry: () => void
}

export function ProfileClassesCard({
  classes,
  isLoading,
  isError,
  errorMessage,
  onRetry,
}: ProfileClassesCardProps) {
  return (
    <Card padding="default">
      <CardHeader className="border-b border-border pb-3">
        <div className="flex flex-col gap-1">
          <CardTitle>Lớp của tôi</CardTitle>
          <CardDescription className="tabular-nums">
            {classes.length} lớp đang tham gia
          </CardDescription>
        </div>
        <CardAction>
          <JoinClassDialog
            trigger={
              <Button variant="outline" size="sm">
                <IconPlus data-icon="inline-start" aria-hidden />
                <span>Tham gia</span>
              </Button>
            }
            title="Tham gia lớp học"
            description="Nhập mã lớp 6 ký tự do giáo viên cung cấp."
          />
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-2">
        {isLoading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-full rounded-lg" />
          </div>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertDescription className="flex flex-col gap-2.5">
              <span>{errorMessage ?? "Không tải được danh sách lớp."}</span>
              <div>
                <Button variant="outline" size="sm" onClick={onRetry}>
                  Thử lại
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        ) : classes.length === 0 ? (
          <p className="py-3 text-center text-xs text-muted-foreground">
            Bạn chưa tham gia lớp học nào.
          </p>
        ) : (
          classes.map((c) => (
            <Link
              key={c.id}
              href={`/student/classes/${c.id}`}
              className="group flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/40 hover:bg-item-hover"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                <IconSchool className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                  {c.name}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {c.studentsCount} học sinh
                </p>
              </div>
              <Badge variant="outline" className="rounded-md font-mono text-[11px] tabular-nums">
                {c.code}
              </Badge>
              <IconChevronRight
                className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  )
}
