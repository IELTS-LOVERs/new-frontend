"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
  IconUsers,
} from "@tabler/icons-react"
import { Video } from "kubai-icons-react"
import { toast } from "sonner"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import { QueryError } from "@/components/shared/query-states"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { formatVnd } from "@/features/billing/lib/format-billing"
import {
  useCreateTeacherCourseMutation,
  useDeleteTeacherCourseMutation,
  useTeacherCoursesQuery,
} from "@/hooks/use-courses"
import { formatApiError } from "@/lib/api/error-messages"
import type {
  CourseAccessModel,
  CourseStatus,
  CourseUnlockMode,
  TeacherCourseSummary,
} from "@/lib/api/types/courses"

function toSlug(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
}

const STATUS_BADGE: Record<
  CourseStatus,
  { label: string; variant: "success" | "neutral" | "pending" }
> = {
  published: { label: "Đã xuất bản", variant: "success" },
  draft: { label: "Bản nháp", variant: "pending" },
  archived: { label: "Lưu trữ", variant: "neutral" },
}

export default function TeacherCoursesPage() {
  const router = useRouter()
  const coursesQuery = useTeacherCoursesQuery()
  const createMutation = useCreateTeacherCourseMutation()
  const deleteMutation = useDeleteTeacherCourseMutation()

  const [search, setSearch] = React.useState("")
  const [createOpen, setCreateOpen] = React.useState(false)
  const [title, setTitle] = React.useState("")
  const [slug, setSlug] = React.useState("")
  const [slugTouched, setSlugTouched] = React.useState(false)
  const [accessModel, setAccessModel] =
    React.useState<CourseAccessModel>("pro_included")
  const [priceVnd, setPriceVnd] = React.useState("")
  const [unlockMode, setUnlockMode] =
    React.useState<CourseUnlockMode>("free_order")

  const [deleteTarget, setDeleteTarget] =
    React.useState<TeacherCourseSummary | null>(null)

  const filtered = React.useMemo(() => {
    const items = coursesQuery.data ?? []
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.levelTag ?? "").toLowerCase().includes(q)
    )
  }, [coursesQuery.data, search])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanTitle = title.trim()
    const cleanSlug = (slug || toSlug(cleanTitle)).trim().toLowerCase()
    if (!cleanTitle || cleanSlug.length < 2) {
      toast.error("Vui lòng nhập tên khóa học và đường dẫn tĩnh hợp lệ.")
      return
    }
    const parsedPrice = Number(priceVnd)
    if (
      (accessModel === "standalone" || accessModel === "pro_or_standalone") &&
      (!Number.isFinite(parsedPrice) || parsedPrice <= 0)
    ) {
      toast.error("Khóa học bán lẻ cần nhập giá bán VNĐ hợp lệ (> 0).")
      return
    }

    try {
      const created = await createMutation.mutateAsync({
        title: cleanTitle,
        slug: cleanSlug,
        accessModel,
        ...(accessModel !== "pro_included"
          ? { priceVnd: Math.round(parsedPrice) }
          : {}),
        unlockMode,
        status: "draft",
      })
      const createdId = created.id ?? created._id
      toast.success("Đã tạo khóa học mới")
      setCreateOpen(false)
      if (createdId) {
        router.push(`/teacher/courses/${createdId}/edit`)
      }
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tạo khóa học."))
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-10">
      <WorkspaceHeader
        title="Quản lý Khóa học Video"
        description="Xây dựng giáo trình Chương/Bài học, tài liệu PDF bảo mật và quản lý học viên."
        actions={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <IconPlus data-icon="inline-start" aria-hidden />
            <span>Tạo khóa học mới</span>
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <IconSearch
          size={15}
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên khóa học hoặc đường dẫn tĩnh..."
          aria-label="Tìm kiếm khóa học"
          className="pl-9 text-xs"
        />
      </div>

      {coursesQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-48 w-full rounded-xl" />
          ))}
        </div>
      ) : coursesQuery.isError ? (
        <QueryError
          error={coursesQuery.error}
          fallbackMessage="Không tải được danh sách khóa học."
          onRetry={() => void coursesQuery.refetch()}
        />
      ) : filtered.length === 0 ? (
        <Empty className="border border-dashed border-border bg-surface py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
              <Video aria-hidden />
            </EmptyMedia>
            <EmptyTitle className="text-base font-semibold">
              Chưa có khóa học nào
            </EmptyTitle>
            <EmptyDescription className="text-xs">
              Bấm &ldquo;Tạo khóa học mới&rdquo; để bắt đầu thiết kế lộ trình bài giảng video cho học viên.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <IconPlus data-icon="inline-start" aria-hidden />
              <span>Tạo khóa học mới</span>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => {
            const st = STATUS_BADGE[course.status]
            return (
              <Card key={course.id} className="flex flex-col border-border bg-surface">
                <CardHeader className="gap-1.5 pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={st.variant}>{st.label}</Badge>
                    <Badge variant="neutral" className="text-[10px]">
                      {course.unlockMode === "sequential" ? "Tuần tự" : "Tự do"}
                    </Badge>
                  </div>
                  <CardTitle className="line-clamp-2 font-heading text-base font-semibold">
                    {course.title}
                  </CardTitle>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    /{course.slug}
                  </p>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col gap-2 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between">
                    <span>Bài học:</span>
                    <span className="font-mono font-semibold text-foreground tabular-nums">
                      {course.stats.lessonCount} bài
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <IconUsers size={13} aria-hidden /> Học viên:
                    </span>
                    <span className="font-mono font-semibold text-foreground tabular-nums">
                      {course.stats.enrolledCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Hình thức:</span>
                    <span className="font-medium text-foreground">
                      {course.accessModel === "pro_included"
                        ? "Gói PRO"
                        : course.priceVnd
                          ? formatVnd(course.priceVnd)
                          : "Bán lẻ"}
                    </span>
                  </div>
                </CardContent>

                <CardFooter className="flex items-center justify-between gap-2 border-t border-border pt-3">
                  <Button asChild size="sm" variant="default" className="flex-1">
                    <Link href={`/teacher/courses/${course.id}/edit`}>
                      <IconEdit data-icon="inline-start" aria-hidden />
                      <span>Mở trình soạn khóa học</span>
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Xóa khóa học ${course.title}`}
                    onClick={() => setDeleteTarget(course)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <IconTrash size={15} aria-hidden />
                  </Button>
                </CardFooter>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create Course Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Tạo khóa học video mới</DialogTitle>
            <DialogDescription className="text-xs">
              Khởi tạo thông tin cơ bản trước khi vào trình soạn khóa học thêm chương và bài học.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <Field>
              <FieldLabel htmlFor="new-course-title">Tên khóa học</FieldLabel>
              <Input
                id="new-course-title"
                value={title}
                onChange={(e) => {
                  const val = e.target.value
                  setTitle(val)
                  if (!slugTouched) setSlug(toSlug(val))
                }}
                placeholder="VD: IELTS Foundation 0 → 5.0"
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="new-course-slug">Đường dẫn tĩnh</FieldLabel>
              <Input
                id="new-course-slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  setSlug(e.target.value.toLowerCase())
                }}
                placeholder="ielts-foundation-5-0"
                className="font-mono"
                required
              />
            </Field>

            <Field>
              <FieldLabel>Mô hình truy cập</FieldLabel>
              <Select
                value={accessModel}
                onValueChange={(v) => setAccessModel(v as CourseAccessModel)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pro_included">Nằm trong gói PRO</SelectItem>
                  <SelectItem value="standalone">Bán lẻ qua VietQR</SelectItem>
                  <SelectItem value="pro_or_standalone">
                    PRO hoặc mua lẻ VietQR
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>

            {accessModel !== "pro_included" && (
              <Field>
                <FieldLabel htmlFor="new-course-price">Giá bán lẻ (VNĐ)</FieldLabel>
                <Input
                  id="new-course-price"
                  type="number"
                  min={1000}
                  step={1000}
                  value={priceVnd}
                  onChange={(e) => setPriceVnd(e.target.value)}
                  placeholder="990000"
                  className="font-mono tabular-nums"
                  required
                />
              </Field>
            )}

            <Field>
              <FieldLabel>Chế độ mở bài học</FieldLabel>
              <Select
                value={unlockMode}
                onValueChange={(v) => setUnlockMode(v as CourseUnlockMode)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free_order">Mở tự do các bài</SelectItem>
                  <SelectItem value="sequential">
                    Học tuần tự (hoàn thành bài trước)
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setCreateOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Đang tạo..." : "Tạo & Mở trình soạn"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete/Archive Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa hoặc lưu trữ khóa học?</AlertDialogTitle>
            <AlertDialogDescription>
              Nếu khóa học &ldquo;{deleteTarget?.title}&rdquo; đã có học viên ghi danh, hệ thống sẽ chuyển sang trạng thái Lưu trữ để bảo toàn lịch sử học tập.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deleteTarget) return
                try {
                  const res = await deleteMutation.mutateAsync(deleteTarget.id)
                  toast.success(
                    res.archived
                      ? "Đã chuyển khóa học sang Lưu trữ"
                      : "Đã xóa khóa học"
                  )
                } catch (err) {
                  toast.error(formatApiError(err, "Không thể xóa khóa học."))
                } finally {
                  setDeleteTarget(null)
                }
              }}
            >
              Xác nhận
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
