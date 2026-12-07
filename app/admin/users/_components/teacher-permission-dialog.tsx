"use client"

import * as React from "react"
import { RadioGroup as RadioGroupPrimitive, Switch as SwitchPrimitive } from "radix-ui"
import { toast } from "sonner"
import {
  IconAlertTriangle,
  IconCheck,
  IconChevronDown,
  IconRefresh,
  IconShieldCog,
  IconX,
} from "@tabler/icons-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldLegend, FieldSet } from "@/components/ui/field"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useTeacherProfileQuery,
  useUpdateTeacherProfileMutation,
  useUsersQuery,
} from "@/hooks/use-admin"
import { useClassesQuery } from "@/hooks/use-classes"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  TeacherMode,
  TeacherProfileAssignedClass,
  TeacherProfileAssignedStudent,
  TeacherProfileDetail,
  User,
} from "@/lib/api/types"
import { cn } from "@/lib/utils"

export interface TeacherPermissionDialogProps {
  teacher: User | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function TeacherPermissionSkeleton() {
  return (
    <div
      data-testid="teacher-permission-skeleton"
      className="flex flex-col gap-4 py-1"
    >
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-32" />
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      </div>
      <Skeleton className="h-24 w-full rounded-xl" />
      <div className="flex justify-end gap-2 pt-2">
        <Skeleton className="h-9 w-20 rounded-md" />
        <Skeleton className="h-9 w-32 rounded-md" />
      </div>
    </div>
  )
}

interface TeacherPermissionFormProps {
  teacher: User
  profile: TeacherProfileDetail
  isPending: boolean
  onCancel: () => void
  onSubmit: (payload: {
    mode: TeacherMode
    assignedClassIds: string[]
    assignedStudentIds: string[]
    canGradeWriting: boolean
    canGradeSpeaking: boolean
    canGradePaidRequests: boolean
  }) => void
}

function TeacherPermissionForm({
  profile,
  isPending,
  onCancel,
  onSubmit,
}: TeacherPermissionFormProps) {
  const [mode, setMode] = React.useState<TeacherMode>(profile.mode)
  const [selectedClasses, setSelectedClasses] = React.useState<
    TeacherProfileAssignedClass[]
  >(() => profile.assignedClasses)
  const [selectedStudents, setSelectedStudents] = React.useState<
    TeacherProfileAssignedStudent[]
  >(() => profile.assignedStudents)
  const [canGradeWriting, setCanGradeWriting] = React.useState<boolean>(
    profile.canGradeWriting
  )
  const [canGradeSpeaking, setCanGradeSpeaking] = React.useState<boolean>(
    profile.canGradeSpeaking
  )

  const [classPickerOpen, setClassPickerOpen] = React.useState(false)
  const [studentPickerOpen, setStudentPickerOpen] = React.useState(false)
  const [studentSearch, setStudentSearch] = React.useState("")

  const classesQuery = useClassesQuery(mode === "grader")
  const studentsQuery = useUsersQuery(
    {
      role: "student",
      status: "active",
      search: studentSearch.trim() || undefined,
      limit: 50,
    },
    mode === "grader"
  )

  const classOptions = React.useMemo<TeacherProfileAssignedClass[]>(() => {
    const byId = new Map<string, TeacherProfileAssignedClass>()
    for (const cls of selectedClasses) {
      byId.set(cls.id, cls)
    }
    for (const cls of classesQuery.data ?? []) {
      const existing = byId.get(cls.id)
      byId.set(cls.id, {
        id: cls.id,
        name: cls.name,
        code: cls.code,
        teacherName: cls.teacher?.fullName ?? existing?.teacherName ?? null,
      })
    }
    return Array.from(byId.values())
  }, [classesQuery.data, selectedClasses])

  const studentOptions = React.useMemo<TeacherProfileAssignedStudent[]>(() => {
    const byId = new Map<string, TeacherProfileAssignedStudent>()
    for (const stu of studentsQuery.data?.items ?? []) {
      byId.set(stu.id, {
        id: stu.id,
        fullName: stu.fullName,
        email: stu.email,
      })
    }
    return Array.from(byId.values())
  }, [studentsQuery.data?.items])

  const selectedClassIdSet = React.useMemo(
    () => new Set(selectedClasses.map((c) => c.id)),
    [selectedClasses]
  )
  const selectedStudentIdSet = React.useMemo(
    () => new Set(selectedStudents.map((s) => s.id)),
    [selectedStudents]
  )

  const toggleClass = (item: TeacherProfileAssignedClass) => {
    setSelectedClasses((prev) =>
      prev.some((c) => c.id === item.id)
        ? prev.filter((c) => c.id !== item.id)
        : [...prev, item]
    )
  }

  const toggleStudent = (item: TeacherProfileAssignedStudent) => {
    setSelectedStudents((prev) =>
      prev.some((s) => s.id === item.id)
        ? prev.filter((s) => s.id !== item.id)
        : [...prev, item]
    )
  }

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isPending) return
    onSubmit({
      mode,
      assignedClassIds: selectedClasses.map((c) => c.id),
      assignedStudentIds: selectedStudents.map((s) => s.id),
      canGradeWriting,
      canGradeSpeaking,
      canGradePaidRequests: profile.canGradePaidRequests ?? false,
    })
  }

  const modeFullId = "teacher-mode-full"
  const modeGraderId = "teacher-mode-grader"
  const writingSwitchId = "teacher-perm-writing"
  const speakingSwitchId = "teacher-perm-speaking"

  return (
    <form onSubmit={handleFormSubmit} className="flex flex-col gap-5">
      <FieldSet className="gap-2.5">
        <FieldLegend variant="label" className="mb-0 text-xs font-semibold text-foreground">
          Chế độ giáo viên
        </FieldLegend>
        <RadioGroupPrimitive.Root
          value={mode}
          onValueChange={(val) => setMode(val as TeacherMode)}
          disabled={isPending}
          className="grid gap-2.5 sm:grid-cols-2"
        >
          <Label
            htmlFor={modeFullId}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
              mode === "full"
                ? "border-primary bg-primary-soft"
                : "border-border bg-surface hover:bg-surface-hover",
              isPending && "cursor-not-allowed opacity-60"
            )}
          >
            <RadioGroupPrimitive.Item
              id={modeFullId}
              value="full"
              className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface outline-hidden focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
            >
              <RadioGroupPrimitive.Indicator className="size-1.5 rounded-full bg-primary-foreground" />
            </RadioGroupPrimitive.Item>
            <span className="flex flex-col gap-1 font-normal">
              <span className="text-xs font-semibold text-foreground">
                Toàn quyền (đứng lớp / soạn đề)
              </span>
              <span className="text-xs leading-relaxed text-muted-foreground">
                Quản lý lớp học, giao bài, soạn đề thi, ngân hàng câu hỏi và chấm bài.
              </span>
            </span>
          </Label>

          <Label
            htmlFor={modeGraderId}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
              mode === "grader"
                ? "border-primary bg-primary-soft"
                : "border-border bg-surface hover:bg-surface-hover",
              isPending && "cursor-not-allowed opacity-60"
            )}
          >
            <RadioGroupPrimitive.Item
              id={modeGraderId}
              value="grader"
              className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface outline-hidden focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 data-[state=checked]:border-primary data-[state=checked]:bg-primary"
            >
              <RadioGroupPrimitive.Indicator className="size-1.5 rounded-full bg-primary-foreground" />
            </RadioGroupPrimitive.Item>
            <span className="flex flex-col gap-1 font-normal">
              <span className="text-xs font-semibold text-foreground">
                Chuyên chấm bài
              </span>
              <span className="text-xs leading-relaxed text-muted-foreground">
                Chỉ xem lớp/học viên được gán và chấm bài trong phạm vi phân công.
              </span>
            </span>
          </Label>
        </RadioGroupPrimitive.Root>
      </FieldSet>

      {mode === "grader" && (
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-subtle/40 p-4">
          {/* Lớp phụ trách */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs font-semibold text-foreground">
                Lớp phụ trách
              </Label>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {selectedClasses.length} lớp
              </span>
            </div>

            <Popover open={classPickerOpen} onOpenChange={setClassPickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={classPickerOpen}
                  disabled={isPending}
                  className="h-9 w-full justify-between bg-surface px-3 text-xs font-normal"
                >
                  <span className="truncate text-muted-foreground">
                    {selectedClasses.length > 0
                      ? `Đã chọn ${selectedClasses.length} lớp phụ trách`
                      : "Chọn lớp phụ trách theo tên hoặc mã lớp..."}
                  </span>
                  <IconChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="w-[var(--radix-popover-trigger-width)] p-0"
              >
                <Command>
                  <CommandInput placeholder="Tìm theo tên hoặc mã lớp..." />
                  <CommandList className="max-h-52">
                    {classesQuery.isLoading ? (
                      <div className="flex flex-col gap-2 p-2.5">
                        <Skeleton className="h-7 w-full" />
                        <Skeleton className="h-7 w-full" />
                      </div>
                    ) : classesQuery.isError ? (
                      <div className="p-2.5">
                        <Alert variant="destructive">
                          <IconAlertTriangle aria-hidden />
                          <AlertTitle className="text-xs">Không tải được danh sách lớp</AlertTitle>
                          <AlertDescription className="text-xs">
                            {formatApiError(
                              classesQuery.error,
                              "Vui lòng thử lại."
                            )}
                          </AlertDescription>
                        </Alert>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="mt-2 h-7 w-full text-xs"
                          onClick={() => void classesQuery.refetch()}
                        >
                          <IconRefresh data-icon="inline-start" aria-hidden />
                          Thử lại
                        </Button>
                      </div>
                    ) : (
                      <>
                        <CommandEmpty className="py-4 text-xs text-muted-foreground">
                          {classOptions.length === 0
                            ? "Chưa có lớp học nào trong hệ thống."
                            : "Không tìm thấy lớp học phù hợp."}
                        </CommandEmpty>
                        <CommandGroup>
                          {classOptions.map((cls) => {
                            const isSelected = selectedClassIdSet.has(cls.id)
                            return (
                              <CommandItem
                                key={cls.id}
                                value={`${cls.name} ${cls.code} ${cls.teacherName ?? ""}`}
                                onSelect={() => toggleClass(cls)}
                                data-checked={isSelected}
                                className="cursor-pointer justify-between gap-2 text-xs"
                              >
                                <div className="flex min-w-0 flex-col gap-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <span className="truncate font-medium text-foreground">
                                      {cls.name}
                                    </span>
                                    <Badge
                                      variant="outline"
                                      className="h-4 px-1 font-mono text-[10px]"
                                    >
                                      {cls.code}
                                    </Badge>
                                  </div>
                                  {cls.teacherName && (
                                    <span className="truncate text-[11px] text-muted-foreground">
                                      GV phụ trách: {cls.teacherName}
                                    </span>
                                  )}
                                </div>
                                {isSelected && (
                                  <IconCheck className="size-3.5 shrink-0 text-primary" aria-hidden />
                                )}
                              </CommandItem>
                            )
                          })}
                        </CommandGroup>
                      </>
                    )}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            {selectedClasses.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {selectedClasses.map((cls) => (
                  <Badge
                    key={cls.id}
                    variant="secondary"
                    className="max-w-full gap-1.5 rounded-md py-1 pr-1 pl-2 text-xs font-normal"
                  >
                    <span className="truncate font-medium text-foreground">
                      {cls.name}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {cls.code}
                    </span>
                    {cls.teacherName && (
                      <span className="truncate text-[11px] text-muted-foreground">
                        · {cls.teacherName}
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => toggleClass(cls)}
                      aria-label={`Bỏ chọn lớp ${cls.name}`}
                      className="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground disabled:pointer-events-none"
                    >
                      <IconX className="size-3" aria-hidden />
                    </button>
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Chưa gán lớp nào — có thể chọn lớp hoặc gán riêng từng học viên bên dưới.
              </p>
            )}
          </div>

          {/* Học viên được gán */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-xs font-semibold text-foreground">
                Học viên được gán trực tiếp
              </Label>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {selectedStudents.length} học viên
              </span>
            </div>

            <Popover open={studentPickerOpen} onOpenChange={setStudentPickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={studentPickerOpen}
                  disabled={isPending}
                  className="h-9 w-full justify-between bg-surface px-3 text-xs font-normal"
                >
                  <span className="truncate text-muted-foreground">
                    {selectedStudents.length > 0
                      ? `Đã gán ${selectedStudents.length} học viên`
                      : "Tìm và chọn học viên theo tên hoặc email..."}
                  </span>
                  <IconChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="w-[var(--radix-popover-trigger-width)] p-0"
              >
                <Command shouldFilter={false}>
                  <CommandInput
                    value={studentSearch}
                    onValueChange={setStudentSearch}
                    placeholder="Tìm theo tên hoặc email học viên..."
                  />
                  <CommandList className="max-h-52">
                    {studentsQuery.isLoading ? (
                      <div className="flex flex-col gap-2 p-2.5">
                        <Skeleton className="h-7 w-full" />
                        <Skeleton className="h-7 w-full" />
                      </div>
                    ) : studentsQuery.isError ? (
                      <div className="p-2.5">
                        <Alert variant="destructive">
                          <IconAlertTriangle aria-hidden />
                          <AlertTitle className="text-xs">Không tải được danh sách học viên</AlertTitle>
                          <AlertDescription className="text-xs">
                            {formatApiError(
                              studentsQuery.error,
                              "Vui lòng thử lại."
                            )}
                          </AlertDescription>
                        </Alert>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="mt-2 h-7 w-full text-xs"
                          onClick={() => void studentsQuery.refetch()}
                        >
                          <IconRefresh data-icon="inline-start" aria-hidden />
                          Thử lại
                        </Button>
                      </div>
                    ) : studentOptions.length === 0 ? (
                      <div className="py-4 text-center text-xs text-muted-foreground">
                        Không tìm thấy học viên phù hợp.
                      </div>
                    ) : (
                      <CommandGroup>
                        {studentOptions.map((stu) => {
                          const isSelected = selectedStudentIdSet.has(stu.id)
                          return (
                            <CommandItem
                              key={stu.id}
                              value={stu.id}
                              onSelect={() => toggleStudent(stu)}
                              data-checked={isSelected}
                              className="cursor-pointer justify-between gap-2 text-xs"
                            >
                              <div className="flex min-w-0 flex-col gap-0.5">
                                <span className="truncate font-medium text-foreground">
                                  {stu.fullName}
                                </span>
                                <span className="truncate font-mono text-[11px] text-muted-foreground">
                                  {stu.email}
                                </span>
                              </div>
                              {isSelected && (
                                <IconCheck className="size-3.5 shrink-0 text-primary" aria-hidden />
                              )}
                            </CommandItem>
                          )
                        })}
                      </CommandGroup>
                    )}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            {selectedStudents.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {selectedStudents.map((stu) => (
                  <Badge
                    key={stu.id}
                    variant="secondary"
                    className="max-w-full gap-1.5 rounded-md py-1 pr-1 pl-2 text-xs font-normal"
                  >
                    <span className="truncate font-medium text-foreground">
                      {stu.fullName}
                    </span>
                    <span className="truncate font-mono text-[11px] text-muted-foreground">
                      {stu.email}
                    </span>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => toggleStudent(stu)}
                      aria-label={`Bỏ chọn học viên ${stu.fullName}`}
                      className="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground disabled:pointer-events-none"
                    >
                      <IconX className="size-3" aria-hidden />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <Separator />

          {/* Quyền chấm kỹ năng */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-foreground">
              Quyền chấm kỹ năng
            </span>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2.5">
                <div className="flex flex-col gap-0.5">
                  <Label htmlFor={writingSwitchId} className="cursor-pointer text-xs font-medium">
                    Chấm Writing
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    Hiển thị và chấm bài viết
                  </span>
                </div>
                <SwitchPrimitive.Root
                  id={writingSwitchId}
                  checked={canGradeWriting}
                  onCheckedChange={setCanGradeWriting}
                  disabled={isPending}
                  className="peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-border-strong/50 transition-colors outline-hidden focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary"
                >
                  <SwitchPrimitive.Thumb className="pointer-events-none block size-4 translate-x-0.5 rounded-full bg-surface shadow-xs transition-transform data-[state=checked]:translate-x-[18px]" />
                </SwitchPrimitive.Root>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2.5">
                <div className="flex flex-col gap-0.5">
                  <Label htmlFor={speakingSwitchId} className="cursor-pointer text-xs font-medium">
                    Chấm Speaking
                  </Label>
                  <span className="text-[11px] text-muted-foreground">
                    Hiển thị và chấm bài nói
                  </span>
                </div>
                <SwitchPrimitive.Root
                  id={speakingSwitchId}
                  checked={canGradeSpeaking}
                  onCheckedChange={setCanGradeSpeaking}
                  disabled={isPending}
                  className="peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-border-strong/50 transition-colors outline-hidden focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary"
                >
                  <SwitchPrimitive.Thumb className="pointer-events-none block size-4 translate-x-0.5 rounded-full bg-surface shadow-xs transition-transform data-[state=checked]:translate-x-[18px]" />
                </SwitchPrimitive.Root>
              </div>
            </div>
          </div>
        </div>
      )}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={onCancel}
        >
          Hủy
        </Button>
        <Button type="submit" disabled={isPending} className="gap-1.5 font-semibold">
          <IconShieldCog size={15} aria-hidden />
          {isPending ? "Đang lưu..." : "Lưu phân quyền"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function TeacherPermissionDialog({
  teacher,
  open,
  onOpenChange,
}: TeacherPermissionDialogProps) {
  const teacherId = teacher?.id ?? ""
  const profileQuery = useTeacherProfileQuery(teacherId, open && Boolean(teacherId))
  const updateProfile = useUpdateTeacherProfileMutation()

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && updateProfile.isPending) return
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl sm:max-w-xl"
        showCloseButton={!updateProfile.isPending}
        onEscapeKeyDown={(e) => {
          if (updateProfile.isPending) e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (updateProfile.isPending) e.preventDefault()
        }}
      >
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">
            Phân quyền giáo viên
          </DialogTitle>
          <DialogDescription className="text-xs">
            {teacher
              ? `Cấu hình chế độ làm việc và phạm vi chấm bài cho ${teacher.fullName} (${teacher.email}).`
              : "Cấu hình chế độ làm việc và phạm vi chấm bài cho giáo viên."}
          </DialogDescription>
        </DialogHeader>

        {profileQuery.isLoading ? (
          <TeacherPermissionSkeleton />
        ) : profileQuery.isError ? (
          <div className="flex flex-col gap-4">
            <Alert variant="destructive">
              <IconAlertTriangle aria-hidden />
              <AlertTitle className="text-xs font-semibold">
                Không tải được cấu hình phân quyền
              </AlertTitle>
              <AlertDescription className="text-xs">
                {formatApiError(
                  profileQuery.error,
                  "Không tải được cấu hình phân quyền giáo viên."
                )}
              </AlertDescription>
            </Alert>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                Đóng
              </Button>
              <Button
                type="button"
                onClick={() => void profileQuery.refetch()}
                className="gap-1.5"
              >
                <IconRefresh data-icon="inline-start" aria-hidden />
                Thử lại
              </Button>
            </DialogFooter>
          </div>
        ) : teacher && profileQuery.data ? (
          <TeacherPermissionForm
            key={`${teacher.id}:${profileQuery.dataUpdatedAt ?? 0}`}
            teacher={teacher}
            profile={profileQuery.data}
            isPending={updateProfile.isPending}
            onCancel={() => handleOpenChange(false)}
            onSubmit={(payload) => {
              updateProfile.mutate(
                { id: teacher.id, payload },
                {
                  onSuccess: () => {
                    toast.success(`Đã cập nhật phân quyền cho ${teacher.fullName}`)
                    handleOpenChange(false)
                  },
                  onError: (err) => {
                    toast.error(
                      formatApiError(err, "Không cập nhật được phân quyền giáo viên.")
                    )
                  },
                }
              )
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
