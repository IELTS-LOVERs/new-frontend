"use client"

import { DictionarySearchBox } from "@/features/dictionary/components/dictionary-search-box"

export interface BilingualDictionaryPanelProps {
  examId?: string
  attemptId?: string
  className?: string
}

export function BilingualDictionaryPanel({
  examId,
  attemptId,
  className,
}: BilingualDictionaryPanelProps) {
  return (
    <DictionarySearchBox
      defaultDir="en-vi"
      sourceContext={{ examId, attemptId }}
      placeholder="Tra từ Anh → Việt hoặc Việt → Anh..."
      className={className}
    />
  )
}
