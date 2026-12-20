"use client"

import * as React from "react"
import {
  IconChevronLeft,
  IconChevronRight,
  IconFileText,
  IconRefresh,
  IconShieldLock,
  IconZoomIn,
  IconZoomOut,
} from "@tabler/icons-react"
import { FileText } from "kubai-icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchProtectedLessonPdfBytes } from "@/lib/api/courses"
import { formatApiError } from "@/lib/api/error-messages"
import type { CourseDocCategory, CourseDocumentDto } from "@/lib/api/types/courses"
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/stores/auth.store"

const CATEGORY_ORDER: CourseDocCategory[] = ["class_material", "homework", "slide"]

const CATEGORY_LABEL: Record<CourseDocCategory, string> = {
  class_material: "Tài liệu trên lớp",
  homework: "Bài tập về nhà",
  slide: "Slide bài giảng",
}

const MIN_SCALE = 0.75
const MAX_SCALE = 1.75
const SCALE_STEP = 0.25

interface PdfDocumentHandle {
  numPages: number
  getPage: (pageNum: number) => Promise<{
    getViewport: (opts: { scale: number }) => { width: number; height: number }
    render: (params: {
      canvas: HTMLCanvasElement
      viewport: { width: number; height: number }
    }) => { promise: Promise<void>; cancel?: () => void }
  }>
  destroy?: () => Promise<void>
}

export interface ProtectedPdfViewerProps {
  slug: string
  lessonId: string
  documents: CourseDocumentDto[]
  className?: string
}

export function ProtectedPdfViewer({
  slug,
  lessonId,
  documents,
  className,
}: ProtectedPdfViewerProps) {
  const user = useAuthStore((s) => s.user)
  const [selectedDocId, setSelectedDocId] = React.useState<string>(
    documents[0]?.id ?? ""
  )
  const [reloadTick, setReloadTick] = React.useState(0)
  const [pageNumber, setPageNumber] = React.useState(1)
  const [scale, setScale] = React.useState(1)
  const [pdfLoadState, setPdfLoadState] = React.useState<{
    key: string | null
    numPages: number
    error: string | null
  }>({ key: null, numPages: 0, error: null })
  const [renderError, setRenderError] = React.useState<string | null>(null)

  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const pdfDocRef = React.useRef<PdfDocumentHandle | null>(null)
  const activeRenderTaskRef = React.useRef<{
    promise: Promise<void>
    cancel?: () => void
  } | null>(null)

  // Keep selectedDocId synced if documents array changes
  const activeDoc = React.useMemo(
    () => documents.find((d) => d.id === selectedDocId) ?? documents[0] ?? null,
    [documents, selectedDocId]
  )

  const requestKey = activeDoc
    ? `${slug}:${lessonId}:${activeDoc.id}:${reloadTick}`
    : null
  const loading = Boolean(requestKey && pdfLoadState.key !== requestKey)
  const numPages =
    requestKey && pdfLoadState.key === requestKey ? pdfLoadState.numPages : 0
  const errorMessage =
    renderError ??
    (requestKey && pdfLoadState.key === requestKey ? pdfLoadState.error : null)

  const groupedDocs = React.useMemo(() => {
    const groups: Array<{ category: CourseDocCategory; label: string; items: CourseDocumentDto[] }> = []
    for (const cat of CATEGORY_ORDER) {
      const items = documents.filter((d) => d.category === cat)
      if (items.length > 0) {
        groups.push({ category: cat, label: CATEGORY_LABEL[cat], items })
      }
    }
    return groups
  }, [documents])

  const watermarkText = React.useMemo(() => {
    const email = user?.email ?? "hoc-vien@ieltslovers"
    const uid = user?.id ?? "viewer"
    return `${email} · ${uid}`
  }, [user?.email, user?.id])

  // Load PDF bytes via Bearer proxy + dynamically import pdfjs-dist
  React.useEffect(() => {
    if (!activeDoc || !requestKey) return

    let cancelled = false
    const controller = new AbortController()
    let loadingTask: {
      promise: Promise<unknown>
      destroy?: () => Promise<void> | void
    } | null = null

    const prevDoc = pdfDocRef.current
    pdfDocRef.current = null
    if (prevDoc?.destroy) {
      void prevDoc.destroy()
    }

    async function loadPdf() {
      try {
        const [buffer, pdfjsLib] = await Promise.all([
          fetchProtectedLessonPdfBytes(slug, lessonId, activeDoc!.id, controller.signal),
          import("pdfjs-dist"),
        ])

        if (cancelled) return

        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
            "pdfjs-dist/build/pdf.worker.min.mjs",
            import.meta.url
          ).toString()
        }

        loadingTask = pdfjsLib.getDocument({ data: buffer }) as unknown as {
          promise: Promise<unknown>
          destroy?: () => Promise<void> | void
        }
        const pdfDoc = (await loadingTask.promise) as unknown as PdfDocumentHandle

        if (cancelled) {
          if (pdfDoc.destroy) void pdfDoc.destroy()
          void loadingTask.destroy?.()
          return
        }

        pdfDocRef.current = pdfDoc
        setRenderError(null)
        setPageNumber(1)
        setPdfLoadState({
          key: requestKey,
          numPages: pdfDoc.numPages || 1,
          error: null,
        })
      } catch (err) {
        if (cancelled || controller.signal.aborted) return
        setPdfLoadState({
          key: requestKey,
          numPages: 0,
          error: formatApiError(
            err,
            "Không thể tải tài liệu PDF. Vui lòng thử lại."
          ),
        })
      }
    }

    void loadPdf()

    return () => {
      cancelled = true
      controller.abort()
      void loadingTask?.destroy?.()
      const currentDoc = pdfDocRef.current
      pdfDocRef.current = null
      if (currentDoc?.destroy) {
        void currentDoc.destroy()
      }
    }
  }, [slug, lessonId, activeDoc, requestKey])

  // Render active page onto <canvas>
  React.useEffect(() => {
    const doc = pdfDocRef.current
    const canvas = canvasRef.current
    if (!doc || !canvas || loading || errorMessage || numPages === 0) return

    let cancelled = false
    let renderTask: { promise: Promise<void>; cancel?: () => void } | null = null

    async function renderPage() {
      setRenderError(null)
      try {
        const previousTask = activeRenderTaskRef.current
        if (previousTask) {
          previousTask.cancel?.()
          await previousTask.promise.catch(() => {})
          if (cancelled) return
        }

        const safePage = Math.min(Math.max(1, pageNumber), doc!.numPages)
        const page = await doc!.getPage(safePage)
        if (cancelled) return

        const viewport = page.getViewport({ scale })
        const ctx = canvas!.getContext("2d")
        if (!ctx) return

        canvas!.width = Math.max(1, Math.floor(viewport.width))
        canvas!.height = Math.max(1, Math.floor(viewport.height))

        renderTask = page.render({ canvas: canvas!, viewport })
        activeRenderTaskRef.current = renderTask
        await renderTask.promise
      } catch (err) {
        if (cancelled) return
        if (
          typeof err === "object" &&
          err !== null &&
          "name" in err &&
          (err as { name?: string }).name === "RenderingCancelledException"
        ) {
          return
        }
        setRenderError("Không thể hiển thị trang tài liệu này.")
      } finally {
        if (renderTask && activeRenderTaskRef.current === renderTask) {
          activeRenderTaskRef.current = null
        }
      }
    }

    void renderPage()

    return () => {
      cancelled = true
      renderTask?.cancel?.()
      activeRenderTaskRef.current?.cancel?.()
    }
  }, [pageNumber, scale, numPages, loading, errorMessage])

  const handleKeyDownBlock = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && ["s", "p", "c"].includes(e.key.toLowerCase())) {
      e.preventDefault()
    }
  }

  if (documents.length === 0) {
    return (
      <Empty className={cn("border border-dashed border-border bg-bg-subtle/40 py-10", className)}>
        <EmptyHeader>
          <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
            <FileText aria-hidden />
          </EmptyMedia>
          <EmptyTitle className="text-sm font-semibold">
            Chưa có tài liệu PDF cho bài học này
          </EmptyTitle>
          <EmptyDescription className="text-xs">
            Tài liệu học tập, bài tập về nhà hoặc slide sẽ xuất hiện tại đây khi giảng viên cập nhật.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {/* Grouped Document Selector */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-bg-subtle/40 p-3.5">
        {groupedDocs.map((group) => (
          <div key={group.category} className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group.label}
            </span>
            <div className="flex flex-wrap gap-2">
              {group.items.map((doc) => {
                const isSelected = activeDoc?.id === doc.id
                return (
                  <Button
                    key={doc.id}
                    type="button"
                    size="sm"
                    variant={isSelected ? "default" : "outline"}
                    onClick={() => {
                      setSelectedDocId(doc.id)
                      setPageNumber(1)
                      setRenderError(null)
                    }}
                    className="h-auto min-h-8 gap-1.5 py-1 text-xs"
                  >
                    <IconFileText size={14} aria-hidden />
                    <span>{doc.title}</span>
                    {doc.pageCount ? (
                      <Badge
                        variant={isSelected ? "secondary" : "neutral"}
                        className="ml-0.5 px-1 py-0 text-[10px] tabular-nums"
                      >
                        {doc.pageCount} tr.
                      </Badge>
                    ) : null}
                  </Button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Viewer Controls & Protected Canvas Surface */}
      <div
        data-slot="protected-pdf-surface"
        tabIndex={0}
        onContextMenu={(e) => e.preventDefault()}
        onCopy={(e) => e.preventDefault()}
        onKeyDown={handleKeyDownBlock}
        className="select-none print:hidden overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)] outline-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-subtle/60 px-3.5 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <IconShieldLock size={15} className="shrink-0 text-primary" aria-hidden />
            <span className="truncate text-xs font-medium text-foreground">
              {activeDoc?.title}
            </span>
            <Badge variant="info" className="hidden text-[10px] sm:inline-flex">
              Chỉ xem
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Thu nhỏ"
              disabled={scale <= MIN_SCALE}
              onClick={() =>
                setScale((s) => Math.max(MIN_SCALE, Number((s - SCALE_STEP).toFixed(2))))
              }
            >
              <IconZoomOut size={15} aria-hidden />
            </Button>
            <span className="min-w-11 text-center font-mono text-xs text-muted-foreground tabular-nums">
              {Math.round(scale * 100)}%
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Phóng to"
              disabled={scale >= MAX_SCALE}
              onClick={() =>
                setScale((s) => Math.min(MAX_SCALE, Number((s + SCALE_STEP).toFixed(2))))
              }
            >
              <IconZoomIn size={15} aria-hidden />
            </Button>

            <div className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Trang trước"
              disabled={pageNumber <= 1 || loading}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
            >
              <IconChevronLeft size={15} aria-hidden />
            </Button>
            <span className="min-w-14 text-center font-mono text-xs font-medium text-foreground tabular-nums">
              {numPages > 0 ? `${pageNumber} / ${numPages}` : "—"}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Trang sau"
              disabled={pageNumber >= numPages || loading}
              onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
            >
              <IconChevronRight size={15} aria-hidden />
            </Button>
          </div>
        </div>

        <div className="relative flex min-h-80 items-start justify-center overflow-auto bg-bg-workspace/60 p-4">
          {loading ? (
            <div className="flex w-full max-w-xl flex-col gap-3">
              <Skeleton className="h-96 w-full rounded-md" />
            </div>
          ) : errorMessage ? (
            <div className="my-auto flex max-w-md flex-col items-center gap-3 rounded-lg border border-border bg-surface p-6 text-center">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {errorMessage}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setRenderError(null)
                  setReloadTick((n) => n + 1)
                }}
              >
                <IconRefresh data-icon="inline-start" aria-hidden />
                <span>Thử lại</span>
              </Button>
            </div>
          ) : (
            <div className="relative inline-block overflow-hidden rounded border border-border bg-white shadow-sm">
              <canvas
                ref={canvasRef}
                className="block h-auto max-w-full"
              />
              {/* Dynamic Non-Interactive Watermark Overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid grid-cols-2 grid-rows-3 place-items-center overflow-hidden p-4"
              >
                {Array.from({ length: 6 }).map((_, idx) => (
                  <span
                    key={idx}
                    className="-rotate-25 whitespace-nowrap font-mono text-[11px] font-semibold tracking-wide text-slate-900/12"
                  >
                    {watermarkText}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
