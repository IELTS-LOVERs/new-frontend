"use client"

import * as React from "react"
import type { SelectionRectLike } from "@/features/dictionary/hooks/use-text-selection-lookup"
import type { DictionaryDir } from "@/lib/api/types"
import type { DictionarySourceContext } from "./dictionary-entry-view"
import { DictionaryPopup } from "./dictionary-popup"

export interface OpenLookupPayload {
  text: string
  contextSentence?: string
  rect: SelectionRectLike
  dir?: DictionaryDir
}

export interface InlineLookupContextValue {
  enabled: boolean
  sourceContext?: DictionarySourceContext
  openLookup: (payload: OpenLookupPayload) => void
  closeLookup: () => void
}

const InlineLookupContext =
  React.createContext<InlineLookupContextValue | null>(null)

export function useInlineLookupOptional(): InlineLookupContextValue | null {
  return React.useContext(InlineLookupContext)
}

export function useInlineLookup(): InlineLookupContextValue {
  const ctx = React.useContext(InlineLookupContext)
  if (!ctx) {
    throw new Error(
      "useInlineLookup phải được sử dụng bên trong InlineLookupProvider"
    )
  }
  return ctx
}

export interface InlineLookupProviderProps {
  enabled: boolean
  sourceContext?: DictionarySourceContext
  defaultDir?: DictionaryDir
  children: React.ReactNode
}

export function InlineLookupProvider({
  enabled,
  sourceContext,
  defaultDir = "en-vi",
  children,
}: InlineLookupProviderProps) {
  const [active, setActive] = React.useState<OpenLookupPayload | null>(null)

  const openLookup = React.useCallback(
    (payload: OpenLookupPayload) => {
      if (!enabled) return
      const trimmed = payload.text.trim()
      if (!trimmed) return
      setActive({
        ...payload,
        text: trimmed.slice(0, 500),
      })
    },
    [enabled]
  )

  const closeLookup = React.useCallback(() => {
    setActive(null)
  }, [])

  const value = React.useMemo<InlineLookupContextValue>(
    () => ({
      enabled,
      sourceContext,
      openLookup,
      closeLookup,
    }),
    [enabled, sourceContext, openLookup, closeLookup]
  )

  return (
    <InlineLookupContext.Provider value={value}>
      {children}
      {enabled && active && (
        <DictionaryPopup
          open
          text={active.text}
          contextSentence={active.contextSentence}
          dir={active.dir ?? defaultDir}
          rect={active.rect}
          sourceContext={sourceContext}
          onClose={closeLookup}
        />
      )}
    </InlineLookupContext.Provider>
  )
}
