"use client"

import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { parseAsInteger, parseAsString, useQueryState } from "nuqs"
import { IconFolder, IconPlus, IconRefresh } from "@tabler/icons-react"
import { toast } from "sonner"
import { EmptyState } from "@/components/shared/empty-state"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useCreateQuestionMutation,
  useDeleteQuestionMutation,
  useQuestionsQuery,
  useUpdateQuestionMutation,
} from "@/hooks/use-questions"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import type { CreateBankGroupPayload } from "@/lib/api/questions"
import { queryKeys } from "@/lib/api/query-keys"
import type { BankQuestionGroup, QuestionGroupType, SkillType } from "@/lib/api/types"
import { QuestionBankFilters } from "./question-bank-filters"
import { groupToPayload } from "./question-bank-preview"
import {
  QuestionBankDeleteDialog,
  QuestionBankSheet,
} from "./question-bank-sheet"
import { QuestionBankTable } from "./question-bank-table"

const PAGE_SIZE = 20

export interface QuestionsBankPanelProps {
  createTrigger?: number
}

export function QuestionsBankPanel({ createTrigger = 0 }: QuestionsBankPanelProps) {
  const queryClient = useQueryClient()
  const [qParam, setQParam] = useQueryState("q", parseAsString.withDefault(""))
  const [searchAlias, setSearchAlias] = useQueryState(
    "search",
    parseAsString.withDefault("")
  )
  const [skill, setSkill] = useQueryState("skill", parseAsString.withDefault("all"))
  const [part, setPart] = useQueryState("part", parseAsString.withDefault("all"))
  const [typeParam, setTypeParam] = useQueryState(
    "type",
    parseAsString.withDefault("")
  )
  const [groupTypeAlias, setGroupTypeAlias] = useQueryState(
    "groupType",
    parseAsString.withDefault("")
  )
  const [scope, setScope] = useQueryState("scope", parseAsString.withDefault("mine"))
  const [open, setOpen] = useQueryState("open", parseAsString.withDefault(""))
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1))

  const search = qParam || searchAlias
  const effectiveType = typeParam || groupTypeAlias || "all"

  const [input, setInput] = React.useState(search)

  const prevCreateTriggerRef = React.useRef(createTrigger)
  React.useEffect(() => {
    if (createTrigger > prevCreateTriggerRef.current) {
      prevCreateTriggerRef.current = createTrigger
      setOpen("new")
    }
  }, [createTrigger, setOpen])

  React.useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = input.trim()
      if (trimmed !== search) {
        setQParam(trimmed || null)
        if (searchAlias) setSearchAlias(null)
        setPage(null)
      }
    }, 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input])

  const queryParams = React.useMemo(
    () => ({
      skill: skill !== "all" ? (skill as SkillType) : undefined,
      part: part !== "all" ? Number(part) : undefined,
      type: effectiveType !== "all" ? (effectiveType as QuestionGroupType) : undefined,
      scope: (scope === "mine" ? "own" : "all") as "own" | "all",
      search: search || undefined,
      page,
      limit: PAGE_SIZE,
    }),
    [skill, part, effectiveType, scope, search, page]
  )

  const groupsQuery = useQuestionsQuery(queryParams)
  const createMutation = useCreateQuestionMutation()
  const updateMutation = useUpdateQuestionMutation(open !== "new" ? open : "")
  const deleteMutation = useDeleteQuestionMutation()
  const [deleteTarget, setDeleteTarget] = React.useState<BankQuestionGroup | null>(null)

  const groups = groupsQuery.data?.items ?? []
  const meta = groupsQuery.data?.meta
  const totalPages = meta?.totalPages ?? 1
  const editing = groups.find((g) => g.id === open) ?? null

  const handleSave = async (payload: CreateBankGroupPayload) => {
    try {
      if (open === "new") {
        await createMutation.mutateAsync(payload)
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
        toast.success("Đã tạo nhóm câu hỏi")
      } else {
        await updateMutation.mutateAsync(payload)
        toast.success("Đã cập nhật nhóm câu hỏi")
      }
      setOpen(null)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể lưu nhóm câu hỏi. Vui lòng thử lại."))
    }
  }

  const handleDuplicate = async (group: BankQuestionGroup) => {
    try {
      await createMutation.mutateAsync(groupToPayload(group))
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
      toast.success("Đã nhân bản nhóm câu hỏi")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể nhân bản nhóm câu hỏi."))
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.materialsSummary() })
      toast.success("Đã xoá nhóm câu hỏi")
      if (open === deleteTarget.id) setOpen(null)
      setDeleteTarget(null)
    } catch (err) {
      if (err instanceof ApiError && err.code === "QUESTION_IN_USE") {
        toast.error("Nhóm câu hỏi đang nằm trong đề đã xuất bản, không thể xoá.", {
          description: "Hãy gỡ khỏi đề trước khi xoá khỏi ngân hàng.",
        })
      } else {
        toast.error(formatApiError(err, "Không thể xoá nhóm câu hỏi. Vui lòng thử lại."))
      }
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <QuestionBankFilters
        input={input}
        part={part}
        effectiveType={effectiveType}
        scope={scope}
        skill={skill}
        onInputChange={setInput}
        onPartChange={(v) => {
          setPart(v === "all" ? null : v)
          setPage(null)
        }}
        onTypeChange={(v) => {
          setTypeParam(v === "all" ? null : v)
          if (groupTypeAlias) setGroupTypeAlias(null)
          setPage(null)
        }}
        onScopeChange={(next) => {
          setScope(next === "mine" ? null : "all")
          setPage(null)
        }}
        onSkillChange={(v) => {
          setSkill(v === "all" ? null : v)
          setPage(null)
        }}
      />

      {groupsQuery.isLoading ? (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
      ) : groupsQuery.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-surface p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            Không tải được ngân hàng câu hỏi
          </p>
          <p className="text-xs text-muted-foreground">
            {formatApiError(groupsQuery.error, "Đã xảy ra lỗi. Vui lòng thử lại.")}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="text-xs font-medium"
            onClick={() => groupsQuery.refetch()}
          >
            <IconRefresh data-icon="inline-start" aria-hidden />
            <span>Thử lại</span>
          </Button>
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={IconFolder}
          title="Chưa có nhóm câu hỏi nào"
          description="Thử thay đổi bộ lọc, hoặc tạo nhóm câu hỏi mới để bổ sung vào ngân hàng."
          action={
            <Button onClick={() => setOpen("new")}>
              <IconPlus data-icon="inline-start" aria-hidden /> Tạo nhóm câu hỏi
            </Button>
          }
        />
      ) : (
        <QuestionBankTable
          groups={groups}
          meta={meta}
          page={page}
          totalPages={totalPages}
          isDuplicatePending={createMutation.isPending}
          isDeletePending={deleteMutation.isPending}
          onOpenGroup={(id) => setOpen(id)}
          onDuplicate={handleDuplicate}
          onRequestDelete={setDeleteTarget}
          onPageChange={(nextPage) => setPage(nextPage)}
        />
      )}

      <QuestionBankSheet
        open={open}
        editing={editing}
        isSaving={createMutation.isPending || updateMutation.isPending}
        onClose={() => setOpen(null)}
        onSave={handleSave}
      />

      <QuestionBankDeleteDialog
        deleteTarget={deleteTarget}
        isPending={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
