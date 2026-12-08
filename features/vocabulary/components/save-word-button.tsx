"use client"

import * as React from "react"
import Link from "next/link"
import { QueryClientContext, useQueryClient } from "@tanstack/react-query"
import { IconCheck, IconCrown, IconPlus } from "@tabler/icons-react"
import { toast } from "sonner"
import { Button, type ButtonProps } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useVocabularyExistsQuery } from "@/features/vocabulary/hooks/use-vocabulary"
import { normalizeLexeme } from "@/features/vocabulary/lib/sm2"
import { ApiError } from "@/lib/api/client"
import { formatApiError } from "@/lib/api/error-messages"
import { queryKeys } from "@/lib/api/query-keys"
import type { SaveVocabularyPayload } from "@/lib/api/types"
import { saveVocabularyApi } from "@/lib/api/vocabulary"
import { cn } from "@/lib/utils"

export interface SaveWordButtonProps {
  word: string
  payload: SaveVocabularyPayload
  initialSaved?: boolean
  checkExists?: boolean
  size?: ButtonProps["size"]
  variant?: ButtonProps["variant"]
  className?: string
  onSaved?: () => void
  onPremiumRequired?: () => void
}

function isPremiumRequiredError(error: unknown): boolean {
  return error instanceof ApiError && error.code === "PREMIUM_REQUIRED"
}

export function SaveWordButton(props: SaveWordButtonProps) {
  const queryClient = React.useContext(QueryClientContext)
  if (queryClient) {
    return <SaveWordButtonWithQuery {...props} />
  }
  return <SaveWordButtonBody {...props} existsFromQuery={false} />
}

function SaveWordButtonWithQuery(props: SaveWordButtonProps) {
  const queryClient = useQueryClient()
  const shouldCheck =
    props.checkExists === true &&
    props.initialSaved === undefined &&
    Boolean(props.word.trim())

  const existsQuery = useVocabularyExistsQuery(
    shouldCheck ? [props.word] : [],
    shouldCheck
  )

  const key = normalizeLexeme(props.word)
  const existsFromQuery = Boolean(
    key && existsQuery.data?.saved.includes(key)
  )

  const handleSavedSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.vocabulary.all })
    props.onSaved?.()
  }

  return (
    <SaveWordButtonBody
      {...props}
      existsFromQuery={existsFromQuery}
      onSaved={handleSavedSuccess}
    />
  )
}

function SaveWordButtonBody({
  word,
  payload,
  initialSaved,
  size = "sm",
  variant = "outline",
  className,
  existsFromQuery,
  onSaved,
  onPremiumRequired,
}: SaveWordButtonProps & { existsFromQuery: boolean }) {
  const [optimisticSaved, setOptimisticSaved] = React.useState<boolean | null>(
    null
  )
  const [isSaving, setIsSaving] = React.useState(false)
  const [proOpen, setProOpen] = React.useState(false)

  const isSaved = optimisticSaved ?? initialSaved ?? existsFromQuery

  const handleClick = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    if (isSaved || isSaving) return

    setOptimisticSaved(true)
    setIsSaving(true)

    try {
      const res = await saveVocabularyApi(payload)
      toast.success(
        res.created
          ? `Đã lưu "${word}" vào Sổ từ vựng`
          : `"${word}" đã có trong Sổ từ vựng`
      )
      onSaved?.()
    } catch (error) {
      setOptimisticSaved(null)
      if (isPremiumRequiredError(error)) {
        if (onPremiumRequired) {
          onPremiumRequired()
        } else {
          setProOpen(true)
        }
      } else {
        toast.error(formatApiError(error, "Không thể lưu từ vựng."))
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <>
      <Button
        type="button"
        variant={isSaved ? "secondary" : variant}
        size={size}
        disabled={isSaved || isSaving}
        aria-label={isSaved ? `Đã lưu ${word}` : `Lưu từ ${word}`}
        data-saved={isSaved ? "true" : "false"}
        onClick={(e) => void handleClick(e)}
        className={cn(
          "gap-1 font-medium whitespace-nowrap",
          isSaved &&
            "border-transparent bg-status-success-muted text-status-success-foreground opacity-100 disabled:opacity-100",
          className
        )}
      >
        {isSaved ? (
          <>
            <IconCheck size={13} aria-hidden />
            <span>Đã lưu</span>
          </>
        ) : (
          <>
            <IconPlus size={13} aria-hidden />
            <span>Lưu từ</span>
          </>
        )}
      </Button>

      <Dialog open={proOpen} onOpenChange={setProOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <div className="mx-auto flex size-10 items-center justify-center rounded-lg bg-status-warning-muted text-status-warning-foreground">
              <IconCrown size={20} aria-hidden />
            </div>
            <DialogTitle className="text-center font-heading text-base font-semibold">
              Tính năng dành cho Tài khoản Nâng cao
            </DialogTitle>
            <DialogDescription className="text-center text-xs">
              Lưu từ mới vào Sổ từ vựng cá nhân và ôn tập Flashcard SM-2 yêu cầu
              Tài khoản Nâng cao. Bạn vẫn có thể xem lại các từ đã lưu trước đây.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-center">
            <Button type="button" variant="outline" size="sm" onClick={() => setProOpen(false)}>
              Đã hiểu
            </Button>
            <Button size="sm" asChild onClick={() => setProOpen(false)}>
              <Link href="/student/upgrade">Nâng cấp PRO</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
