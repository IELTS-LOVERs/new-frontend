"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { reorderCurriculumApi, type ReorderCurriculumItemPayload } from "@/lib/api/exams"
import { queryKeys } from "@/lib/api/query-keys"

export function useCurriculumReorderMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (items: ReorderCurriculumItemPayload[]) => reorderCurriculumApi(items),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.collections.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.exams.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.practice.all })
    },
  })
}
