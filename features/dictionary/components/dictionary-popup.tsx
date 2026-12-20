"use client"

import * as React from "react"
import Link from "next/link"
import { QueryClientContext } from "@tanstack/react-query"
import {
  IconAlertTriangle,
  IconBook,
  IconCrown,
  IconRefresh,
  IconSparkles,
  IconX,
} from "@tabler/icons-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { AiQuotaChip } from "@/features/ai-feedback/ai-quota-chip"
import {
  isQuickLookupEligible,
  useLookupDictionaryQuery,
  useTranslateDictionaryMutation,
} from "@/features/dictionary/hooks/use-dictionary"
import {
  DICT_POPUP_ATTR,
  type SelectionRectLike,
} from "@/features/dictionary/hooks/use-text-selection-lookup"
import { useIsMobile } from "@/hooks/use-mobile"
import { ApiError } from "@/lib/api/client"
import {
  lookupDictionaryApi,
  translateDictionaryApi,
} from "@/lib/api/dictionary"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  DictionaryDir,
  DictionaryEntryDto,
  DictionaryLookupResult,
} from "@/lib/api/types"
import {
  DictionaryEntryView,
  type DictionarySourceContext,
} from "./dictionary-entry-view"

const POPUP_WIDTH = 360

function computePopupPosition(rect: SelectionRectLike): React.CSSProperties {
  if (typeof window === "undefined") {
    return { left: 24, top: 80, width: POPUP_WIDTH }
  }
  const vw = window.innerWidth || 1280
  const vh = window.innerHeight || 800
  const width = Math.min(POPUP_WIDTH, vw - 24)
  const center = rect.left + rect.width / 2
  const left = Math.max(12, Math.min(center - width / 2, vw - width - 12))

  const preferBelow = rect.bottom + 260 < vh || rect.top < 180
  if (preferBelow) {
    return {
      left,
      top: Math.min(rect.bottom + 10, vh - 120),
      width,
    }
  }
  return {
    left,
    bottom: Math.max(12, vh - rect.top + 10),
    width,
  }
}

function getApiErrorCode(error: unknown): string | undefined {
  if (error instanceof ApiError) return error.code
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code
    return typeof code === "string" ? code : undefined
  }
  return undefined
}

export interface DictionaryPopupProps {
  open: boolean
  text: string
  contextSentence?: string
  dir?: DictionaryDir
  rect: SelectionRectLike
  sourceContext?: DictionarySourceContext
  onClose: () => void
}

export function DictionaryPopup(props: DictionaryPopupProps) {
  const queryClient = React.useContext(QueryClientContext)
  if (!props.open || !props.text.trim()) return null

  if (queryClient) {
    return <DictionaryPopupWithQuery {...props} />
  }
  return <DictionaryPopupStandalone {...props} />
}

function DictionaryPopupWithQuery(props: DictionaryPopupProps) {
  const dir = props.dir ?? "en-vi"
  const quickEligible = isQuickLookupEligible(props.text)
  const lookupQuery = useLookupDictionaryQuery(props.text, dir, props.open)
  const translateMutation = useTranslateDictionaryMutation()

  React.useEffect(() => {
    translateMutation.reset()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.text, props.contextSentence, dir])

  const handleTranslate = () => {
    translateMutation.mutate({
      text: props.text.slice(0, 500),
      ...(props.contextSentence
        ? { context: props.contextSentence.slice(0, 1000) }
        : {}),
      dir,
    })
  }

  return (
    <DictionaryPopupFrame
      {...props}
      quickEligible={quickEligible}
      lookupData={lookupQuery.data}
      isLookingUp={lookupQuery.isLoading}
      lookupError={lookupQuery.error}
      onRetryLookup={() => void lookupQuery.refetch()}
      translatedEntry={translateMutation.data}
      isTranslating={translateMutation.isPending}
      translateError={translateMutation.error}
      onTranslate={handleTranslate}
    />
  )
}

function DictionaryPopupStandalone(props: DictionaryPopupProps) {
  const dir = props.dir ?? "en-vi"
  const [retryCount, setRetryCount] = React.useState(0)
  return (
    <DictionaryPopupStandaloneInner
      key={`${props.text}:${dir}:${retryCount}`}
      {...props}
      onRetryLookup={() => setRetryCount((c) => c + 1)}
    />
  )
}

function DictionaryPopupStandaloneInner({
  onRetryLookup,
  ...props
}: DictionaryPopupProps & { onRetryLookup: () => void }) {
  const dir = props.dir ?? "en-vi"
  const quickEligible = isQuickLookupEligible(props.text)
  const [lookupData, setLookupData] = React.useState<
    DictionaryLookupResult | undefined
  >(undefined)
  const [isLookingUp, setIsLookingUp] = React.useState(
    () => Boolean(props.open && quickEligible)
  )
  const [lookupError, setLookupError] = React.useState<unknown>(null)
  const [translatedEntry, setTranslatedEntry] = React.useState<
    DictionaryEntryDto | undefined
  >(undefined)
  const [isTranslating, setIsTranslating] = React.useState(false)
  const [translateError, setTranslateError] = React.useState<unknown>(null)

  React.useEffect(() => {
    if (!props.open || !quickEligible) {
      return
    }
    let cancelled = false
    lookupDictionaryApi({ q: props.text.trim(), dir })
      .then((res) => {
        if (!cancelled) setLookupData(res)
      })
      .catch((err) => {
        if (!cancelled) setLookupError(err)
      })
      .finally(() => {
        if (!cancelled) setIsLookingUp(false)
      })
    return () => {
      cancelled = true
    }
  }, [props.open, props.text, dir, quickEligible])

  const handleTranslate = () => {
    setIsTranslating(true)
    setTranslateError(null)
    translateDictionaryApi({
      text: props.text.slice(0, 500),
      ...(props.contextSentence
        ? { context: props.contextSentence.slice(0, 1000) }
        : {}),
      dir,
    })
      .then((res) => setTranslatedEntry(res))
      .catch((err) => setTranslateError(err))
      .finally(() => setIsTranslating(false))
  }

  return (
    <DictionaryPopupFrame
      {...props}
      quickEligible={quickEligible}
      lookupData={lookupData}
      isLookingUp={isLookingUp}
      lookupError={lookupError}
      onRetryLookup={onRetryLookup}
      translatedEntry={translatedEntry}
      isTranslating={isTranslating}
      translateError={translateError}
      onTranslate={handleTranslate}
    />
  )
}

interface DictionaryPopupFrameProps extends DictionaryPopupProps {
  quickEligible: boolean
  lookupData: DictionaryLookupResult | undefined
  isLookingUp: boolean
  lookupError: unknown
  onRetryLookup: () => void
  translatedEntry: DictionaryEntryDto | undefined
  isTranslating: boolean
  translateError: unknown
  onTranslate: () => void
}

function DictionaryPopupFrame({
  open,
  text,
  contextSentence,
  rect,
  sourceContext,
  onClose,
  quickEligible,
  lookupData,
  isLookingUp,
  lookupError,
  onRetryLookup,
  translatedEntry,
  isTranslating,
  translateError,
  onTranslate,
}: DictionaryPopupFrameProps) {
  const isMobile = useIsMobile()
  const [proPromptOpen, setProPromptOpen] = React.useState(false)

  React.useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        onClose()
      }
    }
    document.addEventListener("keydown", onKeyDown)
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest(`[${DICT_POPUP_ATTR}]`)) onClose()
    }
    if (!isMobile) document.addEventListener("pointerdown", onPointerDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("pointerdown", onPointerDown)
    }
  }, [open, isMobile, onClose])

  const activeError = translateError ?? lookupError
  const errorCode = getApiErrorCode(activeError)
  const isPremiumError = errorCode === "PREMIUM_REQUIRED" || proPromptOpen
  const isQuotaExceeded = errorCode === "AI_QUOTA_EXCEEDED"

  const resolvedEntry =
    translatedEntry ??
    (lookupData && lookupData.found ? lookupData : undefined)

  const body = (
    <div className="flex flex-col gap-3">
      {isLookingUp || isTranslating ? (
        <div className="space-y-2.5 py-1" aria-busy="true">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      ) : isPremiumError ? (
        <Alert className="border-[var(--pending-border)] bg-[var(--pending-bg)]">
          <IconCrown className="text-[var(--pending)]" aria-hidden />
          <AlertTitle>Tính năng dành cho Tài khoản Nâng cao</AlertTitle>
          <AlertDescription className="flex flex-col gap-2 text-xs text-text-secondary">
            <span>
              Tra từ nhanh inline và dịch ngữ cảnh bằng AI chỉ mở ở Tài khoản
              Nâng cao (PRO).
            </span>
            <div>
              <Button asChild size="sm" variant="default">
                <Link href="/student/upgrade" onClick={onClose}>
                  Nâng cấp PRO ngay
                </Link>
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      ) : isQuotaExceeded ? (
        <Alert className="border-[var(--warning-border)] bg-[var(--warning-bg)]">
          <IconAlertTriangle className="text-[var(--warning)]" aria-hidden />
          <AlertTitle>Bạn đã hết lượt sử dụng AI</AlertTitle>
          <AlertDescription className="flex flex-col gap-2 text-xs text-text-secondary">
            <span>{formatApiError(activeError)}</span>
            <AiQuotaChip feature="dictionary_ai" />
          </AlertDescription>
        </Alert>
      ) : activeError ? (
        <Alert variant="destructive">
          <IconAlertTriangle aria-hidden />
          <AlertTitle>Không thể tra từ</AlertTitle>
          <AlertDescription className="flex flex-col gap-2 text-xs">
            <span>
              {formatApiError(
                activeError,
                "Không thể kết nối dịch vụ từ điển. Vui lòng thử lại."
              )}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={translateError ? onTranslate : onRetryLookup}
              className="w-fit"
            >
              <IconRefresh size={13} aria-hidden />
              <span>Thử lại</span>
            </Button>
          </AlertDescription>
        </Alert>
      ) : resolvedEntry ? (
        <DictionaryEntryView
          entry={resolvedEntry}
          contextSentence={contextSentence}
          sourceContext={sourceContext}
          onPremiumRequired={() => setProPromptOpen(true)}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <div className="space-y-1">
            <p className="font-heading text-sm font-semibold text-foreground break-words">
              {text.trim()}
            </p>
            <p className="text-xs text-muted-foreground">
              {quickEligible && lookupData && !lookupData.found
                ? "Chưa có trong từ điển — bạn có thể dịch theo ngữ cảnh bằng AI."
                : "Cụm từ / câu dài — dùng AI dịch theo ngữ cảnh trong bài."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={onTranslate}
            >
              <IconSparkles size={14} aria-hidden />
              <span>Dịch theo ngữ cảnh (AI)</span>
            </Button>
            <AiQuotaChip feature="dictionary_ai" />
          </div>
        </div>
      )}
    </div>
  )

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
        <SheetContent
          side="bottom"
          {...{ [DICT_POPUP_ATTR]: "" }}
          className="max-h-[82dvh] overflow-y-auto rounded-t-xl p-5"
        >
          <SheetHeader className="p-0 pb-3 pr-8">
            <SheetTitle className="flex items-center gap-2 font-heading text-sm font-semibold">
              <IconBook size={16} className="text-primary" aria-hidden />
              <span>Tra từ điển</span>
            </SheetTitle>
          </SheetHeader>
          {body}
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <div
      role="dialog"
      aria-label="Tra từ điển nhanh"
      {...{ [DICT_POPUP_ATTR]: "" }}
      style={computePopupPosition(rect)}
      className="fixed z-50 max-h-[70dvh] overflow-y-auto rounded-lg border border-border bg-surface p-4 text-sm text-foreground shadow-[var(--elevation-popover)] animate-in fade-in-0 zoom-in-95"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-border pb-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
          <IconBook size={14} aria-hidden />
          <span>Tra từ điển</span>
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Đóng tra từ"
          onClick={onClose}
        >
          <IconX size={14} aria-hidden />
        </Button>
      </div>
      {body}
    </div>
  )
}
