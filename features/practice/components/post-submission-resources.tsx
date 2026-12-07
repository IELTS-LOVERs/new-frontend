"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { QueryClientContext, useQueryClient } from "@tanstack/react-query"
import {
  IconBook,
  IconBookmarkPlus,
  IconCheck,
  IconExternalLink,
  IconFile,
  IconNotes,
  IconPlayerStop,
  IconVideo,
  IconVolume,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { Badge, type BadgeProps } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ExamImage } from "@/features/exam-engine/components/exam-media"
import { RichDocView } from "@/features/rich-text/render"
import { SaveWordButton } from "@/features/vocabulary/components/save-word-button"
import { useVocabularyExistsQuery } from "@/features/vocabulary/hooks/use-vocabulary"
import { normalizeLexeme } from "@/features/vocabulary/lib/sm2"
import { useAttemptResultQuery } from "@/hooks/use-attempts"
import { formatApiError } from "@/lib/api/error-messages"
import { queryKeys } from "@/lib/api/query-keys"
import type {
  IExamPostSubmissionResources,
  SaveVocabularyPayload,
  VocabularyPartOfSpeech,
} from "@/lib/api/types"
import { bulkSaveVocabularyApi } from "@/lib/api/vocabulary"
import { cn } from "@/lib/utils"

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/

interface PostSubmissionResourcesProps {
  resources: IExamPostSubmissionResources
  richMedia?: Record<string, string>
  examId?: string
  attemptId?: string
  className?: string
}

const POS_BADGE_META: Record<
  VocabularyPartOfSpeech,
  { label: string; variant: BadgeProps["variant"] }
> = {
  noun: { label: "Danh từ", variant: "categoryBlue" },
  verb: { label: "Động từ", variant: "categoryTeal" },
  adjective: { label: "Tính từ", variant: "categoryGreen" },
  adverb: { label: "Trạng từ", variant: "categoryCyan" },
  phrase: { label: "Cụm từ", variant: "categoryOrange" },
  phrasal_verb: { label: "Cụm động từ", variant: "categoryYellow" },
  idiom: { label: "Thành ngữ", variant: "categoryPink" },
  preposition: { label: "Giới từ", variant: "categoryGray" },
  conjunction: { label: "Liên từ", variant: "categoryPurple" },
  other: { label: "Khác", variant: "neutral" },
}

function formatFileSize(bytes?: number | null): string | null {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) {
    return null
  }
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function parseVideoEmbedUrl(url: string): string | null {
  if (!url) return null

  try {
    const parsed = new URL(url)

    if (parsed.hostname.includes("youtube.com")) {
      const v = parsed.searchParams.get("v")
      if (v) return `https://www.youtube-nocookie.com/embed/${v}`
      if (parsed.pathname.startsWith("/embed/")) {
        return `https://www.youtube-nocookie.com${parsed.pathname}`
      }
    }
    if (parsed.hostname.includes("youtu.be")) {
      const v = parsed.pathname.slice(1)
      if (v) return `https://www.youtube-nocookie.com/embed/${v}`
    }

    if (parsed.hostname.includes("vimeo.com")) {
      const parts = parsed.pathname.split("/").filter(Boolean)
      const last = parts[parts.length - 1]
      if (last && /^\d+$/.test(last)) {
        return `https://player.vimeo.com/video/${last}`
      }
    }
  } catch {
    return null
  }

  return null
}

function hasRichDocContent(doc: IExamPostSubmissionResources["solutionNotesDoc"]): boolean {
  return Boolean(doc && Array.isArray(doc.content) && doc.content.length > 0)
}

export function PostSubmissionResources(props: PostSubmissionResourcesProps) {
  const queryClient = React.useContext(QueryClientContext)
  if (queryClient) {
    return <PostSubmissionResourcesWithQuery {...props} />
  }
  return (
    <PostSubmissionResourcesBody
      {...props}
      resolvedExamId={props.examId}
      resolvedAttemptId={props.attemptId}
      savedKeys={[]}
    />
  )
}

function PostSubmissionResourcesWithQuery(props: PostSubmissionResourcesProps) {
  const queryClient = useQueryClient()
  const routeParams = useParams<{ attemptId?: string }>()
  const resolvedAttemptId = props.attemptId ?? routeParams?.attemptId
  const resultQuery = useAttemptResultQuery(
    resolvedAttemptId ?? "",
    Boolean(resolvedAttemptId && !props.examId)
  )
  const resolvedExamId = props.examId ?? resultQuery.data?.examId
  const words = React.useMemo(
    () => (props.resources.vocabularyItems ?? []).map((v) => v.word),
    [props.resources.vocabularyItems]
  )
  const existsQuery = useVocabularyExistsQuery(
    words,
    Boolean(resolvedExamId && words.length > 0)
  )

  return (
    <PostSubmissionResourcesBody
      {...props}
      resolvedExamId={resolvedExamId}
      resolvedAttemptId={resolvedAttemptId}
      savedKeys={existsQuery.data?.saved ?? []}
      onBulkSaved={() => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.vocabulary.all })
      }}
    />
  )
}

function PostSubmissionResourcesBody({
  resources,
  richMedia,
  resolvedExamId,
  resolvedAttemptId,
  savedKeys,
  onBulkSaved,
  className,
}: PostSubmissionResourcesProps & {
  resolvedExamId?: string
  resolvedAttemptId?: string
  savedKeys: string[]
  onBulkSaved?: () => void
}) {
  const {
    solutionVideoUrl,
    solutionDocumentUrl,
    solutionDocumentMeta,
    solutionNotes,
    solutionNotesDoc,
    vocabularyItems,
  } = resources

  const [playingKey, setPlayingKey] = React.useState<string | null>(null)
  const [bulkSaving, setBulkSaving] = React.useState(false)
  const [bulkDone, setBulkDone] = React.useState(false)
  const audioRef = React.useRef<HTMLAudioElement | null>(null)
  const savedKeySet = React.useMemo(() => new Set(savedKeys), [savedKeys])

  const stopPlayback = React.useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis?.cancel?.()
    }
    setPlayingKey(null)
  }, [])

  React.useEffect(() => stopPlayback, [stopPlayback])

  const speakFallback = React.useCallback(
    (word: string, itemKey: string) => {
      if (
        typeof window === "undefined" ||
        !("speechSynthesis" in window) ||
        typeof SpeechSynthesisUtterance === "undefined"
      ) {
        setPlayingKey(null)
        return
      }
      try {
        window.speechSynthesis.cancel?.()
        const utterance = new SpeechSynthesisUtterance(word)
        utterance.lang = "en-US"
        utterance.onend = () => setPlayingKey((curr) => (curr === itemKey ? null : curr))
        utterance.onerror = () => setPlayingKey((curr) => (curr === itemKey ? null : curr))
        setPlayingKey(itemKey)
        window.speechSynthesis.speak(utterance)
      } catch {
        setPlayingKey(null)
      }
    },
    []
  )

  const handlePlayVocabAudio = React.useCallback(
    (itemKey: string, word: string, audioUrl?: string | null) => {
      if (playingKey === itemKey) {
        stopPlayback()
        return
      }
      stopPlayback()

      if (audioUrl && typeof Audio !== "undefined") {
        try {
          const audio = new Audio(audioUrl)
          audioRef.current = audio
          setPlayingKey(itemKey)
          audio.onended = () => {
            if (audioRef.current === audio) audioRef.current = null
            setPlayingKey((curr) => (curr === itemKey ? null : curr))
          }
          audio.onerror = () => {
            if (audioRef.current === audio) audioRef.current = null
            speakFallback(word, itemKey)
          }
          const result = audio.play()
          if (result && typeof result.catch === "function") {
            result.catch(() => {
              if (audioRef.current === audio) audioRef.current = null
              speakFallback(word, itemKey)
            })
          }
          return
        } catch {
          // Fall through to speechSynthesis
        }
      }

      speakFallback(word, itemKey)
    },
    [playingKey, speakFallback, stopPlayback]
  )

  const embedUrl = solutionVideoUrl ? parseVideoEmbedUrl(solutionVideoUrl) : null
  const uploadedDocHref = solutionDocumentMeta?.url || solutionDocumentUrl || null
  const uploadedDocSize = formatFileSize(solutionDocumentMeta?.size)
  const hasSeparateExternalLink = Boolean(
    solutionDocumentUrl &&
      solutionDocumentMeta?.url &&
      solutionDocumentUrl !== solutionDocumentMeta.url
  )
  const hasNotesDoc = hasRichDocContent(solutionNotesDoc)
  const hasNotes = hasNotesDoc || Boolean(solutionNotes?.trim())
  const hasDocument = Boolean(uploadedDocHref)
  const hasVocab = Array.isArray(vocabularyItems) && vocabularyItems.length > 0
  const hasContent = Boolean(solutionVideoUrl || hasDocument || hasNotes || hasVocab)

  const canSaveToVocab = Boolean(
    resolvedExamId && OBJECT_ID_REGEX.test(resolvedExamId)
  )
  const bulkCardIds = React.useMemo(
    () =>
      (vocabularyItems ?? [])
        .map((v) => String(v._id ?? ""))
        .filter((id) => OBJECT_ID_REGEX.test(id)),
    [vocabularyItems]
  )
  const allSaved =
    bulkDone ||
    (hasVocab &&
      vocabularyItems!.every((v) => savedKeySet.has(normalizeLexeme(v.word))))

  const handleBulkSave = async () => {
    if (!canSaveToVocab || !resolvedExamId || bulkCardIds.length === 0 || bulkSaving) {
      return
    }
    setBulkSaving(true)
    try {
      const res = await bulkSaveVocabularyApi({
        source: {
          type: "post_resources",
          examId: resolvedExamId,
          ...(resolvedAttemptId && OBJECT_ID_REGEX.test(resolvedAttemptId)
            ? { attemptId: resolvedAttemptId }
            : {}),
        },
        cardIds: bulkCardIds.slice(0, 50),
      })
      setBulkDone(true)
      toast.success(
        res.created > 0
          ? `Đã lưu ${res.created} từ mới vào Sổ từ vựng`
          : "Tất cả từ vựng đã có trong Sổ từ vựng"
      )
      onBulkSaved?.()
    } catch (error) {
      toast.error(formatApiError(error, "Không thể lưu danh sách từ vựng."))
    } finally {
      setBulkSaving(false)
    }
  }

  if (!hasContent) return null

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {solutionVideoUrl && (
        <Card>
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="flex items-center gap-2">
              <IconVideo size={18} className="text-primary" aria-hidden />
              <span>Video bài giảng &amp; giải chi tiết</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {embedUrl ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-black">
                <iframe
                  src={embedUrl}
                  title="Video giải chi tiết"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full border-0"
                />
              </div>
            ) : (
              <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-bg-subtle/40 p-3.5 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    Video hướng dẫn
                  </p>
                  <p className="max-w-md truncate text-xs text-muted-foreground">
                    {solutionVideoUrl}
                  </p>
                </div>
                <Button asChild size="sm" variant="outline" className="self-start sm:self-auto">
                  <a
                    href={solutionVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>Mở video</span>
                    <IconExternalLink data-icon="inline-end" aria-hidden />
                  </a>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {(hasDocument || hasNotes) && (
        <Card>
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="flex items-center gap-2">
              <IconNotes size={18} className="text-primary" aria-hidden />
              <span>Ghi chú &amp; Tài liệu giải thích</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {uploadedDocHref && (
              <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-bg-subtle/40 p-3.5 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                    <IconFile size={16} aria-hidden />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {solutionDocumentMeta?.originalName || "Tài liệu đáp án chi tiết"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {uploadedDocSize ? (
                        <>
                          <span>Tài liệu đính kèm · </span>
                          <span className="font-mono tabular-nums">{uploadedDocSize}</span>
                        </>
                      ) : (
                        "Tải về hoặc xem trực tuyến tài liệu hướng dẫn giải"
                      )}
                    </p>
                  </div>
                </div>
                <Button asChild size="sm" className="self-start sm:self-auto">
                  <a
                    href={uploadedDocHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>Xem tài liệu</span>
                    <IconExternalLink data-icon="inline-end" aria-hidden />
                  </a>
                </Button>
              </div>
            )}

            {hasSeparateExternalLink && solutionDocumentUrl && (
              <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-bg-subtle/40 p-3.5 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                    <IconExternalLink size={16} aria-hidden />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      Liên kết tài liệu tham khảo
                    </p>
                    <p className="max-w-md truncate text-xs text-muted-foreground">
                      {solutionDocumentUrl}
                    </p>
                  </div>
                </div>
                <Button asChild size="sm" variant="outline" className="self-start sm:self-auto">
                  <a
                    href={solutionDocumentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>Mở liên kết</span>
                    <IconExternalLink data-icon="inline-end" aria-hidden />
                  </a>
                </Button>
              </div>
            )}

            {hasNotesDoc ? (
              <div className="rounded-lg border border-border bg-bg-subtle/30 p-3.5 text-xs leading-relaxed text-foreground sm:text-sm">
                <RichDocView doc={solutionNotesDoc} richMedia={richMedia} />
              </div>
            ) : (
              solutionNotes && (
                <div className="rounded-lg border border-border bg-bg-subtle/30 p-3.5 text-xs leading-relaxed whitespace-pre-line text-foreground sm:text-sm">
                  {solutionNotes}
                </div>
              )
            )}
          </CardContent>
        </Card>
      )}

      {hasVocab && (
        <section
          data-slot="post-submission-vocabulary"
          className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]"
        >
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
            <h2 className="flex items-center gap-2 font-heading text-base font-semibold leading-tight text-foreground">
              <IconBook size={18} className="text-primary" aria-hidden />
              <span>Từ vựng ngữ cảnh trọng tâm</span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {canSaveToVocab && bulkCardIds.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant={allSaved ? "secondary" : "outline"}
                  disabled={bulkSaving || allSaved}
                  onClick={() => void handleBulkSave()}
                  className={cn(
                    allSaved &&
                      "border-transparent bg-status-success-muted text-status-success-foreground opacity-100 disabled:opacity-100"
                  )}
                >
                  {allSaved ? (
                    <>
                      <IconCheck size={13} aria-hidden />
                      <span>Đã lưu tất cả</span>
                    </>
                  ) : (
                    <>
                      <IconBookmarkPlus size={13} aria-hidden />
                      <span>{bulkSaving ? "Đang lưu..." : "Lưu tất cả"}</span>
                    </>
                  )}
                </Button>
              )}
              <Badge variant="secondary" className="shrink-0 font-mono tabular-nums">
                {vocabularyItems!.length} từ vựng
              </Badge>
            </div>
          </header>

          <div className="divide-y divide-border">
            {vocabularyItems!.map((item, idx) => {
              const itemKey = String(item._id ?? `${item.word}-${idx}`)
              const posMeta = item.partOfSpeech
                ? POS_BADGE_META[item.partOfSpeech]
                : null
              const isPlaying = playingKey === itemKey
              const resolvedImageUrl =
                item.imageUrl ||
                (item.imageMediaId ? richMedia?.[item.imageMediaId] : undefined)
              const resolvedAudioUrl =
                item.audioUrl ||
                (item.audioMediaId ? richMedia?.[item.audioMediaId] : undefined)
              const hasExamples =
                Array.isArray(item.examples) && item.examples.length > 0
              const hasSynonyms =
                Array.isArray(item.synonyms) && item.synonyms.length > 0
              const hasAntonyms =
                Array.isArray(item.antonyms) && item.antonyms.length > 0
              const rawCardId = item._id ? String(item._id) : ""
              const isItemSaved =
                bulkDone || savedKeySet.has(normalizeLexeme(item.word))

              const savePayload: SaveVocabularyPayload | null = canSaveToVocab && resolvedExamId
                ? OBJECT_ID_REGEX.test(rawCardId)
                  ? {
                      source: {
                        type: "post_resources",
                        examId: resolvedExamId,
                        cardId: rawCardId,
                        ...(resolvedAttemptId &&
                        OBJECT_ID_REGEX.test(resolvedAttemptId)
                          ? { attemptId: resolvedAttemptId }
                          : {}),
                      },
                      ...(item.contextSentence
                        ? { contextSentence: item.contextSentence }
                        : {}),
                    }
                  : {
                      word: item.word,
                      meaningVi: item.meaning,
                      ...(item.phonetic ? { ipa: item.phonetic } : {}),
                      ...(item.partOfSpeech
                        ? { partOfSpeech: item.partOfSpeech }
                        : {}),
                      ...(item.meaningEn ? { meaningEn: item.meaningEn } : {}),
                      ...(item.examples ? { examples: item.examples } : {}),
                      ...(item.synonyms ? { synonyms: item.synonyms } : {}),
                      ...(item.antonyms ? { antonyms: item.antonyms } : {}),
                      ...(item.contextSentence
                        ? { contextSentence: item.contextSentence }
                        : {}),
                      source: {
                        type: "manual",
                        examId: resolvedExamId,
                        ...(resolvedAttemptId &&
                        OBJECT_ID_REGEX.test(resolvedAttemptId)
                          ? { attemptId: resolvedAttemptId }
                          : {}),
                      },
                    }
                : null

              return (
                <article
                  key={itemKey}
                  className="flex flex-col gap-3 p-4 transition-colors hover:bg-item-hover/40 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-primary sm:text-base">
                        {item.word}
                      </span>
                      {item.phonetic && (
                        <span className="font-mono text-xs text-muted-foreground">
                          {item.phonetic}
                        </span>
                      )}
                      {posMeta && (
                        <Badge variant={posMeta.variant}>{posMeta.label}</Badge>
                      )}
                      <Button
                        type="button"
                        variant={isPlaying ? "default" : "outline"}
                        size="icon-sm"
                        aria-label={`Phát âm từ ${item.word}`}
                        title={isPlaying ? "Dừng phát âm" : "Nghe phát âm"}
                        onClick={() =>
                          handlePlayVocabAudio(itemKey, item.word, resolvedAudioUrl)
                        }
                      >
                        {isPlaying ? (
                          <IconPlayerStop aria-hidden />
                        ) : (
                          <IconVolume aria-hidden />
                        )}
                      </Button>
                      {savePayload && (
                        <SaveWordButton
                          word={item.word}
                          payload={savePayload}
                          initialSaved={isItemSaved ? true : undefined}
                        />
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <p className="text-xs font-medium text-foreground sm:text-sm">
                        {item.meaning}
                      </p>
                      {item.meaningEn && (
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {item.meaningEn}
                        </p>
                      )}
                    </div>

                    {item.contextSentence && (
                      <p className="rounded-md border border-border/70 bg-bg-subtle/50 px-3 py-2 text-xs leading-relaxed italic text-text-secondary">
                        {item.contextSentence}
                      </p>
                    )}

                    {hasExamples && (
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Ví dụ
                        </span>
                        <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-relaxed text-text-secondary">
                          {item.examples!.map((example, exIdx) => (
                            <li key={exIdx}>{example}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {(hasSynonyms || hasAntonyms) && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 text-xs">
                        {hasSynonyms && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-medium text-muted-foreground">
                              Đồng nghĩa:
                            </span>
                            {item.synonyms!.map((syn) => (
                              <Badge key={syn} variant="categoryTeal">
                                {syn}
                              </Badge>
                            ))}
                          </div>
                        )}
                        {hasAntonyms && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-medium text-muted-foreground">
                              Trái nghĩa:
                            </span>
                            {item.antonyms!.map((ant) => (
                              <Badge key={ant} variant="categoryRed">
                                {ant}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {resolvedImageUrl && (
                    <div className="w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-bg-subtle sm:w-28">
                      <ExamImage
                        src={resolvedImageUrl}
                        alt={item.word}
                        zoomable
                        className="aspect-square w-full object-cover"
                      />
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
