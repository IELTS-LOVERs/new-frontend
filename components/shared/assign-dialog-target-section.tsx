"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldContent,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { ClassDetail, ClassSummary, ExamListItem } from "@/lib/api/types"
import { initials } from "@/lib/format"
import { cn } from "@/lib/utils"

export interface AssignDialogTargetSectionProps {
  publishedExams: ExamListItem[]
  examsLoading: boolean
  effectiveExamId: string
  onExamChange: (examId: string) => void
  target: "class" | "students"
  onTargetChange: (target: "class" | "students") => void
  classes: ClassSummary[]
  classesLoading: boolean
  selectedClassIds: string[]
  onToggleClass: (classId: string) => void
  onToggleAllClasses: () => void
  effectiveRosterClassId: string
  onRosterClassChange: (classId: string) => void
  roster: ClassDetail["students"]
  rosterLoading: boolean
  studentIds: string[]
  onToggleStudent: (studentId: string) => void
  onToggleAllStudents: () => void
  submitting: boolean
}

export function AssignDialogTargetSection({
  publishedExams,
  examsLoading,
  effectiveExamId,
  onExamChange,
  target,
  onTargetChange,
  classes,
  classesLoading,
  selectedClassIds,
  onToggleClass,
  onToggleAllClasses,
  effectiveRosterClassId,
  onRosterClassChange,
  roster,
  rosterLoading,
  studentIds,
  onToggleStudent,
  onToggleAllStudents,
  submitting,
}: AssignDialogTargetSectionProps) {
  const allClassesSelected = classes.length > 0 && selectedClassIds.length === classes.length
  const allStudentsSelected = roster.length > 0 && studentIds.length === roster.length

  return (
    <FieldGroup className="gap-4">
      <Field>
        <FieldLabel htmlFor="assign-exam-select" className="text-xs font-medium">
          Đề thi
        </FieldLabel>
        {examsLoading ? (
          <Skeleton className="h-9 w-full rounded-md" />
        ) : (
          <Select value={effectiveExamId} onValueChange={onExamChange} disabled={submitting}>
            <SelectTrigger id="assign-exam-select" className="w-full">
              <SelectValue placeholder="Chọn đề thi đã xuất bản" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {publishedExams.map((exam) => (
                  <SelectItem key={exam.id} value={exam.id}>
                    {exam.title}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        )}
      </Field>

      <Field>
        <FieldLabel className="text-xs font-medium">Giao cho</FieldLabel>
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={2}
          value={target}
          onValueChange={(value) => {
            if (value === "class" || value === "students") {
              onTargetChange(value)
            }
          }}
          className="w-full"
          aria-label="Chọn đối tượng giao bài"
        >
          <ToggleGroupItem value="class" disabled={submitting} className="flex-1 text-xs">
            Theo lớp
          </ToggleGroupItem>
          <ToggleGroupItem value="students" disabled={submitting} className="flex-1 text-xs">
            Học sinh cụ thể
          </ToggleGroupItem>
        </ToggleGroup>
      </Field>

      {target === "class" ? (
        <FieldSet className="gap-2">
          <div className="flex items-center justify-between gap-2">
            <FieldLegend variant="label" className="mb-0 text-xs font-medium">
              Chọn lớp học ({selectedClassIds.length}/{classes.length})
            </FieldLegend>
            {classes.length > 1 && (
              <button
                type="button"
                onClick={onToggleAllClasses}
                disabled={submitting}
                className="text-xs font-medium text-primary hover:underline disabled:opacity-50"
              >
                {allClassesSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}
              </button>
            )}
          </div>

          <div className="flex max-h-44 flex-col gap-1 overflow-y-auto rounded-lg border border-border bg-surface p-2">
            {classesLoading ? (
              <div className="flex flex-col gap-1.5">
                <Skeleton className="h-9 w-full rounded-md" />
                <Skeleton className="h-9 w-full rounded-md" />
              </div>
            ) : classes.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                Chưa có lớp học nào.
              </p>
            ) : (
              classes.map((cls) => {
                const checked = selectedClassIds.includes(cls.id)
                const checkboxId = `assign-class-${cls.id}`
                return (
                  <label
                    key={cls.id}
                    htmlFor={checkboxId}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-xs transition-colors",
                      checked ? "bg-primary-soft text-foreground" : "hover:bg-surface-hover",
                      submitting && "pointer-events-none opacity-60"
                    )}
                  >
                    <Checkbox
                      id={checkboxId}
                      checked={checked}
                      onCheckedChange={() => onToggleClass(cls.id)}
                      disabled={submitting}
                    />
                    <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                      {cls.name}
                    </span>
                    <Badge variant="secondary" className="font-mono text-[11px] tabular-nums">
                      {cls.studentsCount} học sinh
                    </Badge>
                  </label>
                )
              })
            )}
          </div>
        </FieldSet>
      ) : (
        <FieldGroup className="gap-3">
          <Field>
            <FieldLabel htmlFor="assign-roster-class-select" className="text-xs font-medium">
              Lớp học
            </FieldLabel>
            {classesLoading ? (
              <Skeleton className="h-9 w-full rounded-md" />
            ) : (
              <Select
                value={effectiveRosterClassId}
                onValueChange={onRosterClassChange}
                disabled={submitting}
              >
                <SelectTrigger id="assign-roster-class-select" className="w-full">
                  <SelectValue placeholder="Chọn lớp" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} · {c.studentsCount} học sinh
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          </Field>

          <FieldSet className="gap-2">
            <div className="flex items-center justify-between gap-2">
              <FieldLegend variant="label" className="mb-0 text-xs font-medium">
                Chọn học sinh ({studentIds.length})
              </FieldLegend>
              {roster.length > 0 && (
                <button
                  type="button"
                  onClick={onToggleAllStudents}
                  disabled={submitting}
                  className="text-xs font-medium text-primary hover:underline disabled:opacity-50"
                >
                  {allStudentsSelected ? "Bỏ chọn tất cả" : "Chọn tất cả"}
                </button>
              )}
            </div>

            <div className="flex max-h-40 flex-col gap-1 overflow-y-auto rounded-lg border border-border bg-surface p-2">
              {rosterLoading ? (
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-8 w-full rounded-md" />
                  <Skeleton className="h-8 w-full rounded-md" />
                  <Skeleton className="h-8 w-full rounded-md" />
                </div>
              ) : roster.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  Lớp chưa có học sinh.
                </p>
              ) : (
                roster.map((student) => {
                  const checked = studentIds.includes(student.id)
                  const checkboxId = `assign-student-${student.id}`
                  return (
                    <label
                      key={student.id}
                      htmlFor={checkboxId}
                      className={cn(
                        "flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors",
                        checked ? "bg-primary-soft" : "hover:bg-surface-hover",
                        submitting && "pointer-events-none opacity-60"
                      )}
                    >
                      <Checkbox
                        id={checkboxId}
                        checked={checked}
                        onCheckedChange={() => onToggleStudent(student.id)}
                        disabled={submitting}
                      />
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-bg-subtle text-[10px] font-semibold text-foreground">
                        {initials(student.fullName)}
                      </span>
                      <FieldContent className="min-w-0 gap-0">
                        <span className="truncate text-xs font-medium text-foreground">
                          {student.fullName}
                        </span>
                        <span className="truncate text-[11px] text-muted-foreground">
                          {student.email}
                        </span>
                      </FieldContent>
                    </label>
                  )
                })
              )}
            </div>
          </FieldSet>
        </FieldGroup>
      )}
    </FieldGroup>
  )
}
