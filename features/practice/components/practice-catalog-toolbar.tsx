"use client"

import * as React from "react"
import Link from "next/link"
import { IconClock, IconSearch } from "@tabler/icons-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type {
  PracticeCatalogSortMode,
  PracticeStatusTab,
} from "@/features/practice/hooks/use-practice-catalog"
import type { PracticeSkill } from "@/features/practice/lib/practice-skill"
import { cn } from "@/lib/utils"

export interface PracticeCatalogToolbarProps {
  statusTab: PracticeStatusTab
  uncompletedCount: number
  completedCount: number
  searchInput: string
  onSelectStatusTab: (tab: PracticeStatusTab) => void
  onSearchInputChange: (value: string) => void
  onSearchSubmit: (e: React.FormEvent) => void
}

export function PracticeCatalogToolbar({
  statusTab,
  uncompletedCount,
  completedCount,
  searchInput,
  onSelectStatusTab,
  onSearchInputChange,
  onSearchSubmit,
}: PracticeCatalogToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
      {/* Left: Tab Switcher & Link to History */}
      <div className="flex items-center gap-6 flex-wrap">
        <div className="flex items-center gap-5 text-sm">
          <button
            type="button"
            onClick={() => onSelectStatusTab("uncompleted")}
            className={cn(
              "font-semibold transition-colors cursor-pointer relative pb-1",
              statusTab === "uncompleted"
                ? "text-foreground font-bold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span>Bài chưa làm ({uncompletedCount})</span>
            {statusTab === "uncompleted" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectStatusTab("completed")}
            className={cn(
              "font-semibold transition-colors cursor-pointer relative pb-1",
              statusTab === "completed"
                ? "text-foreground font-bold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span>Bài đã làm ({completedCount})</span>
            {statusTab === "completed" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
            )}
          </button>
        </div>

        <Link
          href="/student/results"
          className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline transition-colors"
        >
          <IconClock size={14} />
          <span>Xem lịch sử làm bài</span>
        </Link>
      </div>

      {/* Right: Pill Search Bar */}
      <form onSubmit={onSearchSubmit} className="flex items-center">
        <div className="relative flex items-center w-full sm:w-72 bg-card border border-border rounded-full pl-3 pr-1 py-1 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary">
          <IconSearch size={14} className="text-muted-foreground shrink-0 mr-2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            placeholder="Tìm theo tên bài tập"
            maxLength={200}
            className="bg-transparent border-none outline-none text-xs w-full text-foreground placeholder:text-muted-foreground/70"
          />
          <button
            type="submit"
            className="px-3.5 py-1 text-xs font-semibold rounded-full bg-primary text-primary-foreground hover:bg-primary-hover transition-colors cursor-pointer shrink-0"
          >
            Tìm kiếm
          </button>
        </div>
      </form>
    </div>
  )
}

export interface PracticeCatalogHeaderProps {
  activeSkill: PracticeSkill
  subPart: number
  displayCount: number
  effectiveSortMode: PracticeCatalogSortMode
  onSortModeChange: (mode: PracticeCatalogSortMode) => void
}

export function PracticeCatalogHeader({
  activeSkill,
  subPart,
  displayCount,
  effectiveSortMode,
  onSortModeChange,
}: PracticeCatalogHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <h3 className="font-heading text-sm font-bold text-foreground">
        {activeSkill === "reading"
          ? "Reading · Luyện tập"
          : activeSkill === "listening"
            ? "Listening · Luyện tập"
            : "Writing · Đề luyện viết"}
        {subPart > 0 ? (
          <span className="text-muted-foreground font-normal">
            {" "}
            ·{" "}
            {activeSkill === "reading"
              ? "Passage"
              : activeSkill === "writing"
                ? "Task"
                : "Part"}{" "}
            {subPart}
          </span>
        ) : subPart === -1 ? (
          <span className="text-muted-foreground font-normal">
            {" "}
            · Nhiều phần (Full Test)
          </span>
        ) : null}
      </h3>
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground font-mono">
          Hiển thị {displayCount} bài
        </span>
        <Select
          value={effectiveSortMode}
          onValueChange={(value) =>
            onSortModeChange(value as PracticeCatalogSortMode)
          }
        >
          <SelectTrigger size="sm" className="w-48 text-xs">
            <SelectValue placeholder="Sắp xếp" />
          </SelectTrigger>
          <SelectContent>
            {activeSkill !== "writing" && (
              <SelectItem value="group" className="text-xs">
                Theo nhóm bộ đề
              </SelectItem>
            )}
            <SelectItem value="curriculum" className="text-xs">
              Theo thứ tự bộ đề
            </SelectItem>
            <SelectItem value="title_asc" className="text-xs">
              Alphabet (A → Z)
            </SelectItem>
            <SelectItem value="title_desc" className="text-xs">
              Alphabet (Z → A)
            </SelectItem>
            <SelectItem value="date_desc" className="text-xs">
              Mới đăng gần đây
            </SelectItem>
            <SelectItem value="date_asc" className="text-xs">
              Ngày đăng: Cũ nhất
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
