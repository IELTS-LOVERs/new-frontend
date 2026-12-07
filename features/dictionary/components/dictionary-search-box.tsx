"use client"

import * as React from "react"
import { IconSearch, IconSparkles, IconX } from "@tabler/icons-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { AiQuotaChip } from "@/features/ai-feedback/ai-quota-chip"
import {
  isQuickLookupEligible,
  useLookupDictionaryQuery,
  useTranslateDictionaryMutation,
} from "@/features/dictionary/hooks/use-dictionary"
import { formatApiError } from "@/lib/api/error-messages"
import type { DictionaryDir } from "@/lib/api/types"
import { cn } from "@/lib/utils"
import {
  DictionaryEntryView,
  type DictionarySourceContext,
} from "./dictionary-entry-view"

export interface DictionarySearchBoxProps {
  defaultDir?: DictionaryDir
  sourceContext?: DictionarySourceContext
  className?: string
  placeholder?: string
}

export function DictionarySearchBox({
  defaultDir = "en-vi",
  sourceContext,
  className,
  placeholder = "Tra từ hoặc cụm từ...",
}: DictionarySearchBoxProps) {
  const [dir, setDir] = React.useState<DictionaryDir>(defaultDir)
  const [inputValue, setInputValue] = React.useState("")
  const [submittedQuery, setSubmittedQuery] = React.useState("")

  const quickEligible = isQuickLookupEligible(submittedQuery)
  const lookupQuery = useLookupDictionaryQuery(
    submittedQuery,
    dir,
    Boolean(submittedQuery) && quickEligible
  )
  const translateMutation = useTranslateDictionaryMutation()

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = inputValue.trim()
    if (!trimmed) return
    translateMutation.reset()
    setSubmittedQuery(trimmed)
  }

  const handleClear = () => {
    setInputValue("")
    setSubmittedQuery("")
    translateMutation.reset()
  }

  const handleTranslate = () => {
    if (!submittedQuery) return
    translateMutation.mutate({
      text: submittedQuery.slice(0, 500),
      dir,
    })
  }

  const resolvedEntry =
    translateMutation.data ??
    (lookupQuery.data && lookupQuery.data.found ? lookupQuery.data : undefined)

  const activeError = translateMutation.error ?? lookupQuery.error

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={0}
          value={dir}
          onValueChange={(next) => {
            if (next === "en-vi" || next === "vi-en") {
              setDir(next)
              translateMutation.reset()
            }
          }}
          aria-label="Chiều dịch từ điển"
        >
          <ToggleGroupItem value="en-vi" className="text-xs">
            Anh → Việt
          </ToggleGroupItem>
          <ToggleGroupItem value="vi-en" className="text-xs">
            Việt → Anh
          </ToggleGroupItem>
        </ToggleGroup>

        <AiQuotaChip feature="dictionary_ai" />
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <InputGroup className="h-9 flex-1 bg-surface">
          <InputGroupAddon align="inline-start">
            <IconSearch aria-hidden />
          </InputGroupAddon>
          <InputGroupInput
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            maxLength={500}
            className="text-xs"
          />
          {inputValue && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                size="icon-xs"
                aria-label="Xóa từ khóa"
                onClick={handleClear}
              >
                <IconX aria-hidden />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>

        <Button type="submit" size="sm" disabled={!inputValue.trim()}>
          Tra
        </Button>
      </form>

      {submittedQuery && (
        <div className="rounded-lg border border-border bg-surface p-3.5">
          {lookupQuery.isLoading || translateMutation.isPending ? (
            <div className="space-y-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : activeError ? (
            <Alert variant="destructive">
              <AlertDescription className="text-xs">
                {formatApiError(activeError, "Không thể tra cứu từ khóa này.")}
              </AlertDescription>
            </Alert>
          ) : resolvedEntry ? (
            <DictionaryEntryView
              entry={resolvedEntry}
              sourceContext={sourceContext}
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              <p className="text-xs text-muted-foreground">
                {quickEligible
                  ? "Chưa tìm thấy trong từ điển cơ bản."
                  : "Cụm từ dài — dùng AI dịch theo ngữ cảnh."}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleTranslate}
                className="w-fit"
              >
                <IconSparkles size={14} aria-hidden />
                <span>Dịch theo ngữ cảnh (AI)</span>
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
