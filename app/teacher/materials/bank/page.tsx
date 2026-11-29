"use client"

import * as React from "react"
import { parseAsString, useQueryState } from "nuqs"
import { IconDatabase, IconPhoto, IconPlus, IconUpload } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useMaterialsSummaryQuery } from "@/hooks/use-dashboard"
import { MediaBankPanel } from "./_components/media-bank-panel"
import { QuestionsBankPanel } from "./_components/questions-bank-panel"

type BankHubTab = "questions" | "media"

function normalizeBankHubTab(raw: string): BankHubTab {
  return raw === "media" ? "media" : "questions"
}

export default function TeacherMaterialsBankPage() {
  const [tab, setTab] = useQueryState("tab", parseAsString.withDefault("questions"))
  const activeTab = normalizeBankHubTab(tab)
  const [createQuestionTrigger, setCreateQuestionTrigger] = React.useState(0)
  const [uploadMediaTrigger, setUploadMediaTrigger] = React.useState(0)

  const summaryQuery = useMaterialsSummaryQuery()
  const summary = summaryQuery.data

  const breadcrumbs = React.useMemo(
    () => [
      { label: "Tổng quan", href: "/teacher" },
      { label: "Ngân hàng & Kho tệp" },
    ],
    []
  )

  const headerActions = React.useMemo(() => {
    if (activeTab === "media") {
      return (
        <Button
          type="button"
          size="sm"
          className="text-xs font-semibold"
          onClick={() => setUploadMediaTrigger((n) => n + 1)}
        >
          <IconUpload data-icon="inline-start" aria-hidden />
          <span>Tải lên tệp mới</span>
        </Button>
      )
    }

    return (
      <Button
        type="button"
        size="sm"
        className="text-xs font-semibold"
        onClick={() => setCreateQuestionTrigger((n) => n + 1)}
      >
        <IconPlus data-icon="inline-start" aria-hidden />
        <span>Tạo nhóm câu hỏi</span>
      </Button>
    )
  }, [activeTab])

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5">
      <WorkspaceHeader
        breadcrumbs={breadcrumbs}
        title="Ngân hàng & Kho tệp"
        description="Lưu trữ các nhóm câu hỏi tái sử dụng và tệp âm thanh, hình ảnh cho đề thi."
        actions={headerActions}
      />

      <Tabs
        value={activeTab}
        onValueChange={(next) => {
          const resolved = normalizeBankHubTab(next)
          setTab(resolved === "questions" ? null : resolved)
        }}
        className="flex flex-col gap-4"
      >
        <TabsList>
          <TabsTrigger value="questions" className="text-xs tabular-nums">
            <IconDatabase data-icon="inline-start" aria-hidden />
            <span>
              Ngân hàng câu hỏi{summary ? ` (${summary.questionsCount})` : ""}
            </span>
          </TabsTrigger>
          <TabsTrigger value="media" className="text-xs tabular-nums">
            <IconPhoto data-icon="inline-start" aria-hidden />
            <span>
              Kho âm thanh &amp; ảnh{summary ? ` (${summary.mediaCount})` : ""}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="questions">
          <QuestionsBankPanel createTrigger={createQuestionTrigger} />
        </TabsContent>

        <TabsContent value="media">
          <MediaBankPanel uploadTrigger={uploadMediaTrigger} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
