"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  IconAlertTriangle,
  IconCopy,
  IconGripVertical,
  IconPlus,
  IconRefresh,
  IconTrash,
  type TablerIcon,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { isRichDocEmpty } from "@/features/rich-text/plain-text"
import type { BuilderExam, BuilderSection, SkillType } from "@/lib/api/types"

export interface ExamBuilderSidebarProps {
  exam: BuilderExam
  examReadonly: boolean
  activeIndex: number
  setActiveIndex: (index: number) => void
  onRenumberAll: () => void
  onAddSection: (skill: SkillType) => void
  onDuplicateSection: (index: number) => void
  onRequestRemoveSection: (index: number) => void
  onDragStart: (e: React.DragEvent<HTMLDivElement>, index: number) => void
  onDragEnd: () => void
  onDragOver: (e: React.DragEvent<HTMLDivElement>, index: number) => void
  onDragLeave: (e: React.DragEvent<HTMLDivElement>, index: number) => void
  onDropSection: (e: React.DragEvent<HTMLDivElement>, index: number) => void
  dropTarget: { index: number; position: "top" | "bottom" } | null
  dragIndex: number | null
  grouped: Array<{
    skill: SkillType
    sections: Array<{ section: BuilderSection; index: number }>
  }>
  skillIcon: Record<SkillType, TablerIcon>
  skillLabel: Record<SkillType, string>
  maxParts: Record<SkillType, number>
  skillOrder: SkillType[]
}

export function ExamBuilderSidebar({
  exam,
  examReadonly,
  activeIndex,
  setActiveIndex,
  onRenumberAll,
  onAddSection,
  onDuplicateSection,
  onRequestRemoveSection,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragLeave,
  onDropSection,
  dropTarget,
  dragIndex,
  grouped,
  skillIcon,
  skillLabel,
  maxParts,
  skillOrder,
}: ExamBuilderSidebarProps) {
  const hasExamListeningAudio = Boolean(
    exam.listeningAudioMediaId || exam.listeningAudio?.url
  )

  return (
    <Card padding="none" className="h-fit border-border bg-sidebar">
      <CardHeader className="mb-0 items-center border-b border-border px-3 py-2.5">
        <CardTitle className="font-heading text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Cấu trúc đề
        </CardTitle>
        <CardAction>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={examReadonly}
                onClick={onRenumberAll}
                className="size-6 min-h-6 text-muted-foreground hover:text-foreground"
                aria-label="Đánh số lại câu hỏi"
              >
                <IconRefresh />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Đánh số lại câu hỏi</TooltipContent>
          </Tooltip>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 p-2.5">
        {grouped.map((group) => (
          <div key={group.skill} className="flex flex-col gap-1">
            <div className="flex items-center gap-2 px-2 py-1 text-xs font-semibold text-foreground">
              {React.createElement(skillIcon[group.skill], { size: 14, className: "text-primary" })}
              {skillLabel[group.skill]}
            </div>
            {group.sections.map(({ section, index }) => {
              const groups = section.questionGroups ?? []
              const count = groups.reduce((acc, g) => acc + g.questions.length, 0)
              const hasSectionAudio =
                (section.media ?? []).length > 0
                  ? (section.media ?? []).some((m) => m.type === "audio")
                  : (section.mediaIds?.length ?? 0) > 0
              const missing =
                (section.skill === "listening" &&
                  !hasExamListeningAudio &&
                  !hasSectionAudio) ||
                (section.skill === "reading" &&
                  !section.passageText?.trim() &&
                  isRichDocEmpty(section.passageDoc))
              const atMaxParts =
                exam.sections.filter((s) => s.skill === section.skill).length >=
                maxParts[section.skill]
              const isDropTarget =
                dropTarget?.index === index && dragIndex !== null && dragIndex !== index
              const isDragging = dragIndex === index
              return (
                <div key={section.id ?? `${section.skill}-${index}`} className="relative">
                  {isDropTarget && dropTarget?.position === "top" && (
                    <span className="pointer-events-none absolute -top-1 right-1 left-1 z-10 h-0.5 rounded-sm bg-primary" />
                  )}
                  <div
                    draggable={!examReadonly}
                    onDragStart={(e) => onDragStart(e, index)}
                    onDragEnd={onDragEnd}
                    onDragOver={(e) => onDragOver(e, index)}
                    onDragLeave={(e) => onDragLeave(e, index)}
                    onDrop={(e) => onDropSection(e, index)}
                    className={cn(
                      "group flex w-full items-center justify-between gap-1 rounded-md px-2 py-1.5 transition-colors",
                      activeIndex === index
                        ? "bg-primary/10 font-semibold text-primary"
                        : "text-muted-foreground hover:bg-surface/70",
                      !examReadonly && "cursor-grab active:cursor-grabbing",
                      isDragging && "opacity-40"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveIndex(index)}
                      className="flex flex-1 items-center justify-between gap-2 truncate text-left text-xs"
                    >
                      <span className="truncate">
                        {section.skill === "reading"
                          ? `Passage ${section.part}`
                          : section.skill === "writing"
                            ? `Task ${section.part}`
                            : `Part ${section.part}`}
                      </span>
                      <span className="flex shrink-0 items-center gap-1">
                        {count > 0 && (
                          <span className="font-sans text-[10px] tabular-nums">({count})</span>
                        )}
                        {(count === 0 || missing) && (
                          <IconAlertTriangle size={12} className="text-[var(--warning)]" />
                        )}
                      </span>
                    </button>
                    {!examReadonly && (
                      <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        <span
                          aria-hidden
                          title="Kéo để đổi thứ tự"
                          className="flex size-5 items-center justify-center text-muted-foreground/60"
                        >
                          <IconGripVertical size={13} />
                        </span>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Nhân bản phần ${section.title || index + 1}`}
                          disabled={atMaxParts}
                          onClick={(e) => {
                            e.stopPropagation()
                            onDuplicateSection(index)
                          }}
                          className="size-5 min-h-5 p-0 text-muted-foreground hover:text-foreground"
                          title={
                            atMaxParts
                              ? `${skillLabel[section.skill]} đã đủ ${maxParts[section.skill]} phần`
                              : "Nhân bản phần này"
                          }
                        >
                          <IconCopy aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Xóa phần ${section.title || index + 1}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            onRequestRemoveSection(index)
                          }}
                          className="size-5 min-h-5 p-0 text-muted-foreground hover:text-destructive"
                          title="Xoá phần này"
                        >
                          <IconTrash aria-hidden />
                        </Button>
                      </div>
                    )}
                  </div>
                  {isDropTarget && dropTarget?.position === "bottom" && (
                    <span className="pointer-events-none absolute -bottom-1 right-1 left-1 z-10 h-0.5 rounded-sm bg-primary" />
                  )}
                </div>
              )
            })}
          </div>
        ))}

        <Separator />
        <div className="flex flex-col gap-1">
          <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Thêm phần
          </p>
          {skillOrder.map((skill) => {
            const atMax =
              (exam.sections.filter((s) => s.skill === skill).length ?? 0) >= maxParts[skill]
            return (
              <Button
                key={skill}
                variant="ghost"
                size="sm"
                disabled={examReadonly || atMax}
                title={atMax ? `${skillLabel[skill]} đã đủ ${maxParts[skill]} phần` : undefined}
                onClick={() => onAddSection(skill)}
                className="w-full justify-start text-xs"
              >
                <IconPlus data-icon="inline-start" aria-hidden />
                {skillLabel[skill]}
              </Button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
