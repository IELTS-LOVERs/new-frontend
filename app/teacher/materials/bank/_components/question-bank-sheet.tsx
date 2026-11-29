"use client"

import dynamic from "next/dynamic"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { CreateBankGroupPayload } from "@/lib/api/questions"
import type { BankQuestionGroup } from "@/lib/api/types"
import { GroupPreview } from "./question-bank-preview"

const BankGroupForm = dynamic(
  () => import("@/features/questions/bank-group-form").then((m) => m.BankGroupForm),
  {
    loading: () => <Skeleton className="h-96 w-full" />,
    ssr: false,
  }
)

export interface QuestionBankSheetProps {
  open: string
  editing: BankQuestionGroup | null
  isSaving: boolean
  onClose: () => void
  onSave: (payload: CreateBankGroupPayload) => void
}

export function QuestionBankSheet({
  open,
  editing,
  isSaving,
  onClose,
  onSave,
}: QuestionBankSheetProps) {
  return (
    <Sheet
      open={open !== ""}
      onOpenChange={(v) => {
        if (!v && !isSaving) onClose()
      }}
    >
      <SheetContent
        className="w-full overflow-y-auto sm:max-w-2xl"
        onEscapeKeyDown={(e) => {
          if (isSaving) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (isSaving) e.preventDefault()
        }}
      >
        <SheetHeader>
          <SheetTitle className="font-heading text-lg font-bold">
            {open === "new" ? "Tạo nhóm câu hỏi" : "Chi tiết nhóm câu hỏi"}
          </SheetTitle>
          <SheetDescription className="text-xs">
            {open === "new"
              ? "Chọn dạng câu hỏi rồi soạn nội dung để lưu vào ngân hàng."
              : "Chỉnh sửa nhóm câu hỏi hoặc xem trước như học sinh."}
          </SheetDescription>
        </SheetHeader>
        <div className="px-6 pb-24">
          <Tabs defaultValue="edit">
            <TabsList className="mb-4">
              <TabsTrigger value="edit" className="text-xs">
                Sửa
              </TabsTrigger>
              <TabsTrigger value="preview" className="text-xs">
                Xem như học sinh
              </TabsTrigger>
            </TabsList>
            <TabsContent value="edit">
              <BankGroupForm
                key={open}
                initial={editing}
                onSave={onSave}
                submitLabel={
                  isSaving
                    ? "Đang lưu…"
                    : open === "new"
                      ? "Tạo nhóm câu hỏi"
                      : "Cập nhật"
                }
              />
            </TabsContent>
            <TabsContent value="preview" className="flex flex-col gap-4">
              {editing ? (
                <GroupPreview group={editing} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Lưu nhóm câu hỏi trước để xem trước.
                </p>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  )
}

export interface QuestionBankDeleteDialogProps {
  deleteTarget: BankQuestionGroup | null
  isPending: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
}

export function QuestionBankDeleteDialog({
  deleteTarget,
  isPending,
  onClose,
  onConfirm,
}: QuestionBankDeleteDialogProps) {
  return (
    <AlertDialog
      open={!!deleteTarget}
      onOpenChange={(next) => {
        if (!next && !isPending) onClose()
      }}
    >
      <AlertDialogContent
        onEscapeKeyDown={(e) => {
          if (isPending) e.preventDefault()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Xoá nhóm câu hỏi?</AlertDialogTitle>
          <AlertDialogDescription>
            Hành động này sẽ xoá vĩnh viễn nhóm câu hỏi khỏi ngân hàng. Các đề thi
            đang dùng bản sao sẽ không bị ảnh hưởng.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Huỷ</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault()
              void onConfirm()
            }}
          >
            {isPending ? "Đang xoá..." : "Xoá nhóm câu hỏi"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
