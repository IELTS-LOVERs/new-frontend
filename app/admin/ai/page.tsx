"use client"

import * as React from "react"
import { IconRefresh } from "@tabler/icons-react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { QueryError } from "@/components/shared/query-states"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  getAdminAiHealthApi,
  getAdminAiSettingsApi,
  getAdminAiUsageApi,
  updateAdminAiSettingsApi,
} from "@/lib/api/ai"
import { formatApiError } from "@/lib/api/error-messages"
import { queryKeys } from "@/lib/api/query-keys"
import type { AiUsageQueryParams, UpdateAiSettingsPayload } from "@/lib/api/types/ai"
import { AiConsoleSkeleton } from "./_components/ai-console-skeleton"
import { AiGuidelinesTab } from "./_components/ai-guidelines-tab"
import { AiHealthBanner } from "./_components/ai-health-banner"
import { getDefaultUsageDateRange } from "./_components/ai-labels"
import { AiSettingsTab } from "./_components/ai-settings-tab"
import { AiUsageTab } from "./_components/ai-usage-tab"

export default function AdminAiPage() {
  const queryClient = useQueryClient()
  const [usageQueryParams, setUsageQueryParams] = React.useState<AiUsageQueryParams>(() => ({
    ...getDefaultUsageDateRange(),
    groupBy: "day",
  }))

  const settingsQuery = useQuery({
    queryKey: queryKeys.ai.adminSettings(),
    queryFn: getAdminAiSettingsApi,
    staleTime: 30_000,
  })

  const healthQuery = useQuery({
    queryKey: queryKeys.ai.adminHealth(),
    queryFn: getAdminAiHealthApi,
    staleTime: 15_000,
  })

  const usageQuery = useQuery({
    queryKey: queryKeys.ai.adminUsage(usageQueryParams),
    queryFn: () => getAdminAiUsageApi(usageQueryParams),
    staleTime: 30_000,
  })

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateAiSettingsPayload) => updateAdminAiSettingsApi(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.ai.adminSettings(), updated)
      void queryClient.invalidateQueries({ queryKey: queryKeys.ai.quotaMe() })
      toast.success("Đã lưu cấu hình AI thành công.")
    },
    onError: (err) => {
      toast.error(formatApiError(err, "Không thể lưu cấu hình AI."))
    },
  })

  const handleRefresh = () => {
    void settingsQuery.refetch()
    void healthQuery.refetch()
    void usageQuery.refetch()
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <WorkspaceHeader
        breadcrumbs={[{ label: "Quản trị", href: "/admin" }, { label: "AI & Hạn mức" }]}
        title="AI & Hạn mức"
        description="Quản lý model OpenRouter, hạn mức lượt dùng theo gói, tiêu chí chấm riêng và chi phí sử dụng."
        actions={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Làm mới dữ liệu AI"
            onClick={handleRefresh}
          >
            <IconRefresh data-icon="inline-start" aria-hidden />
            <span className="hidden sm:inline">Làm mới</span>
          </Button>
        }
      />

      <AiHealthBanner
        health={healthQuery.data}
        isLoading={healthQuery.isLoading}
        isError={healthQuery.isError}
        error={healthQuery.error}
        onRetry={() => void healthQuery.refetch()}
      />

      {settingsQuery.isLoading ? (
        <AiConsoleSkeleton />
      ) : settingsQuery.isError ? (
        <QueryError
          error={settingsQuery.error}
          onRetry={() => void settingsQuery.refetch()}
        />
      ) : settingsQuery.data ? (
        <Tabs defaultValue="settings" className="min-w-0 gap-4">
          <div className="overflow-x-auto pb-1">
            <TabsList aria-label="Phân hệ quản trị AI">
              <TabsTrigger value="settings">Cấu hình & Hạn mức</TabsTrigger>
              <TabsTrigger value="guidelines">Tiêu chí chấm riêng</TabsTrigger>
              <TabsTrigger value="usage">Chi phí & Sử dụng</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="settings">
            <AiSettingsTab
              settings={settingsQuery.data}
              isSaving={updateMutation.isPending}
              onSave={(payload) => updateMutation.mutate(payload)}
            />
          </TabsContent>

          <TabsContent value="guidelines">
            <AiGuidelinesTab
              settings={settingsQuery.data}
              isSaving={updateMutation.isPending}
              onSave={(payload) => updateMutation.mutate(payload)}
            />
          </TabsContent>

          <TabsContent value="usage">
            <AiUsageTab
              query={usageQueryParams}
              onQueryChange={setUsageQueryParams}
              report={usageQuery.data}
              monthlyBudgetUsd={settingsQuery.data.monthlyBudgetUsd}
              isLoading={usageQuery.isLoading}
              isError={usageQuery.isError}
              error={usageQuery.error}
              onRetry={() => void usageQuery.refetch()}
            />
          </TabsContent>
        </Tabs>
      ) : null}
    </div>
  )
}
