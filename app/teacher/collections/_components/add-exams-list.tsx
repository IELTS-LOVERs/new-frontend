"use client"

import { IconRefresh } from "@tabler/icons-react"
import { SkillBadges } from "@/components/shared/skill-badges"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { formatApiError } from "@/lib/api/error-messages"
import type { CollectionDetailExam, ExamListItem } from "@/lib/api/types"
import { cn } from "@/lib/utils"

export interface AddExamsListProps {
  isLoading: boolean
  isError: boolean
  error: unknown
  items: ExamListItem[] | undefined
  selectedExamIds: string[]
  existingExams: CollectionDetailExam[]
  onRetry: () => void
  onToggleExamId: (examId: string) => void
}

export function AddExamsList({
  isLoading,
  isError,
  error,
  items,
  selectedExamIds,
  existingExams,
  onRetry,
  onToggleExamId,
}: AddExamsListProps) {
  return (
    <div className="max-h-[300px] flex-1 divide-y overflow-y-auto rounded-md border">
      {isLoading ? (
        <div className="flex flex-col gap-2 p-4">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-2 p-6 text-center">
          <p className="text-xs font-medium text-destructive">
            Không tải được danh sách đề thi
          </p>
          <p className="text-[11px] text-muted-foreground">
            {formatApiError(error, "Vui lòng thử lại.")}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-xs"
            onClick={onRetry}
          >
            <IconRefresh className="size-3" />
            Thử lại
          </Button>
        </div>
      ) : !items || items.length === 0 ? (
        <div className="p-6 text-center text-xs text-muted-foreground">
          Không tìm thấy bài thi phù hợp.
        </div>
      ) : (
        items.map((ex) => {
          const isSelected = selectedExamIds.includes(ex.id)
          const isAlreadyInCollection = existingExams.some(
            (e) => e._id === ex.id
          )
          const skills = ex.skills || []

          return (
            <div
              key={ex.id}
              onClick={() => onToggleExamId(ex.id)}
              className={cn(
                "flex cursor-pointer items-center gap-3 p-2.5 text-xs transition-colors",
                isSelected
                  ? "border-l-4 border-l-primary bg-primary/5"
                  : "hover:bg-muted/40"
              )}
            >
              <Checkbox
                checked={isSelected}
                onClick={(e) => e.stopPropagation()}
                onCheckedChange={() => onToggleExamId(ex.id)}
              />
              <div className="min-w-0 flex-1">
                <div className="mb-0.5 flex flex-wrap items-center gap-2">
                  <Badge
                    variant={ex.kind === "practice" ? "secondary" : "outline"}
                    className="py-0 text-[10px]"
                  >
                    {ex.kind === "practice" ? "Luyện tập" : "Đề thi"}
                  </Badge>
                  <SkillBadges skills={skills} />
                  {isAlreadyInCollection && (
                    <Badge variant="secondary" className="py-0 text-[10px]">
                      Đang trong bộ này
                    </Badge>
                  )}
                  {ex.curriculum?.collectionName && !isAlreadyInCollection && (
                    <Badge
                      variant="outline"
                      className="py-0 text-[10px] text-muted-foreground"
                    >
                      {ex.curriculum.collectionName}
                    </Badge>
                  )}
                </div>
                <div className="truncate font-medium text-foreground">
                  {ex.title}
                </div>
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}
