"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { parseAsString, useQueryState } from "nuqs"
import {
  IconBook,
  IconFileText,
  IconFolders,
  IconPlus,
  IconSparkles,
} from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useMaterialsSummaryQuery } from "@/hooks/use-dashboard"
import { useAuthStore } from "@/stores/auth.store"
import { MockExamsPanel } from "./_components/mock-exams-panel"
import { PracticeExamsPanel } from "./_components/practice-exams-panel"

const CollectionsPanel = dynamic(
  () =>
    import("./_components/collections-panel").then(
      (mod) => mod.CollectionsPanel
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    ),
  }
)

type ExamsHubTab = "mock" | "practice" | "collections"

function normalizeExamsHubTab(raw: string): ExamsHubTab {
  if (raw === "practice" || raw === "collections") return raw
  return "mock"
}

export default function TeacherMaterialsExamsPage() {
  const user = useAuthStore((s) => s.user)
  const isGrader = user?.role === "teacher" && user?.teacherProfile?.mode === "grader"
  const [tab, setTab] = useQueryState("tab", parseAsString.withDefault("mock"))
  const activeTab = normalizeExamsHubTab(tab)
  const [mockKind, setMockKind] = React.useState<"mock" | "practice" | "all">("mock")
  const [createRootTrigger, setCreateRootTrigger] = React.useState(0)

  const summaryQuery = useMaterialsSummaryQuery()
  const summary = summaryQuery.data

  const breadcrumbs = React.useMemo(
    () => [
      { label: "Tổng quan", href: "/teacher" },
      { label: "Đề thi & Bộ đề" },
    ],
    []
  )

  const headerActions = React.useMemo(() => {
    if (activeTab === "collections") {
      return (
        <Button
          type="button"
          size="sm"
          className="text-xs font-semibold"
          onClick={() => setCreateRootTrigger((n) => n + 1)}
        >
          <IconPlus data-icon="inline-start" aria-hidden />
          <span>Tạo bộ đề gốc</span>
        </Button>
      )
    }

    const isPracticeCta =
      activeTab === "practice" || (activeTab === "mock" && mockKind === "practice")
    return (
      <div className="flex flex-wrap items-center gap-2">
        {!isGrader && (
          <Button variant="outline" size="sm" asChild className="text-xs font-semibold">
            <Link href="/teacher/materials/import">
              <IconSparkles data-icon="inline-start" aria-hidden />
              <span>Nhập đề từ file (AI)</span>
            </Link>
          </Button>
        )}
        <Button variant="default" size="sm" asChild className="text-xs font-semibold">
          <Link href={isPracticeCta ? "/teacher/exams/new?kind=practice" : "/teacher/exams/new"}>
            <IconPlus data-icon="inline-start" aria-hidden />
            <span>{isPracticeCta ? "Tạo bài luyện tập" : "Tạo đề thi mới"}</span>
          </Link>
        </Button>
      </div>
    )
  }, [activeTab, isGrader, mockKind])

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5">
      <WorkspaceHeader
        breadcrumbs={breadcrumbs}
        title="Đề thi & Bộ đề"
        description="Quản lý đề thi thử, bài luyện tập tự do và cây thư mục bộ đề IELTS."
        actions={headerActions}
      />

      <Tabs
        value={activeTab}
        onValueChange={(next) => {
          const resolved = normalizeExamsHubTab(next)
          setTab(resolved === "mock" ? null : resolved)
        }}
        className="flex flex-col gap-4"
      >
        <TabsList>
          <TabsTrigger value="mock" className="text-xs tabular-nums">
            <IconFileText data-icon="inline-start" aria-hidden />
            <span>
              Đề thi thử{summary ? ` (${summary.examsCount})` : ""}
            </span>
          </TabsTrigger>
          <TabsTrigger value="practice" className="text-xs tabular-nums">
            <IconBook data-icon="inline-start" aria-hidden />
            <span>
              Bài luyện tập{summary ? ` (${summary.practicesCount})` : ""}
            </span>
          </TabsTrigger>
          <TabsTrigger value="collections" className="text-xs tabular-nums">
            <IconFolders data-icon="inline-start" aria-hidden />
            <span>
              Cây bộ đề{summary ? ` (${summary.collectionsCount})` : ""}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mock">
          <MockExamsPanel onKindChange={setMockKind} />
        </TabsContent>

        <TabsContent value="practice">
          <PracticeExamsPanel />
        </TabsContent>

        <TabsContent value="collections">
          <CollectionsPanel createRootTrigger={createRootTrigger} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
