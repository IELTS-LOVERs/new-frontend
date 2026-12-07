"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  IconAlertCircle,
  IconArrowRight,
  IconCheck,
  IconFileExport,
  IconLayoutSidebar,
  IconLoader2,
  IconRefresh,
  IconTrash,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { TooltipProvider } from "@/components/ui/tooltip"
import { RICH_EDITOR_ENABLED } from "@/features/rich-text/feature-flag"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import {
  commitExamImportApi,
  deleteExamImportApi,
  patchExamImportDraftApi,
  retryExamImportApi,
} from "@/lib/api/exam-imports"
import { formatApiError } from "@/lib/api/error-messages"
import type { ExamImportDetail, ExamImportWarning } from "@/lib/api/types"
import { QUESTION_GROUP_TYPE_LABEL, SKILL_LABEL } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  computeDraftQuestionNumbering,
  mergeServerDraftWithClientIds,
  toEditableImportDraft,
  toImportDraftPayload,
  type EditableImportDraft,
} from "../lib/draft-adapter"
import {
  IMPORT_SKILL_BADGE_VARIANT,
  countGroupWarnings,
  countSectionWarnings,
  getGroupWarnings,
  parseWarningPath,
} from "../lib/import-warnings"
import { ImportGroupCard } from "./import-group-card"
import { ImportJobStatus, ImportJobStatusSkeleton } from "./import-job-status"
import { ImportWarningsPanel } from "./import-warnings-panel"

const MAX_ATTEMPTS = 3
const AUTOSAVE_DEBOUNCE_MS = 1500

export interface ImportPreviewLayoutProps {
  job: ExamImportDetail
  onJobUpdated?: () => void
}

export function ImportPreviewSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <ImportJobStatusSkeleton />
      <div className="flex h-12 items-center justify-between rounded-xl border border-border bg-surface px-4">
        <Skeleton className="h-7 w-64" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-32" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[288px_1fr]">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-[520px] rounded-xl" />
      </div>
    </div>
  )
}

export function ImportPreviewLayout({ job, onJobUpdated }: ImportPreviewLayoutProps) {
  const router = useRouter()
  const richEditorEnabled =
    RICH_EDITOR_ENABLED && process.env.NEXT_PUBLIC_RICH_EDITOR !== "false"

  const [draft, setDraft] = React.useState<EditableImportDraft | null>(() =>
    job.draft ? toEditableImportDraft(job.draft) : null
  )
  const [warnings, setWarnings] = React.useState<ExamImportWarning[]>(
    () => job.warnings ?? []
  )
  const [activeSectionIndex, setActiveSectionIndex] = React.useState(0)
  const [highlightedGroupKey, setHighlightedGroupKey] = React.useState<string | null>(
    null
  )
  const [mobileTreeOpen, setMobileTreeOpen] = React.useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false)
  const [isDirty, setIsDirty] = React.useState(false)
  const [saveState, setSaveState] = React.useState<
    "idle" | "saving" | "saved" | "error"
  >("idle")
  const [isCommitting, setIsCommitting] = React.useState(false)
  const [isRetrying, setIsRetrying] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)

  const dirtyRef = React.useRef(false)
  const latestDraftRef = React.useRef<EditableImportDraft | null>(draft)
  const lastJobIdRef = React.useRef(job.id)
  const lastJobStatusRef = React.useRef(job.status)

  React.useEffect(() => {
    latestDraftRef.current = draft
  }, [draft])

  React.useEffect(() => {
    dirtyRef.current = isDirty
  }, [isDirty])

  // Hydrate when job id changes or job transitions into "ready" from polling
  React.useEffect(() => {
    const jobChanged = lastJobIdRef.current !== job.id
    const transitionedToReady =
      lastJobStatusRef.current !== "ready" && job.status === "ready"
    lastJobIdRef.current = job.id
    lastJobStatusRef.current = job.status

    if (jobChanged || transitionedToReady || (!dirtyRef.current && job.draft)) {
      if (job.draft) {
        setDraft((prev) =>
          prev && !jobChanged
            ? mergeServerDraftWithClientIds(prev, job.draft!)
            : toEditableImportDraft(job.draft!)
        )
      } else {
        setDraft(null)
      }
      setWarnings(job.warnings ?? [])
      if (jobChanged) {
        setActiveSectionIndex(0)
        setIsDirty(false)
        setSaveState("idle")
      }
    }
  }, [job])

  // Unsaved changes guard on tab close/navigation
  React.useEffect(() => {
    if (!isDirty) return
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ""
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [isDirty])

  const persistDraftNow = React.useCallback(
    async (targetDraft: EditableImportDraft): Promise<boolean> => {
      setSaveState("saving")
      try {
        const payload = toImportDraftPayload(targetDraft)
        const res = await patchExamImportDraftApi(job.id, payload)
        setDraft((prev) =>
          prev
            ? mergeServerDraftWithClientIds(prev, res.draft)
            : toEditableImportDraft(res.draft)
        )
        setWarnings(res.warnings)
        setIsDirty(false)
        setSaveState("saved")
        return true
      } catch (err) {
        setSaveState("error")
        toast.error(formatApiError(err, "Không thể lưu thay đổi bản nháp."))
        return false
      }
    },
    [job.id]
  )

  // Debounced autosave 1.5s
  React.useEffect(() => {
    if (!isDirty || !draft || job.status !== "ready") return
    const timer = setTimeout(() => {
      void persistDraftNow(draft)
    }, AUTOSAVE_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [draft, isDirty, job.status, persistDraftNow])

  const updateDraft = React.useCallback(
    (updater: (prev: EditableImportDraft) => EditableImportDraft) => {
      setDraft((prev) => {
        if (!prev) return prev
        return updater(prev)
      })
      setIsDirty(true)
      setSaveState("idle")
    },
    []
  )

  const numbering = React.useMemo(
    () => computeDraftQuestionNumbering(draft),
    [draft]
  )

  const handleSelectTarget = React.useCallback(
    (sectionIndex: number, groupIndex?: number) => {
      setActiveSectionIndex(sectionIndex)
      setMobileTreeOpen(false)
      if (groupIndex !== undefined) {
        const key = `${sectionIndex}-${groupIndex}`
        setHighlightedGroupKey(key)
        setTimeout(() => {
          const el = document.getElementById(`import-group-${key}`)
          el?.scrollIntoView({ behavior: "smooth", block: "start" })
          el?.focus({ preventScroll: true })
        }, 50)
      } else {
        setHighlightedGroupKey(null)
      }
    },
    []
  )

  const handleSelectWarning = React.useCallback(
    (warning: ExamImportWarning) => {
      const target = parseWarningPath(warning.path)
      if (target.sectionIndex !== undefined) {
        handleSelectTarget(target.sectionIndex, target.groupIndex)
      }
    },
    [handleSelectTarget]
  )

  const handleCommit = async () => {
    if (!draft) return
    setIsCommitting(true)
    try {
      if (isDirty) {
        const saved = await persistDraftNow(draft)
        if (!saved) {
          setIsCommitting(false)
          return
        }
      }
      const res = await commitExamImportApi(job.id, draft.title)
      setIsDirty(false)
      toast.success("Đã tạo đề nháp thành công")
      router.push(`/teacher/exams/${res.examId}/edit`)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tạo đề nháp."))
    } finally {
      setIsCommitting(false)
    }
  }

  const handleRetry = async () => {
    setIsRetrying(true)
    try {
      await retryExamImportApi(job.id)
      toast.success("Đã đưa lượt nhập đề vào hàng đợi phân tích lại")
      onJobUpdated?.()
    } catch (err) {
      toast.error(formatApiError(err, "Không thể phân tích lại lượt nhập đề."))
    } finally {
      setIsRetrying(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await deleteExamImportApi(job.id)
      setIsDirty(false)
      toast.success("Đã xóa lượt nhập đề")
      router.push("/teacher/materials/import")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể xóa lượt nhập đề."))
    } finally {
      setIsDeleting(false)
      setDeleteDialogOpen(false)
    }
  }

  const remainingRetries = Math.max(0, MAX_ATTEMPTS - (job.attemptCount ?? 0))
  const safeSectionIndex =
    draft && draft.sections.length > 0
      ? Math.min(activeSectionIndex, draft.sections.length - 1)
      : 0
  const activeSection = draft?.sections[safeSectionIndex]

  const treeContent = draft ? (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface p-3">
        <span className="text-xs font-semibold text-foreground">
          Cấu trúc đề ({draft.sections.length} phần)
        </span>
        <div className="flex flex-col gap-1">
          {draft.sections.map((sec, sIdx) => {
            const secWarnCount = countSectionWarnings(warnings, sIdx)
            const isActive = sIdx === safeSectionIndex
            return (
              <div key={sec.id} className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => handleSelectTarget(sIdx)}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors",
                    isActive
                      ? "border-primary/40 bg-primary-soft font-semibold text-primary"
                      : "border-transparent hover:bg-muted/70"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <Badge
                      variant={IMPORT_SKILL_BADGE_VARIANT[sec.skill]}
                      className="px-1.5 py-0 text-[10px]"
                    >
                      {SKILL_LABEL[sec.skill]}
                    </Badge>
                    <span className="truncate">
                      {sec.title || `Phần ${sec.part}`}
                    </span>
                  </div>
                  {secWarnCount > 0 && (
                    <Badge
                      variant="warning"
                      className="px-1.5 py-0 text-[10px] tabular-nums"
                    >
                      {secWarnCount}
                    </Badge>
                  )}
                </button>

                {sec.questionGroups.length > 0 && (
                  <div className="ml-3 flex flex-col gap-0.5 border-l border-border pl-2">
                    {sec.questionGroups.map((grp, gIdx) => {
                      const gWarnCount = countGroupWarnings(warnings, sIdx, gIdx)
                      return (
                        <button
                          key={grp.id}
                          type="button"
                          onClick={() => handleSelectTarget(sIdx, gIdx)}
                          className={cn(
                            "flex items-center justify-between gap-1.5 rounded-md px-2 py-1 text-left text-[11px] transition-colors hover:bg-muted/60",
                            highlightedGroupKey === `${sIdx}-${gIdx}`
                              ? "bg-muted font-medium text-foreground"
                              : "text-muted-foreground"
                          )}
                        >
                          <span className="truncate">
                            Nhóm {gIdx + 1}:{" "}
                            {QUESTION_GROUP_TYPE_LABEL[grp.groupType] ?? grp.groupType}
                          </span>
                          {gWarnCount > 0 && (
                            <span className="shrink-0 font-semibold text-[var(--warning)] tabular-nums">
                              {gWarnCount}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <ImportWarningsPanel
        warnings={warnings}
        onSelectWarning={handleSelectWarning}
      />
    </div>
  ) : null

  return (
    <TooltipProvider>
    <div className="flex flex-col gap-4">
      <ImportJobStatus status={job.status} />

      {/* Processing state */}
      {(job.status === "uploaded" ||
        job.status === "extracting" ||
        job.status === "parsing") && (
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6">
          <div className="flex items-center gap-3">
            <IconLoader2
              size={20}
              className="shrink-0 animate-spin text-primary"
              aria-hidden
            />
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-semibold text-foreground">
                {job.status === "uploaded"
                  ? "Đang chuẩn bị trích xuất tài liệu..."
                  : job.status === "extracting"
                    ? "Đang trích xuất nội dung và bảng biểu..."
                    : "AI đang phân tích cấu trúc câu hỏi & giải thích đáp án..."}
              </p>
              <p className="text-xs text-muted-foreground">
                Tệp nguồn: {job.source.originalName}. Trang tự động cập nhật mỗi 2 giây.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[288px_1fr]">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      )}

      {/* Failed state */}
      {job.status === "failed" && (
        <Alert variant="destructive" className="rounded-xl">
          <IconAlertCircle aria-hidden />
          <AlertTitle>Phân tích đề thi thất bại</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <p>
              {job.error?.message ||
                "Không thể trích xuất hoặc chuẩn hóa nội dung từ tài liệu đã tải lên."}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={handleRetry}
                disabled={remainingRetries === 0 || isRetrying}
              >
                <IconRefresh data-icon="inline-start" aria-hidden />
                <span>{isRetrying ? "Đang gửi lại..." : "Phân tích lại"}</span>
              </Button>
              <span className="text-xs text-muted-foreground tabular-nums">
                {remainingRetries > 0
                  ? `Còn ${remainingRetries} lần thử lại (tối đa ${MAX_ATTEMPTS} lần)`
                  : "Đã hết lượt thử lại cho job này."}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <IconTrash data-icon="inline-start" aria-hidden />
                <span>Xóa job</span>
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Committed state */}
      {job.status === "committed" && (
        <Alert className="rounded-xl border-[var(--success-border)] bg-[var(--success-bg)]/40">
          <IconCheck aria-hidden />
          <AlertTitle>Đã tạo đề nháp thành công</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Đề thi đã được lưu ở trạng thái nháp. Hãy mở trình biên tập để gắn audio, hình ảnh sơ đồ và xuất bản.
            </span>
            {job.examId && (
              <Button asChild size="sm">
                <Link href={`/teacher/exams/${job.examId}/edit`}>
                  <span>Mở trình biên tập đề thi</span>
                  <IconArrowRight data-icon="inline-end" aria-hidden />
                </Link>
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Ready 2-Column Preview & Quick Edit */}
      {job.status === "ready" && draft && (
        <div className="flex flex-col gap-4">
          {/* 48px sticky header bar inside Inset White Sheet */}
          <div className="flex min-h-12 flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-2 shadow-[var(--elevation-card)]">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Sheet open={mobileTreeOpen} onOpenChange={setMobileTreeOpen}>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="lg:hidden"
                    aria-label="Mở cây cấu trúc và cảnh báo"
                  >
                    <IconLayoutSidebar data-icon="inline-start" aria-hidden />
                    <span>Cấu trúc</span>
                    {warnings.length > 0 && (
                      <Badge variant="warning" className="ml-1 px-1 py-0 text-[10px]">
                        {warnings.length}
                      </Badge>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80 overflow-y-auto p-4">
                  <SheetHeader className="mb-3 p-0">
                    <SheetTitle className="text-sm">Cấu trúc & Cảnh báo</SheetTitle>
                    <SheetDescription className="text-xs">
                      Chọn phần hoặc bấm vào cảnh báo để nhảy nhanh tới nhóm câu hỏi.
                    </SheetDescription>
                  </SheetHeader>
                  {mobileTreeOpen ? treeContent : null}
                </SheetContent>
              </Sheet>

              <Input
                value={draft.title}
                onChange={(e) =>
                  updateDraft((prev) => ({ ...prev, title: e.target.value }))
                }
                aria-label="Tên đề thi nháp"
                placeholder="Nhập tên đề thi..."
                className="h-8 max-w-md text-sm font-semibold"
              />

              <span className="hidden text-xs text-muted-foreground sm:inline" aria-live="polite">
                {saveState === "saving"
                  ? "Đang lưu..."
                  : saveState === "saved"
                    ? "Đã lưu nháp"
                    : saveState === "error"
                      ? "Lỗi khi lưu"
                      : isDirty
                        ? "Chưa lưu thay đổi"
                        : ""}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDeleteDialogOpen(true)}
                disabled={isCommitting || isDeleting}
              >
                <IconTrash data-icon="inline-start" aria-hidden />
                <span>Xóa job</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleCommit}
                disabled={isCommitting || draft.title.trim().length < 3}
              >
                <IconFileExport data-icon="inline-start" aria-hidden />
                <span>{isCommitting ? "Đang tạo đề..." : "Tạo đề nháp"}</span>
              </Button>
            </div>
          </div>

          {/* 2-Column Body */}
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[288px_1fr]">
            <aside className="hidden lg:sticky lg:top-4 lg:block">{treeContent}</aside>

            <div className="flex min-w-0 flex-col gap-4">
              {activeSection ? (
                <>
                  <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={IMPORT_SKILL_BADGE_VARIANT[activeSection.skill]}>
                          {SKILL_LABEL[activeSection.skill]}
                        </Badge>
                        <span className="text-xs font-medium text-muted-foreground">
                          Phần {activeSection.part}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {activeSection.questionGroups.length} nhóm câu hỏi
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <Label
                        htmlFor={`section-title-${activeSection.id}`}
                        className="text-xs font-medium"
                      >
                        Tiêu đề phần thi
                      </Label>
                      <Input
                        id={`section-title-${activeSection.id}`}
                        value={activeSection.title}
                        onChange={(e) => {
                          const value = e.target.value
                          updateDraft((prev) => ({
                            ...prev,
                            sections: prev.sections.map((sec, idx) =>
                              idx === safeSectionIndex
                                ? { ...sec, title: value }
                                : sec
                            ),
                          }))
                        }}
                        className="h-8 text-xs font-medium"
                      />
                    </div>

                    {(activeSection.skill === "reading" ||
                      activeSection.skill === "writing") && (
                      <div className="flex flex-col gap-1.5">
                        <Label className="text-xs font-medium">
                          Nội dung bài đọc / đề bài
                        </Label>
                        {richEditorEnabled ? (
                          <RichTextEditor
                            key={`imp-passage-${activeSection.id}`}
                            value={activeSection.passageDoc ?? null}
                            legacyText={activeSection.passageText ?? ""}
                            compact
                            minHeight={120}
                            ariaLabel="Nội dung bài đọc"
                            onChange={(doc, plainText) =>
                              updateDraft((prev) => ({
                                ...prev,
                                sections: prev.sections.map((sec, idx) =>
                                  idx === safeSectionIndex
                                    ? {
                                        ...sec,
                                        passageDoc: doc,
                                        passageText: plainText,
                                      }
                                    : sec
                                ),
                              }))
                            }
                          />
                        ) : (
                          <Textarea
                            value={activeSection.passageText}
                            rows={4}
                            aria-label="Nội dung bài đọc"
                            onChange={(e) => {
                              const value = e.target.value
                              updateDraft((prev) => ({
                                ...prev,
                                sections: prev.sections.map((sec, idx) =>
                                  idx === safeSectionIndex
                                    ? { ...sec, passageText: value, passageDoc: null }
                                    : sec
                                ),
                              }))
                            }}
                            className="resize-y text-xs leading-relaxed"
                          />
                        )}
                      </div>
                    )}

                    {activeSection.skill === "listening" && (
                      <div className="flex flex-col gap-1.5">
                        <Label
                          htmlFor={`section-transcript-${activeSection.id}`}
                          className="text-xs font-medium"
                        >
                          Transcript (tùy chọn)
                        </Label>
                        <Textarea
                          id={`section-transcript-${activeSection.id}`}
                          value={activeSection.transcript}
                          rows={3}
                          onChange={(e) => {
                            const value = e.target.value
                            updateDraft((prev) => ({
                              ...prev,
                              sections: prev.sections.map((sec, idx) =>
                                idx === safeSectionIndex
                                  ? { ...sec, transcript: value }
                                  : sec
                              ),
                            }))
                          }}
                          className="resize-y text-xs leading-relaxed"
                          placeholder="Nội dung transcript phần nghe..."
                        />
                      </div>
                    )}
                  </div>

                  {activeSection.questionGroups.map((group, gIdx) => (
                    <ImportGroupCard
                      key={group.id}
                      sectionIndex={safeSectionIndex}
                      groupIndex={gIdx}
                      skill={activeSection.skill}
                      part={activeSection.part}
                      group={group}
                      numbering={numbering}
                      warnings={getGroupWarnings(warnings, safeSectionIndex, gIdx)}
                      isHighlighted={
                        highlightedGroupKey === `${safeSectionIndex}-${gIdx}`
                      }
                      onUpdateGroup={(targetGroupIdx, updater) =>
                        updateDraft((prev) => ({
                          ...prev,
                          sections: prev.sections.map((sec, sIdx) =>
                            sIdx === safeSectionIndex
                              ? {
                                  ...sec,
                                  questionGroups: sec.questionGroups.map((g, gi) =>
                                    gi === targetGroupIdx ? updater(g) : g
                                  ),
                                }
                              : sec
                          ),
                        }))
                      }
                      onRemoveGroup={(targetGroupIdx) =>
                        updateDraft((prev) => ({
                          ...prev,
                          sections: prev.sections.map((sec, sIdx) =>
                            sIdx === safeSectionIndex
                              ? {
                                  ...sec,
                                  questionGroups: sec.questionGroups.filter(
                                    (_, gi) => gi !== targetGroupIdx
                                  ),
                                }
                              : sec
                          ),
                        }))
                      }
                    />
                  ))}
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center text-xs text-muted-foreground">
                  Bản nháp chưa có phần thi nào.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation AlertDialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa lượt nhập đề này?</AlertDialogTitle>
            <AlertDialogDescription>
              Bản nháp và dữ liệu trích xuất của lượt nhập đề sẽ bị xóa vĩnh viễn và không thể khôi phục.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Đang xóa..." : "Xóa"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </TooltipProvider>
  )
}
