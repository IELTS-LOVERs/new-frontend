"use client"

import {
  IconBook,
  IconBooks,
  IconFilter,
  IconHeadphones,
  IconPencil,
} from "@tabler/icons-react"
import type { PracticeBookFacet } from "@/features/practice/lib/practice-grouping"
import type { PracticeSkill } from "@/features/practice/lib/practice-skill"
import { cn } from "@/lib/utils"

export interface PracticeFilterSidebarProps {
  activeSkill: PracticeSkill
  subPart: number
  skillItemsCount: number
  bookFacets: PracticeBookFacet[]
  selectedFacet: PracticeBookFacet | undefined
  bookGroupKey: string
  bookLabel: string
  onSelectSkill: (skill: PracticeSkill) => void
  onSelectSubPart: (part: number) => void
  onSelectBookGroup: (groupKey: string) => void
  onSelectBookLabel: (label: string) => void
}

const READING_PART_OPTIONS = [
  { value: 0, label: "Tất cả Passage" },
  { value: 1, label: "Passage 1" },
  { value: 2, label: "Passage 2" },
  { value: 3, label: "Passage 3" },
  { value: -1, label: "Đề hoàn chỉnh" },
]

const LISTENING_PART_OPTIONS = [
  { value: 0, label: "Tất cả Part" },
  { value: 1, label: "Part 1" },
  { value: 2, label: "Part 2" },
  { value: 3, label: "Part 3" },
  { value: 4, label: "Part 4" },
  { value: -1, label: "Đề hoàn chỉnh" },
]

export function PracticeFilterSidebar({
  activeSkill,
  subPart,
  skillItemsCount,
  bookFacets,
  selectedFacet,
  bookGroupKey,
  bookLabel,
  onSelectSkill,
  onSelectSubPart,
  onSelectBookGroup,
  onSelectBookLabel,
}: PracticeFilterSidebarProps) {
  return (
    <div className="w-full lg:w-60 xl:w-64 shrink-0 space-y-3">
      {/* Header Card */}
      <div className="rounded-2xl border border-border bg-card p-3.5 flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
          <IconFilter size={15} />
        </div>
        <div className="leading-tight">
          <h2 className="font-heading text-xs font-bold text-foreground">
            Kho đề IELTS LOVERs
          </h2>
          <p className="text-[11px] text-muted-foreground">Chữa đề thi thật</p>
        </div>
      </div>

      {/* Reading Accordion Group */}
      <div
        className={cn(
          "rounded-2xl border transition-all overflow-hidden",
          activeSkill === "reading"
            ? "border-primary/40 bg-primary/5"
            : "border-border bg-card"
        )}
      >
        <button
          type="button"
          onClick={() => onSelectSkill("reading")}
          aria-expanded={activeSkill === "reading"}
          className="flex w-full items-center gap-2 p-3.5 text-left cursor-pointer font-bold text-xs text-foreground select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--action)]"
        >
          <IconBook
            size={16}
            className={
              activeSkill === "reading" ? "text-primary" : "text-muted-foreground"
            }
          />
          <span>Reading</span>
        </button>

        {activeSkill === "reading" && (
          <div className="px-4 pb-3.5 pt-1 space-y-2 text-xs">
            <label className="flex items-center gap-2.5 cursor-pointer font-medium text-foreground">
              <input
                type="radio"
                name="reading_mode_sel"
                checked
                readOnly
                className="accent-primary cursor-pointer w-3.5 h-3.5"
              />
              <span>Bài lẻ</span>
            </label>

            <div className="pl-6 space-y-1.5 text-[11px] text-muted-foreground font-medium">
              {READING_PART_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center gap-2 cursor-pointer hover:text-foreground"
                >
                  <input
                    type="radio"
                    name="reading_passage_opt"
                    checked={subPart === opt.value}
                    onChange={() => onSelectSubPart(opt.value)}
                    className="accent-primary cursor-pointer"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Listening Accordion Group */}
      <div
        className={cn(
          "rounded-2xl border transition-all overflow-hidden",
          activeSkill === "listening"
            ? "border-primary/40 bg-primary/5"
            : "border-border bg-card"
        )}
      >
        <button
          type="button"
          onClick={() => onSelectSkill("listening")}
          aria-expanded={activeSkill === "listening"}
          className="flex w-full items-center gap-2 p-3.5 text-left cursor-pointer font-bold text-xs text-foreground select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--action)]"
        >
          <IconHeadphones
            size={16}
            className={
              activeSkill === "listening"
                ? "text-primary"
                : "text-muted-foreground"
            }
          />
          <span>Listening</span>
        </button>

        {activeSkill === "listening" && (
          <div className="px-4 pb-3.5 pt-1 space-y-2 text-xs">
            <label className="flex items-center gap-2.5 cursor-pointer font-medium text-foreground">
              <input
                type="radio"
                name="listening_mode_sel"
                checked
                readOnly
                className="accent-primary cursor-pointer w-3.5 h-3.5"
              />
              <span>Bài lẻ</span>
            </label>

            <div className="pl-6 space-y-1.5 text-[11px] text-muted-foreground font-medium">
              {LISTENING_PART_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center gap-2 cursor-pointer hover:text-foreground"
                >
                  <input
                    type="radio"
                    name="listening_part_opt"
                    checked={subPart === opt.value}
                    onChange={() => onSelectSubPart(opt.value)}
                    className="accent-primary cursor-pointer"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Writing Accordion Group */}
      <div
        className={cn(
          "rounded-2xl border transition-all overflow-hidden",
          activeSkill === "writing"
            ? "border-primary/40 bg-primary/5"
            : "border-border bg-card"
        )}
      >
        <button
          type="button"
          onClick={() => onSelectSkill("writing")}
          aria-expanded={activeSkill === "writing"}
          className="flex w-full items-center gap-2 p-3.5 text-left cursor-pointer font-bold text-xs text-foreground select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--action)]"
        >
          <IconPencil
            size={16}
            className={
              activeSkill === "writing" ? "text-primary" : "text-muted-foreground"
            }
          />
          <span>Writing</span>
        </button>
        {activeSkill === "writing" && (
          <div className="px-4 pb-3.5 text-xs text-muted-foreground font-medium">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" checked readOnly className="accent-primary" />
              <span>Bài lẻ (Task 1 / Task 2)</span>
            </label>
            <p className="pt-1.5 text-[11px] leading-relaxed">
              Bài viết được giáo viên chấm và nhận xét sau khi bạn nộp.
            </p>
          </div>
        )}
      </div>

      {/* Book-group filter (Reading / Listening) */}
      {(activeSkill === "reading" || activeSkill === "listening") && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          <div className="flex items-center gap-2 p-3.5 font-bold text-xs text-foreground select-none">
            <IconBooks size={16} className="text-muted-foreground" />
            <span>Nhóm bộ đề</span>
          </div>

          <div className="px-3 pb-3.5 space-y-1 text-[11px]">
            <button
              type="button"
              onClick={() => onSelectBookGroup("all")}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-2 py-1.5 font-medium transition-colors",
                bookGroupKey === "all"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <span>Tất cả nhóm</span>
              <span className="font-mono">{skillItemsCount}</span>
            </button>

            {bookFacets.map((facet) => (
              <button
                key={facet.group.key}
                type="button"
                onClick={() => onSelectBookGroup(facet.group.key)}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2 py-1.5 font-medium transition-colors",
                  bookGroupKey === facet.group.key
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="truncate">{facet.group.label}</span>
                <span className="font-mono">{facet.count}</span>
              </button>
            ))}

            {selectedFacet && selectedFacet.books.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1.5 pl-1">
                <button
                  type="button"
                  onClick={() => onSelectBookLabel("all")}
                  className={cn(
                    "rounded-full border px-2 py-0.5 font-medium transition-colors",
                    bookLabel === "all"
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  Tất cả quyển
                </button>
                {selectedFacet.books.map((book) => (
                  <button
                    key={book.label}
                    type="button"
                    onClick={() => onSelectBookLabel(book.label)}
                    className={cn(
                      "rounded-full border px-2 py-0.5 font-medium transition-colors",
                      bookLabel === book.label
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {book.label} ({book.count})
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
