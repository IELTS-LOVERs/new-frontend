"use client"

import * as React from "react"
import { IconSparkles } from "@tabler/icons-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  useSaveVocabularyMutation,
  useUpdateVocabularyMutation,
} from "@/features/vocabulary/hooks/use-vocabulary"
import { lookupDictionaryApi } from "@/lib/api/dictionary"
import { formatApiError } from "@/lib/api/error-messages"
import type { VocabularyItemDto, VocabularyPartOfSpeech } from "@/lib/api/types"

const POS_OPTIONS: Array<{ value: VocabularyPartOfSpeech; label: string }> = [
  { value: "noun", label: "Danh từ" },
  { value: "verb", label: "Động từ" },
  { value: "adjective", label: "Tính từ" },
  { value: "adverb", label: "Trạng từ" },
  { value: "phrase", label: "Cụm từ" },
  { value: "phrasal_verb", label: "Cụm động từ" },
  { value: "idiom", label: "Thành ngữ" },
  { value: "preposition", label: "Giới từ" },
  { value: "conjunction", label: "Liên từ" },
  { value: "other", label: "Khác" },
]

function normalizePos(raw?: string): VocabularyPartOfSpeech | "" {
  if (!raw) return ""
  const lower = raw.trim().toLowerCase()
  const direct = POS_OPTIONS.find((opt) => opt.value === lower)
  if (direct) return direct.value
  if (lower === "n") return "noun"
  if (lower === "v") return "verb"
  if (lower === "adj") return "adjective"
  if (lower === "adv") return "adverb"
  return ""
}

export interface AddWordDialogProps {
  open: boolean
  editingItem?: VocabularyItemDto | null
  onOpenChange: (open: boolean) => void
}

export function AddWordDialog({
  open,
  editingItem = null,
  onOpenChange,
}: AddWordDialogProps) {
  const formKey = editingItem?.id ?? (open ? "new-open" : "closed")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <AddWordDialogForm
          key={formKey}
          editingItem={editingItem}
          onOpenChange={onOpenChange}
        />
      </DialogContent>
    </Dialog>
  )
}

function AddWordDialogForm({
  editingItem,
  onOpenChange,
}: {
  editingItem: VocabularyItemDto | null
  onOpenChange: (open: boolean) => void
}) {
  const isEditing = Boolean(editingItem)
  const saveMutation = useSaveVocabularyMutation()
  const updateMutation = useUpdateVocabularyMutation()

  const [word, setWord] = React.useState(() => editingItem?.word ?? "")
  const [ipa, setIpa] = React.useState(() => editingItem?.ipa ?? "")
  const [partOfSpeech, setPartOfSpeech] = React.useState<
    VocabularyPartOfSpeech | ""
  >(() => editingItem?.partOfSpeech ?? "")
  const [meaningVi, setMeaningVi] = React.useState(
    () => editingItem?.meaningVi ?? ""
  )
  const [meaningEn, setMeaningEn] = React.useState(
    () => editingItem?.meaningEn ?? ""
  )
  const [contextSentence, setContextSentence] = React.useState(
    () => editingItem?.contextSentence ?? ""
  )
  const [tagsInput, setTagsInput] = React.useState(
    () => editingItem?.tags.join(", ") ?? ""
  )
  const [note, setNote] = React.useState(() => editingItem?.note ?? "")
  const [examplesText, setExamplesText] = React.useState(
    () => editingItem?.examples.join("\n") ?? ""
  )
  const [isAutoFilling, setIsAutoFilling] = React.useState(false)

  const handleAutoFill = async () => {
    const trimmed = word.trim()
    if (!trimmed) {
      toast.error("Vui lòng nhập từ vựng trước khi tự điền.")
      return
    }
    setIsAutoFilling(true)
    try {
      const res = await lookupDictionaryApi({ q: trimmed, dir: "en-vi" })
      if (!res.found) {
        toast.error("Chưa tìm thấy từ này trong từ điển mở.")
        return
      }
      setWord(res.headword || trimmed)
      if (res.ipa?.uk || res.ipa?.us) {
        setIpa(res.ipa.uk || res.ipa.us || "")
      }
      const firstSense = res.senses[0]
      if (firstSense) {
        const mappedPos = normalizePos(firstSense.pos)
        if (mappedPos) setPartOfSpeech(mappedPos)
        if (firstSense.meaningVi) setMeaningVi(firstSense.meaningVi)
        if (firstSense.meaningEn) setMeaningEn(firstSense.meaningEn)
      }
      const allExamples = res.senses
        .flatMap((s) => s.examples ?? [])
        .map((e) => e.trim())
        .filter(Boolean)
        .slice(0, 5)
      if (allExamples.length > 0) {
        setExamplesText(allExamples.join("\n"))
      }
      toast.success("Đã tự điền thông tin từ từ điển.")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tra cứu từ điển."))
    } finally {
      setIsAutoFilling(false)
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const cleanMeaning = meaningVi.trim()
    if (!cleanMeaning) {
      toast.error("Nghĩa tiếng Việt không được để trống.")
      return
    }

    const tags = Array.from(
      new Set(
        tagsInput
          .split(",")
          .map((t) => t.trim().toLowerCase().slice(0, 30))
          .filter(Boolean)
      )
    ).slice(0, 10)

    const examples = examplesText
      .split("\n")
      .map((line) => line.trim().slice(0, 300))
      .filter(Boolean)
      .slice(0, 5)

    try {
      if (editingItem) {
        await updateMutation.mutateAsync({
          id: editingItem.id,
          payload: {
            meaningVi: cleanMeaning,
            examples,
            tags,
            note: note.trim() ? note.trim() : null,
          },
        })
        toast.success(`Đã cập nhật từ "${editingItem.word}"`)
      } else {
        const cleanWord = word.trim()
        if (!cleanWord) {
          toast.error("Từ vựng không được để trống.")
          return
        }
        await saveMutation.mutateAsync({
          word: cleanWord,
          meaningVi: cleanMeaning,
          ...(ipa.trim() ? { ipa: ipa.trim() } : {}),
          ...(partOfSpeech ? { partOfSpeech } : {}),
          ...(meaningEn.trim() ? { meaningEn: meaningEn.trim() } : {}),
          ...(examples.length > 0 ? { examples } : {}),
          ...(contextSentence.trim()
            ? { contextSentence: contextSentence.trim() }
            : {}),
          ...(tags.length > 0 ? { tags } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
          source: { type: "manual" },
        })
        toast.success(`Đã thêm "${cleanWord}" vào Sổ từ vựng`)
      }
      onOpenChange(false)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể lưu từ vựng."))
    }
  }

  const isSubmitting = saveMutation.isPending || updateMutation.isPending

  return (
    <>
      <DialogHeader>
          <DialogTitle className="font-heading text-base font-bold">
            {isEditing ? `Chỉnh sửa: ${editingItem?.word}` : "Thêm từ vựng mới"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isEditing
              ? "Cập nhật nghĩa tiếng Việt, ví dụ, nhãn hoặc ghi chú cá nhân."
              : "Nhập từ mới hoặc tự điền nhanh nghĩa & phiên âm từ từ điển."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <FieldGroup>
            {!isEditing && (
              <Field>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor="vocab-word-input">Từ vựng *</FieldLabel>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isAutoFilling || !word.trim()}
                    onClick={() => void handleAutoFill()}
                  >
                    <IconSparkles size={13} aria-hidden />
                    <span>
                      {isAutoFilling ? "Đang tra..." : "Tự điền từ từ điển"}
                    </span>
                  </Button>
                </div>
                <Input
                  id="vocab-word-input"
                  value={word}
                  onChange={(e) => setWord(e.target.value)}
                  placeholder="VD: mitigate"
                  maxLength={120}
                  required
                />
              </Field>
            )}

            {!isEditing && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="vocab-ipa-input">Phiên âm IPA</FieldLabel>
                  <Input
                    id="vocab-ipa-input"
                    value={ipa}
                    onChange={(e) => setIpa(e.target.value)}
                    placeholder="/ˈmɪt.ɪ.ɡeɪt/"
                    maxLength={120}
                  />
                </Field>
                <Field>
                  <FieldLabel>Từ loại</FieldLabel>
                  <Select
                    value={partOfSpeech || "none"}
                    onValueChange={(val) =>
                      setPartOfSpeech(
                        val === "none" ? "" : (val as VocabularyPartOfSpeech)
                      )
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Chọn từ loại" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="none">Không chọn</SelectItem>
                        {POS_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            )}

            <Field>
              <FieldLabel htmlFor="vocab-meaning-vi">
                Nghĩa tiếng Việt *
              </FieldLabel>
              <Input
                id="vocab-meaning-vi"
                value={meaningVi}
                onChange={(e) => setMeaningVi(e.target.value)}
                placeholder="VD: làm giảm nhẹ, xoa dịu"
                maxLength={500}
                required
              />
            </Field>

            {!isEditing && (
              <Field>
                <FieldLabel htmlFor="vocab-context">Câu ngữ cảnh</FieldLabel>
                <Input
                  id="vocab-context"
                  value={contextSentence}
                  onChange={(e) => setContextSentence(e.target.value)}
                  placeholder="Câu chứa từ vựng trong bài đọc/nghe..."
                  maxLength={1000}
                />
              </Field>
            )}

            <Field>
              <FieldLabel htmlFor="vocab-examples">
                Ví dụ (mỗi dòng 1 câu, tối đa 5)
              </FieldLabel>
              <Textarea
                id="vocab-examples"
                value={examplesText}
                onChange={(e) => setExamplesText(e.target.value)}
                rows={2}
                placeholder="Green roofs mitigate urban heat."
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="vocab-tags">
                Nhãn (ngăn cách bởi dấu phẩy)
              </FieldLabel>
              <Input
                id="vocab-tags"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="environment, reading, task2"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="vocab-note">Ghi chú cá nhân</FieldLabel>
              <Textarea
                id="vocab-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                maxLength={1000}
                placeholder="Mẹo ghi nhớ, collocation thường gặp..."
              />
            </Field>
          </FieldGroup>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Huỷ
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Đang lưu..."
                : isEditing
                  ? "Lưu thay đổi"
                  : "Thêm vào sổ"}
            </Button>
          </DialogFooter>
        </form>
    </>
  )
}
