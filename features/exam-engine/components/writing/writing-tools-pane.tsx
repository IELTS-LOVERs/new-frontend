"use client"

import * as React from "react"
import {
  QueryClient,
  QueryClientContext,
  QueryClientProvider,
} from "@tanstack/react-query"
import { IconBook2, IconNotes, IconSparkles } from "@tabler/icons-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DictionarySearchBox } from "@/features/dictionary/components/dictionary-search-box"
import type { IWritingSupport } from "@/lib/api/types"
import { CollocationList } from "./collocation-list"
import { WritingNotebook } from "./writing-notebook"

export interface WritingToolsPaneProps {
  attemptId: string | null
  examId?: string
  writingSupport?: IWritingSupport
  onInsertCollocation: (phrase: string) => void
}

function SafeQueryBoundary({ children }: { children: React.ReactNode }) {
  const existing = React.useContext(QueryClientContext)
  const [fallbackClient] = React.useState(() =>
    existing
      ? null
      : new QueryClient({
          defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
        })
  )
  if (existing || !fallbackClient) return <>{children}</>
  return <QueryClientProvider client={fallbackClient}>{children}</QueryClientProvider>
}

export function WritingToolsPane({
  attemptId,
  examId,
  writingSupport,
  onInsertCollocation,
}: WritingToolsPaneProps) {
  const collocations = writingSupport?.collocations ?? []
  const hasCollocations = collocations.length > 0
  const [activeTab, setActiveTab] = React.useState<"dictionary" | "collocations" | "notebook">(
    "dictionary"
  )

  const resolvedTab =
    activeTab === "collocations" && !hasCollocations ? "dictionary" : activeTab

  return (
    <div className="flex h-full flex-col bg-card">
      <Tabs
        value={resolvedTab}
        onValueChange={(val) =>
          setActiveTab(val as "dictionary" | "collocations" | "notebook")
        }
        className="flex h-full flex-col"
      >
        <div className="border-b border-border bg-muted/20 px-3 py-2">
          <TabsList className="grid w-full auto-cols-fr grid-flow-col">
            <TabsTrigger value="dictionary" className="gap-1 text-xs">
              <IconBook2 className="size-3.5" aria-hidden />
              <span>Từ điển</span>
            </TabsTrigger>
            {hasCollocations && (
              <TabsTrigger value="collocations" className="gap-1 text-xs">
                <IconSparkles className="size-3.5" aria-hidden />
                <span>Collocations</span>
              </TabsTrigger>
            )}
            <TabsTrigger value="notebook" className="gap-1 text-xs">
              <IconNotes className="size-3.5" aria-hidden />
              <span>Sổ tay</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
          <TabsContent value="dictionary" className="mt-0">
            <SafeQueryBoundary>
              <DictionarySearchBox
                sourceContext={examId ? { examId } : undefined}
                placeholder="Tra từ Anh ↔ Việt..."
              />
            </SafeQueryBoundary>
          </TabsContent>

          {hasCollocations && (
            <TabsContent value="collocations" className="mt-0">
              <CollocationList
                collocations={collocations}
                onInsert={onInsertCollocation}
              />
            </TabsContent>
          )}

          <TabsContent value="notebook" className="mt-0 h-full">
            <WritingNotebook attemptId={attemptId} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  )
}
