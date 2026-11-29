"use client"

import {
  IconBook,
  IconExternalLink,
  IconFile,
  IconNotes,
  IconVideo,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { IExamPostSubmissionResources } from "@/lib/api/types"
import { cn } from "@/lib/utils"

interface PostSubmissionResourcesProps {
  resources: IExamPostSubmissionResources
  className?: string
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

export function PostSubmissionResources({
  resources,
  className,
}: PostSubmissionResourcesProps) {
  const { solutionVideoUrl, solutionDocumentUrl, solutionNotes, vocabularyItems } =
    resources

  const embedUrl = solutionVideoUrl ? parseVideoEmbedUrl(solutionVideoUrl) : null
  const hasVocab = Array.isArray(vocabularyItems) && vocabularyItems.length > 0
  const hasContent =
    solutionVideoUrl || solutionDocumentUrl || solutionNotes || hasVocab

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
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-bg-subtle/40 p-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    Video hướng dẫn
                  </p>
                  <p className="max-w-md truncate text-xs text-muted-foreground">
                    {solutionVideoUrl}
                  </p>
                </div>
                <Button asChild size="sm" variant="outline">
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

      {(solutionDocumentUrl || solutionNotes) && (
        <Card>
          <CardHeader className="border-b border-border pb-3">
            <CardTitle className="flex items-center gap-2">
              <IconNotes size={18} className="text-primary" aria-hidden />
              <span>Ghi chú &amp; Tài liệu giải thích</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {solutionDocumentUrl && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-bg-subtle/40 p-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                    <IconFile size={16} aria-hidden />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Tài liệu đáp án chi tiết
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Tải về hoặc xem trực tuyến tài liệu hướng dẫn giải
                    </p>
                  </div>
                </div>
                <Button asChild size="sm">
                  <a
                    href={solutionDocumentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>Xem tài liệu</span>
                    <IconExternalLink data-icon="inline-end" aria-hidden />
                  </a>
                </Button>
              </div>
            )}

            {solutionNotes && (
              <div className="rounded-lg border border-border bg-bg-subtle/30 p-3.5 text-xs leading-relaxed whitespace-pre-wrap text-foreground sm:text-sm">
                {solutionNotes}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {hasVocab && (
        <section
          data-slot="post-submission-vocabulary"
          className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]"
        >
          <header className="flex items-start justify-between gap-3 border-b border-border p-4">
            <h2 className="flex items-center gap-2 font-heading text-base font-semibold leading-tight text-foreground">
              <IconBook size={18} className="text-primary" aria-hidden />
              <span>Từ vựng ngữ cảnh trọng tâm</span>
            </h2>
            <Badge variant="secondary" className="shrink-0 font-mono tabular-nums">
              {vocabularyItems!.length} từ vựng
            </Badge>
          </header>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[180px]">Từ vựng</TableHead>
                <TableHead className="w-[140px] font-mono">Phiên âm</TableHead>
                <TableHead>Nghĩa ngữ cảnh</TableHead>
                <TableHead>Ví dụ / Ngữ cảnh</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vocabularyItems!.map((item, idx) => (
                <TableRow key={item._id ?? idx} className="text-xs">
                  <TableCell className="font-semibold text-primary">
                    {item.word}
                  </TableCell>
                  <TableCell className="font-mono text-muted-foreground">
                    {item.phonetic || "—"}
                  </TableCell>
                  <TableCell className="font-medium text-foreground">
                    {item.meaning}
                  </TableCell>
                  <TableCell className="whitespace-normal text-muted-foreground italic">
                    {item.contextSentence || "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
    </div>
  )
}
