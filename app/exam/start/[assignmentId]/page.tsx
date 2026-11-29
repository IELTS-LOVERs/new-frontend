"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { BrandLogo } from "@/components/layout/brand-logo"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ExamLobbyBody } from "@/features/exam-engine/components/exam-lobby-body"
import { useAssignmentLobby } from "@/features/exam-engine/hooks/use-exam-lobby"
import {
  IconAlertTriangle,
  IconChevronLeft,
  IconRefresh,
} from "@tabler/icons-react"

export default function ExamLobbyPage() {
  const params = useParams<{ assignmentId: string }>()
  return <AssignmentLobbyShell assignmentId={params.assignmentId} />
}

function AssignmentLobbyShell({ assignmentId }: { assignmentId: string }) {
  const lobby = useAssignmentLobby({ assignmentId })

  if (lobby.isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
        <div className="flex w-full max-w-3xl flex-col gap-5">
          <Skeleton className="h-8 w-64 rounded-md" />
          <Skeleton className="h-96 w-full rounded-lg" />
        </div>
      </div>
    )
  }

  if (
    lobby.errorMessage ||
    !lobby.exam ||
    !lobby.assignment ||
    !lobby.sectionSummary ||
    !lobby.statusFlags
  ) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
        <Card className="w-full max-w-md border-destructive/40">
          <CardContent className="flex flex-col items-center gap-3 text-center">
            <IconAlertTriangle className="size-8 text-destructive" aria-hidden />
            <h1 className="font-heading text-base font-semibold text-foreground">
              Không thể mở phòng chờ thi
            </h1>
            <p className="text-xs text-muted-foreground">
              {lobby.errorMessage ?? "Không có dữ liệu đề thi."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {lobby.canRetry && (
                <Button variant="default" size="sm" onClick={lobby.retryLoad}>
                  <IconRefresh data-icon="inline-start" aria-hidden />
                  <span>Thử lại</span>
                </Button>
              )}
              <Button variant="outline" size="sm" asChild>
                <Link href="/student/exams">Về danh sách đề thi</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 sm:p-6">
      <div className="flex w-full max-w-3xl flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <BrandLogo href="/student" />
          <Button variant="ghost" size="sm" asChild>
            <Link href="/student/exams">
              <IconChevronLeft data-icon="inline-start" aria-hidden />
              <span>Thoát ra danh sách đề thi</span>
            </Link>
          </Button>
        </div>

        <Card padding="none" className="overflow-hidden">
          <ExamLobbyBody
            variant="page"
            mode="assignment"
            exam={lobby.exam}
            sectionSummary={lobby.sectionSummary}
            soundCheck={lobby.soundCheck}
            isPending={lobby.isPending}
            onStart={() => void lobby.handleStart()}
            backHref="/student/exams"
            backLabel="Về danh sách đề thi"
            assignmentState={{
              assignment: lobby.assignment,
              result: lobby.result,
              isLoadingResult: lobby.isLoadingResult,
              isResultError: lobby.isResultError,
              onRetryResult: lobby.onRetryResult,
              statusFlags: lobby.statusFlags,
              hasAgreedRules: lobby.hasAgreedRules,
              onAgreedRulesChange: lobby.setHasAgreedRules,
            }}
          />
        </Card>
      </div>
    </div>
  )
}
