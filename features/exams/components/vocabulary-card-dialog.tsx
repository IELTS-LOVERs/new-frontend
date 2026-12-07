"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { MediaPicker } from "@/components/shared/media-picker"
import {
  IconAlertCircle,
  IconMusic,
  IconPhoto,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react"
import {
  VOCABULARY_PART_OF_SPEECH,
  type IExamVocabularyItem,
  type VocabularyPartOfSpeech,
} from "@/lib/api/types"

const MAX_EXAMPLES = 5
const MAX_SYNONYMS = 10
const MAX_ANTONYMS = 10

export const VOCABULARY_POS_LABELS: Record<VocabularyPartOfSpeech, string> = {
  noun: "Danh từ (noun)",
  verb: "Động từ (verb)",
  adjective: "Tính từ (adjective)",
  adverb: "Trạng từ (adverb)",
  phrase: "Cụm từ (phrase)",
  phrasal_verb: "Cụm động từ (phrasal verb)",
  idiom: "Thành ngữ (idiom)",
  preposition: "Giới từ (preposition)",
  conjunction: "Liên từ (conjunction)",
  other: "Khác (other)",
}

export interface VocabularyCardDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  card: IExamVocabularyItem | null
  onSave: (card: IExamVocabularyItem) => void
}

export function VocabularyCardDialog({
  open,
  onOpenChange,
  card,
  onSave,
}: VocabularyCardDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <VocabularyCardDialogBody
          key={card?._id ?? card?.word ?? "new-vocab-card"}
          card={card}
          onCancel={() => onOpenChange(false)}
          onSave={onSave}
        />
      )}
    </Dialog>
  )
}

function VocabularyCardDialogBody({
  card,
  onCancel,
  onSave,
}: {
  card: IExamVocabularyItem | null
  onCancel: () => void
  onSave: (card: IExamVocabularyItem) => void
}) {
  const [word, setWord] = React.useState(card?.word ?? "")
  const [partOfSpeech, setPartOfSpeech] = React.useState<string>(
    card?.partOfSpeech ?? "__none__"
  )
  const [phonetic, setPhonetic] = React.useState(card?.phonetic ?? "")
  const [meaning, setMeaning] = React.useState(card?.meaning ?? "")
  const [meaningEn, setMeaningEn] = React.useState(card?.meaningEn ?? "")
  const [contextSentence, setContextSentence] = React.useState(
    card?.contextSentence ?? ""
  )
  const [examples, setExamples] = React.useState<string[]>(
    card?.examples ? [...card.examples] : []
  )
  const [synonyms, setSynonyms] = React.useState<string[]>(
    card?.synonyms ? [...card.synonyms] : []
  )
  const [antonyms, setAntonyms] = React.useState<string[]>(
    card?.antonyms ? [...card.antonyms] : []
  )
  const [synonymInput, setSynonymInput] = React.useState("")
  const [antonymInput, setAntonymInput] = React.useState("")
  const [audioMediaId, setAudioMediaId] = React.useState<string | null>(
    card?.audioMediaId ?? null
  )
  const [audioUrl, setAudioUrl] = React.useState<string | null>(
    card?.audioUrl ?? null
  )
  const [imageMediaId, setImageMediaId] = React.useState<string | null>(
    card?.imageMediaId ?? null
  )
  const [imageUrl, setImageUrl] = React.useState<string | null>(
    card?.imageUrl ?? null
  )
  const [pickerType, setPickerType] = React.useState<"audio" | "image" | null>(
    null
  )
  const [validationError, setValidationError] = React.useState<string | null>(
    null
  )

  const handleAddExample = () => {
    if (examples.length >= MAX_EXAMPLES) return
    setExamples((prev) => [...prev, ""])
  }

  const handleUpdateExample = (index: number, value: string) => {
    setExamples((prev) => prev.map((ex, i) => (i === index ? value : ex)))
  }

  const handleRemoveExample = (index: number) => {
    setExamples((prev) => prev.filter((_, i) => i !== index))
  }

  const handleAddChip = (
    rawValue: string,
    current: string[],
    max: number,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    clearInput: () => void
  ) => {
    const trimmed = rawValue.trim()
    if (!trimmed) return
    if (current.length >= max) {
      setValidationError(`Tối đa ${max} mục cho danh sách này.`)
      return
    }
    if (current.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      clearInput()
      return
    }
    setValidationError(null)
    setter((prev) => [...prev, trimmed.slice(0, 60)])
    clearInput()
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const trimmedWord = word.trim()
    const trimmedMeaning = meaning.trim()
    if (!trimmedWord) {
      setValidationError("Vui lòng nhập từ vựng.")
      return
    }
    if (!trimmedMeaning) {
      setValidationError("Vui lòng nhập nghĩa tiếng Việt.")
      return
    }

    const cleanedExamples = examples
      .map((ex) => ex.trim())
      .filter(Boolean)
      .slice(0, MAX_EXAMPLES)
    const cleanedSynonyms = synonyms
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, MAX_SYNONYMS)
    const cleanedAntonyms = antonyms
      .map((a) => a.trim())
      .filter(Boolean)
      .slice(0, MAX_ANTONYMS)

    const nextCard: IExamVocabularyItem = {
      ...(card?._id ? { _id: card._id } : {}),
      word: trimmedWord,
      phonetic: phonetic.trim() || undefined,
      partOfSpeech:
        partOfSpeech !== "__none__"
          ? (partOfSpeech as VocabularyPartOfSpeech)
          : undefined,
      meaning: trimmedMeaning,
      meaningEn: meaningEn.trim() || undefined,
      contextSentence: contextSentence.trim() || undefined,
      examples: cleanedExamples.length > 0 ? cleanedExamples : undefined,
      synonyms: cleanedSynonyms.length > 0 ? cleanedSynonyms : undefined,
      antonyms: cleanedAntonyms.length > 0 ? cleanedAntonyms : undefined,
      audioMediaId: audioMediaId || undefined,
      ...(audioUrl ? { audioUrl } : {}),
      imageMediaId: imageMediaId || undefined,
      ...(imageUrl ? { imageUrl } : {}),
    }

    setValidationError(null)
    onSave(nextCard)
  }

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl sm:max-w-2xl">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <DialogHeader>
          <DialogTitle className="font-heading text-base font-semibold">
            Chi tiết thẻ từ vựng
          </DialogTitle>
          <DialogDescription className="text-xs">
            Bổ sung từ loại, phiên âm, nghĩa Anh–Việt, ví dụ, đồng/trái nghĩa và tệp phát âm hoặc ảnh minh họa.
          </DialogDescription>
        </DialogHeader>

        {validationError && (
          <Alert variant="destructive">
            <IconAlertCircle aria-hidden />
            <AlertDescription className="text-xs">{validationError}</AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="vocab-word" className="text-xs font-medium">
              Từ vựng <span className="text-destructive">*</span>
            </Label>
            <Input
              id="vocab-word"
              value={word}
              maxLength={120}
              required
              aria-invalid={Boolean(validationError && !word.trim())}
              onChange={(e) => {
                setWord(e.target.value)
                if (validationError) setValidationError(null)
              }}
              placeholder="Ví dụ: mitigate"
              className="h-9 text-xs font-medium"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="vocab-pos" className="text-xs font-medium">
              Từ loại
            </Label>
            <Select value={partOfSpeech} onValueChange={setPartOfSpeech}>
              <SelectTrigger
                id="vocab-pos"
                aria-label="Từ loại"
                className="h-9 w-full text-xs"
              >
                <SelectValue placeholder="Chọn từ loại" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="__none__" className="text-xs">
                    Chưa chọn từ loại
                  </SelectItem>
                  {VOCABULARY_PART_OF_SPEECH.map((pos) => (
                    <SelectItem key={pos} value={pos} className="text-xs">
                      {VOCABULARY_POS_LABELS[pos]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="vocab-phonetic" className="text-xs font-medium">
              Phiên âm (IPA)
            </Label>
            <Input
              id="vocab-phonetic"
              value={phonetic}
              maxLength={120}
              onChange={(e) => setPhonetic(e.target.value)}
              placeholder="/ˈmɪtɪɡeɪt/"
              className="h-9 font-mono text-xs"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="vocab-meaning" className="text-xs font-medium">
              Nghĩa tiếng Việt <span className="text-destructive">*</span>
            </Label>
            <Input
              id="vocab-meaning"
              value={meaning}
              maxLength={500}
              required
              aria-invalid={Boolean(validationError && !meaning.trim())}
              onChange={(e) => {
                setMeaning(e.target.value)
                if (validationError) setValidationError(null)
              }}
              placeholder="làm giảm nhẹ, xoa dịu"
              className="h-9 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="vocab-meaning-en" className="text-xs font-medium">
            Định nghĩa tiếng Anh
          </Label>
          <Input
            id="vocab-meaning-en"
            aria-label="Định nghĩa tiếng Anh"
            value={meaningEn}
            maxLength={500}
            onChange={(e) => setMeaningEn(e.target.value)}
            placeholder="make something less severe, harmful, or painful"
            className="h-9 text-xs"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="vocab-context" className="text-xs font-medium">
            Câu ngữ cảnh trong bài
          </Label>
          <Textarea
            id="vocab-context"
            rows={2}
            maxLength={1000}
            value={contextSentence}
            onChange={(e) => setContextSentence(e.target.value)}
            placeholder="Trích dẫn câu chứa từ vựng trong bài đọc hoặc bài nghe..."
            className="resize-y text-xs"
          />
        </div>

        <Separator />

        {/* Examples (<= 5) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs font-semibold">
              Câu ví dụ bổ sung ({examples.length}/{MAX_EXAMPLES})
            </Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={examples.length >= MAX_EXAMPLES}
              onClick={handleAddExample}
              className="h-7 text-xs"
            >
              <IconPlus data-icon="inline-start" aria-hidden />
              <span>Thêm ví dụ</span>
            </Button>
          </div>
          {examples.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border bg-bg-subtle px-3 py-2 text-xs text-muted-foreground">
              Chưa có câu ví dụ bổ sung. Tối đa {MAX_EXAMPLES} ví dụ.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {examples.map((ex, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    aria-label={`Ví dụ ${idx + 1}`}
                    value={ex}
                    maxLength={300}
                    onChange={(e) => handleUpdateExample(idx, e.target.value)}
                    placeholder={`Câu ví dụ ${idx + 1}...`}
                    className="h-8 flex-1 text-xs"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Xóa ví dụ ${idx + 1}`}
                    onClick={() => handleRemoveExample(idx)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <IconTrash />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Synonyms & Antonyms (<= 10 each) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-xl border border-border bg-bg-subtle p-3">
            <Label className="text-xs font-semibold">
              Từ đồng nghĩa ({synonyms.length}/{MAX_SYNONYMS})
            </Label>
            <div className="flex items-center gap-1.5">
              <Input
                aria-label="Thêm từ đồng nghĩa"
                value={synonymInput}
                maxLength={60}
                onChange={(e) => setSynonymInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleAddChip(
                      synonymInput,
                      synonyms,
                      MAX_SYNONYMS,
                      setSynonyms,
                      () => setSynonymInput("")
                    )
                  }
                }}
                placeholder="Nhập từ đồng nghĩa..."
                className="h-8 flex-1 text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={synonyms.length >= MAX_SYNONYMS || !synonymInput.trim()}
                onClick={() =>
                  handleAddChip(
                    synonymInput,
                    synonyms,
                    MAX_SYNONYMS,
                    setSynonyms,
                    () => setSynonymInput("")
                  )
                }
                className="h-8 text-xs"
              >
                Thêm đồng nghĩa
              </Button>
            </div>
            {synonyms.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">
                Chưa có từ đồng nghĩa.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {synonyms.map((syn, idx) => (
                  <Badge key={syn} variant="secondary" className="gap-1 pr-1 text-xs">
                    <span>{syn}</span>
                    <button
                      type="button"
                      aria-label={`Xóa đồng nghĩa ${syn}`}
                      onClick={() =>
                        setSynonyms((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="rounded-sm p-0.5 text-muted-foreground hover:text-destructive"
                    >
                      <IconX size={12} aria-hidden />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-border bg-bg-subtle p-3">
            <Label className="text-xs font-semibold">
              Từ trái nghĩa ({antonyms.length}/{MAX_ANTONYMS})
            </Label>
            <div className="flex items-center gap-1.5">
              <Input
                aria-label="Thêm từ trái nghĩa"
                value={antonymInput}
                maxLength={60}
                onChange={(e) => setAntonymInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleAddChip(
                      antonymInput,
                      antonyms,
                      MAX_ANTONYMS,
                      setAntonyms,
                      () => setAntonymInput("")
                    )
                  }
                }}
                placeholder="Nhập từ trái nghĩa..."
                className="h-8 flex-1 text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={antonyms.length >= MAX_ANTONYMS || !antonymInput.trim()}
                onClick={() =>
                  handleAddChip(
                    antonymInput,
                    antonyms,
                    MAX_ANTONYMS,
                    setAntonyms,
                    () => setAntonymInput("")
                  )
                }
                className="h-8 text-xs"
              >
                Thêm trái nghĩa
              </Button>
            </div>
            {antonyms.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">
                Chưa có từ trái nghĩa.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {antonyms.map((ant, idx) => (
                  <Badge key={ant} variant="secondary" className="gap-1 pr-1 text-xs">
                    <span>{ant}</span>
                    <button
                      type="button"
                      aria-label={`Xóa trái nghĩa ${ant}`}
                      onClick={() =>
                        setAntonyms((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="rounded-sm p-0.5 text-muted-foreground hover:text-destructive"
                    >
                      <IconX size={12} aria-hidden />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        <Separator />

        {/* Audio & Image Media */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-xl border border-border bg-bg-subtle p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <IconMusic size={14} className="text-primary" aria-hidden />
                <span>Audio phát âm</span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPickerType("audio")}
                className="h-7 text-xs"
              >
                Chọn audio phát âm
              </Button>
            </div>
            {audioMediaId ? (
              <div className="flex flex-col gap-2">
                {audioUrl ? (
                  <audio controls src={audioUrl} className="h-8 w-full" />
                ) : (
                  <Badge variant="info" className="font-mono text-[11px]">
                    Đã gắn audio ({audioMediaId.slice(-6)})
                  </Badge>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAudioMediaId(null)
                    setAudioUrl(null)
                  }}
                  className="h-7 self-start text-xs text-destructive"
                >
                  <IconTrash data-icon="inline-start" aria-hidden />
                  Xóa audio
                </Button>
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Chưa có file âm thanh (mặc định dùng giọng đọc trình duyệt).
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-border bg-bg-subtle p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <IconPhoto size={14} className="text-primary" aria-hidden />
                <span>Ảnh minh họa</span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPickerType("image")}
                className="h-7 text-xs"
              >
                Chọn ảnh minh họa
              </Button>
            </div>
            {imageMediaId ? (
              <div className="flex items-center gap-2.5">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt={word.trim() || "Ảnh minh họa từ vựng"}
                    className="size-12 rounded-lg border border-border object-cover"
                  />
                ) : (
                  <Badge variant="info" className="font-mono text-[11px]">
                    Đã gắn ảnh ({imageMediaId.slice(-6)})
                  </Badge>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setImageMediaId(null)
                    setImageUrl(null)
                  }}
                  className="h-7 text-xs text-destructive"
                >
                  <IconTrash data-icon="inline-start" aria-hidden />
                  Xóa ảnh
                </Button>
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Chưa có ảnh minh họa cho thẻ từ vựng này.
              </p>
            )}
          </div>
        </div>

        <DialogFooter className="border-t border-border pt-3">
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>
            Hủy
          </Button>
          <Button type="submit" variant="default" size="sm">
            Lưu thẻ từ vựng
          </Button>
        </DialogFooter>
      </form>

      {pickerType && (
        <MediaPicker
          open={Boolean(pickerType)}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setPickerType(null)
          }}
          type={pickerType}
          onSelect={(asset) => {
            if (pickerType === "audio") {
              setAudioMediaId(asset.id)
              setAudioUrl(asset.url)
            } else if (pickerType === "image") {
              setImageMediaId(asset.id)
              setImageUrl(asset.url)
            }
            setPickerType(null)
          }}
        />
      )}
    </DialogContent>
  )
}
