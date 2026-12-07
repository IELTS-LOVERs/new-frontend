"use client"

import { IconSearch, IconX } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { ClassSummary } from "@/lib/api/types"

export type SubmissionsTabValue =
  | "all"
  | "pending_writing"
  | "pending_speaking"
  | "graded"
  | "suspicious"

export interface SubmissionsFilterBarProps {
  activeTab: SubmissionsTabValue
  searchInput: string
  onSearchInputChange: (value: string) => void
  classId: string
  onClassIdChange: (value: string) => void
  examKind: string
  onExamKindChange: (value: string) => void
  skill: string
  onSkillChange: (value: string) => void
  pendingSuspiciousOnly: boolean
  onPendingSuspiciousOnlyChange: (checked: boolean) => void
  classes: ClassSummary[]
  activeExamLabel: string | null
  activeStudentLabel: string | null
  onClearExamId: () => void
  onClearStudentId: () => void
  hasFilters: boolean
  onResetFilters: () => void
}

export function SubmissionsFilterBar({
  activeTab,
  searchInput,
  onSearchInputChange,
  classId,
  onClassIdChange,
  examKind,
  onExamKindChange,
  skill,
  onSkillChange,
  pendingSuspiciousOnly,
  onPendingSuspiciousOnlyChange,
  classes,
  activeExamLabel,
  activeStudentLabel,
  onClearExamId,
  onClearStudentId,
  hasFilters,
  onResetFilters,
}: SubmissionsFilterBarProps) {
  const showSubmissionScopeSelects =
    activeTab !== "pending_writing" && activeTab !== "pending_speaking"

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3.5 shadow-[var(--elevation-card)]">
      <div className="flex flex-wrap items-center gap-2.5">
        <InputGroup className="h-9 w-full sm:max-w-xs">
          <InputGroupAddon align="inline-start">
            <IconSearch className="size-4 text-muted-foreground" aria-hidden />
          </InputGroupAddon>
          <InputGroupInput
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            placeholder="Tìm học sinh, email hoặc tên đề..."
            className="text-sm"
          />
        </InputGroup>

        <Select value={classId} onValueChange={onClassIdChange}>
          <SelectTrigger size="sm" aria-label="Lọc theo lớp học" className="w-full sm:w-44">
            <SelectValue placeholder="Lớp học" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">Mọi lớp học</SelectItem>
              {classes.map((cls) => (
                <SelectItem key={cls.id} value={cls.id}>
                  {cls.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        {showSubmissionScopeSelects ? (
          <>
            <Select value={examKind} onValueChange={onExamKindChange}>
              <SelectTrigger size="sm" aria-label="Lọc theo loại bài" className="w-full sm:w-40">
                <SelectValue placeholder="Loại bài" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">Tất cả loại bài</SelectItem>
                  <SelectItem value="practice">Luyện tập</SelectItem>
                  <SelectItem value="mock">Đề thi thử</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select value={skill} onValueChange={onSkillChange}>
              <SelectTrigger size="sm" aria-label="Lọc theo kỹ năng" className="w-full sm:w-36">
                <SelectValue placeholder="Kỹ năng" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">Mọi kỹ năng</SelectItem>
                  <SelectItem value="reading">Reading</SelectItem>
                  <SelectItem value="listening">Listening</SelectItem>
                  <SelectItem value="writing">Writing</SelectItem>
                  <SelectItem value="speaking">Speaking</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </>
        ) : (
          <div className="flex h-8 items-center gap-2 rounded-md border border-border bg-muted/30 px-2.5">
            <Checkbox
              id="pending-suspicious-filter"
              checked={pendingSuspiciousOnly}
              onCheckedChange={(checked) => onPendingSuspiciousOnlyChange(checked === true)}
            />
            <Label
              htmlFor="pending-suspicious-filter"
              className="cursor-pointer text-xs font-normal text-foreground select-none"
            >
              Chỉ bài cần kiểm tra
            </Label>
          </div>
        )}

        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={onResetFilters}
          >
            Xoá bộ lọc
          </Button>
        )}
      </div>

      {(activeExamLabel || activeStudentLabel) && (
        <div className="flex flex-wrap items-center gap-2">
          {activeExamLabel && (
            <Badge variant="outline" className="gap-1.5 text-xs font-normal">
              <span>Đề thi: {activeExamLabel}</span>
              <button
                type="button"
                onClick={onClearExamId}
                className="rounded-sm p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Xóa lọc theo đề thi"
              >
                <IconX className="size-3" aria-hidden />
              </button>
            </Badge>
          )}
          {activeStudentLabel && (
            <Badge variant="outline" className="gap-1.5 text-xs font-normal">
              <span>Học sinh: {activeStudentLabel}</span>
              <button
                type="button"
                onClick={onClearStudentId}
                className="rounded-sm p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Xóa lọc theo học sinh"
              >
                <IconX className="size-3" aria-hidden />
              </button>
            </Badge>
          )}
        </div>
      )}
    </div>
  )
}
