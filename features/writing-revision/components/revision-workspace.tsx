"use client"

import * as React from "react"
import {
  IconCheck,
  IconDeviceFloppy,
  IconEdit,
  IconEye,
  IconHighlight,
  IconSend,
  IconX,
} from "@tabler/icons-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { WritingRevision } from "@/lib/api/types"
import { cn } from "@/lib/utils"
import {
  useWritingRevisionController,
  type WritingRevisionController,
} from "../hooks/use-revision-controller"
import { LazyRevisionEditor } from "./lazy-revision-editor"
import { SuggestionSidebar } from "./suggestion-sidebar"

export interface RevisionWorkspaceProps {
  attemptId: string
  task: 1 | 2
  role: "teacher" | "student"
  initialRevision?: WritingRevision | null
  fallbackStudentContent?: string
  readOnly?: boolean
  readOnlyReason?: string
  onRevisionUpdated?: (revision: WritingRevision) => void
  controller?: WritingRevisionController
  className?: string
}

function RevisionWorkspaceView({
  ctrl,
  readOnlyReason,
  className,
}: {
  ctrl: WritingRevisionController
  readOnlyReason?: string
  className?: string
}) {
  const {
    task,
    role,
    readOnly,
    author,
    mode,
    setMode,
    viewMode,
    setViewMode,
    focusedSid,
    setFocusedSid,
    resolvingSid,
    conflictOpen,
    setConflictOpen,
    docJson,
    suggestions,
    version,
    publishedToStudent,
    isDirty,
    isSaving,
    fallbackText,
    saveRevision,
    handleDocChange,
    handleResolve,
    handleBulkResolve,
    handleUpdateComment,
    handleTogglePublish,
    handleReloadAfterConflict,
  } = ctrl

  const pendingCount = suggestions.filter((s) => s.status === "pending").length

  return (
    <div
      data-testid={`revision-workspace-task-${task}`}
      className={cn("flex flex-col gap-3", className)}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-bg-subtle/60 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          {role === "teacher" && (
            <ToggleGroup
              type="single"
              value={mode}
              onValueChange={(v) => {
                if (v === "suggest" || v === "edit") setMode(v)
              }}
              aria-label="Chế độ sửa bài"
              className="rounded-md border border-border bg-surface p-0.5"
            >
              <ToggleGroupItem
                value="suggest"
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                <IconHighlight className="size-3.5" aria-hidden />
                Chế độ Đề xuất
              </ToggleGroupItem>
              <ToggleGroupItem
                value="edit"
                size="sm"
                className="h-7 gap-1.5 px-2.5 text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                <IconEdit className="size-3.5" aria-hidden />
                Chế độ Chỉnh sửa
              </ToggleGroupItem>
            </ToggleGroup>
          )}

          <ToggleGroup
            type="single"
            value={viewMode}
            onValueChange={(v) => {
              if (v === "markup" || v === "original" || v === "final") {
                setViewMode(v)
              }
            }}
            aria-label="Chế độ hiển thị bài sửa"
            className="rounded-md border border-border bg-surface p-0.5"
          >
            <ToggleGroupItem value="markup" size="sm" className="h-7 gap-1 px-2 text-xs">
              <IconEye className="size-3.5" aria-hidden />
              Đánh dấu sửa
            </ToggleGroupItem>
            <ToggleGroupItem value="original" size="sm" className="h-7 px-2 text-xs">
              Bản gốc
            </ToggleGroupItem>
            <ToggleGroupItem value="final" size="sm" className="h-7 px-2 text-xs">
              Bản đã sửa
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {role === "teacher" && pendingCount > 0 && !readOnly && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving}
                onClick={() => void handleBulkResolve("accept")}
                className="h-7 gap-1 px-2 text-xs"
              >
                <IconCheck className="size-3.5" aria-hidden />
                Chấp nhận tất cả
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving}
                onClick={() => void handleBulkResolve("reject")}
                className="h-7 gap-1 px-2 text-xs"
              >
                <IconX className="size-3.5" aria-hidden />
                Từ chối tất cả
              </Button>
            </>
          )}

          {role === "teacher" && (
            <>
              <Badge
                variant={isDirty ? "warning" : "neutral"}
                className="h-6 px-2 text-[11px] tabular-nums"
              >
                {isSaving
                  ? "Đang lưu..."
                  : isDirty
                    ? "Chưa lưu"
                    : version > 0
                      ? `Đã lưu · v${version}`
                      : "Chưa chỉnh sửa"}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={readOnly || isSaving}
                onClick={() => void saveRevision()}
                className="h-7 gap-1 px-2.5 text-xs"
              >
                <IconDeviceFloppy className="size-3.5" aria-hidden />
                Lưu bài sửa
              </Button>
              <Button
                type="button"
                variant={publishedToStudent ? "secondary" : "default"}
                size="sm"
                disabled={readOnly || isSaving}
                onClick={() => void handleTogglePublish()}
                className="h-7 gap-1 px-2.5 text-xs"
              >
                <IconSend className="size-3.5" aria-hidden />
                {publishedToStudent ? "Đã gửi học viên" : "Gửi bài sửa"}
              </Button>
            </>
          )}
        </div>
      </div>

      {readOnly && readOnlyReason && (
        <p className="rounded-md border border-[var(--warning-border)] bg-[var(--warning-bg)]/50 px-3 py-2 text-xs text-foreground">
          {readOnlyReason}
        </p>
      )}

      {/* Editor + Sidebar */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <LazyRevisionEditor
            docJson={docJson}
            suggestions={suggestions}
            mode={mode}
            viewMode={viewMode}
            editable={role === "teacher" && !readOnly}
            author={author}
            focusedSid={focusedSid}
            fallbackText={fallbackText}
            onFocusSid={setFocusedSid}
            onDocChange={handleDocChange}
          />
        </div>
        <div className="xl:col-span-5">
          <SuggestionSidebar
            docJson={docJson}
            suggestions={suggestions}
            role={role}
            readOnly={readOnly}
            focusedSid={focusedSid}
            resolvingSid={resolvingSid}
            onFocusSid={setFocusedSid}
            onAccept={(sid) => void handleResolve(sid, "accept")}
            onReject={(sid) => void handleResolve(sid, "reject")}
            onReopen={
              role === "teacher"
                ? (sid) => void handleResolve(sid, "reopen")
                : undefined
            }
            onUpdateComment={
              role === "teacher" ? handleUpdateComment : undefined
            }
          />
        </div>
      </div>

      <AlertDialog open={conflictOpen} onOpenChange={setConflictOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Bài sửa vừa được cập nhật bởi người khác
            </AlertDialogTitle>
            <AlertDialogDescription>
              Phiên bản bài sửa trên máy chủ đã thay đổi. Vui lòng tải lại bản mới nhất trước khi tiếp tục chỉnh sửa.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => void handleReloadAfterConflict()}>
              Tải lại bản mới nhất
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function RevisionWorkspaceWithController({
  attemptId,
  task,
  role,
  initialRevision,
  fallbackStudentContent,
  readOnly,
  readOnlyReason,
  onRevisionUpdated,
  className,
}: Omit<RevisionWorkspaceProps, "controller">) {
  const ctrl = useWritingRevisionController({
    attemptId,
    task,
    role,
    initialRevision,
    fallbackStudentContent,
    readOnly,
    onRevisionUpdated,
  })
  return (
    <RevisionWorkspaceView
      ctrl={ctrl}
      readOnlyReason={readOnlyReason}
      className={className}
    />
  )
}

export function RevisionWorkspace({
  controller,
  readOnlyReason,
  className,
  ...rest
}: RevisionWorkspaceProps) {
  if (controller) {
    return (
      <RevisionWorkspaceView
        ctrl={controller}
        readOnlyReason={readOnlyReason}
        className={className}
      />
    )
  }
  return (
    <RevisionWorkspaceWithController
      {...rest}
      readOnlyReason={readOnlyReason}
      className={className}
    />
  )
}
