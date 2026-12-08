"use client"

import * as React from "react"
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import {
  IconBook,
  IconDeviceFloppy,
  IconEdit,
  IconFileText,
  IconGripVertical,
  IconPhoto,
  IconPlus,
  IconTrash,
  IconUpload,
  IconUserPlus,
  IconUsers,
  IconVideo,
} from "@tabler/icons-react"
import { Users } from "kubai-icons-react"
import { toast } from "sonner"
import { MediaPicker } from "@/components/shared/media-picker"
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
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
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { RichTextEditor } from "@/features/rich-text/lazy-editor"
import { richDocToPlainText } from "@/features/rich-text/plain-text"
import { formatVnd } from "@/features/billing/lib/format-billing"
import { useClassesQuery } from "@/hooks/use-classes"
import {
  useCourseEnrollmentsQuery,
  useCreateCourseChapterMutation,
  useCreateCourseLessonMutation,
  useDeleteCourseChapterMutation,
  useDeleteCourseLessonMutation,
  useGrantCourseEnrollmentsMutation,
  useReorderCourseChaptersMutation,
  useReorderCourseLessonsMutation,
  useRevokeCourseEnrollmentMutation,
  useUpdateCourseChapterMutation,
  useUpdateCourseEnrollmentMutation,
  useUpdateCourseLessonMutation,
  useUpdateTeacherCourseMutation,
} from "@/hooks/use-courses"
import { useExamsQuery } from "@/hooks/use-exams"
import { useConfirmMediaMutation, usePresignMediaMutation } from "@/hooks/use-media"
import { useRegisteredStudentsQuery } from "@/hooks/use-students"
import { formatApiError } from "@/lib/api/error-messages"
import type { RichDoc, SkillType } from "@/lib/api/types/common"
import type {
  CourseAccessModel,
  CourseDocCategory,
  CourseEnrollmentRow,
  CourseLessonDocumentInput,
  CourseStatus,
  CourseUnlockMode,
  TeacherCourseChapterDto,
  TeacherCourseDetail,
  TeacherCourseLessonDto,
} from "@/lib/api/types/courses"
import { formatDateShort, SKILL_LABEL } from "@/lib/format"
import { uploadWithProgress } from "@/lib/media-file"
import { parseVideoEmbed } from "@/lib/video-embed"

const ALL_SKILLS: SkillType[] = ["listening", "reading", "writing", "speaking"]

const DOC_CATEGORY_LABELS: Record<CourseDocCategory, string> = {
  class_material: "Tài liệu trên lớp",
  homework: "Bài tập về nhà",
  slide: "Slide bài giảng",
}

const ENROLLMENT_STATUS_META: Record<
  CourseEnrollmentRow["status"],
  { label: string; variant: "success" | "neutral" | "destructive" }
> = {
  active: { label: "Đang học", variant: "success" },
  expired: { label: "Hết hạn", variant: "neutral" },
  revoked: { label: "Đã thu hồi", variant: "destructive" },
}

function SortableChapterCard({
  chapter,
  onRenameChapter,
  onDeleteChapter,
  onAddLesson,
  onEditLesson,
  onDeleteLesson,
  onReorderLessons,
}: {
  chapter: TeacherCourseChapterDto
  onRenameChapter: (chapter: TeacherCourseChapterDto) => void
  onDeleteChapter: (chapter: TeacherCourseChapterDto) => void
  onAddLesson: (chapterId: string) => void
  onEditLesson: (lesson: TeacherCourseLessonDto) => void
  onDeleteLesson: (lesson: TeacherCourseLessonDto) => void
  onReorderLessons: (chapterId: string, lessonIds: string[]) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: chapter.id,
  })

  const lessonSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const handleLessonDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIdx = chapter.lessons.findIndex((l) => l.id === String(active.id))
    const newIdx = chapter.lessons.findIndex((l) => l.id === String(over.id))
    if (oldIdx < 0 || newIdx < 0) return
    const nextOrder = arrayMove(chapter.lessons, oldIdx, newIdx).map((l) => l.id)
    onReorderLessons(chapter.id, nextOrder)
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-xl border border-border bg-surface shadow-[var(--elevation-card)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-subtle/60 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            aria-label={`Kéo sắp xếp ${chapter.title}`}
            className="cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <IconGripVertical size={16} aria-hidden />
          </button>
          <h3 className="truncate font-heading text-sm font-semibold text-foreground">
            {chapter.title}
          </h3>
          <Badge variant="neutral" className="font-mono text-[10px] tabular-nums">
            {chapter.lessons.length} bài
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onAddLesson(chapter.id)}
            className="h-7 px-2 text-xs"
          >
            <IconPlus data-icon="inline-start" aria-hidden />
            <span>Thêm bài học</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Đổi tên ${chapter.title}`}
            onClick={() => onRenameChapter(chapter)}
          >
            <IconEdit size={15} aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Xóa ${chapter.title}`}
            onClick={() => onDeleteChapter(chapter)}
            className="text-muted-foreground hover:text-destructive"
          >
            <IconTrash size={15} aria-hidden />
          </Button>
        </div>
      </div>

      <div className="divide-y divide-border p-2">
        {chapter.lessons.length === 0 ? (
          <p className="px-3 py-4 text-center text-xs text-muted-foreground">
            Chương này chưa có bài học nào. Bấm &ldquo;Thêm bài học&rdquo; để bắt đầu.
          </p>
        ) : (
          <DndContext
            sensors={lessonSensors}
            collisionDetection={closestCenter}
            onDragEnd={handleLessonDragEnd}
          >
            <SortableContext
              items={chapter.lessons.map((l) => l.id)}
              strategy={verticalListSortingStrategy}
            >
              {chapter.lessons.map((lesson) => (
                <SortableLessonRow
                  key={lesson.id}
                  lesson={lesson}
                  onEdit={() => onEditLesson(lesson)}
                  onDelete={() => onDeleteLesson(lesson)}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  )
}

function SortableLessonRow({
  lesson,
  onEdit,
  onDelete,
}: {
  lesson: TeacherCourseLessonDto
  onEdit: () => void
  onDelete: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: lesson.id,
  })

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-2.5 py-2.5 transition-colors hover:bg-surface-hover"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          aria-label={`Kéo sắp xếp ${lesson.title}`}
          className="cursor-grab text-muted-foreground hover:text-foreground active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <IconGripVertical size={15} aria-hidden />
        </button>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-xs font-medium text-foreground">
              {lesson.title}
            </span>
            {lesson.isFreePreview && (
              <Badge variant="categoryTeal" className="text-[10px]">
                Học thử
              </Badge>
            )}
            {lesson.status === "draft" && (
              <Badge variant="neutral" className="text-[10px]">
                Nháp
              </Badge>
            )}
            {lesson.video && (
              <Badge variant="info" className="gap-1 text-[10px]">
                <IconVideo size={11} aria-hidden />
                <span>{lesson.video.provider === "vimeo" ? "Vimeo" : "YouTube"}</span>
              </Badge>
            )}
            {lesson.documents.length > 0 && (
              <Badge variant="secondary" className="gap-1 text-[10px]">
                <IconFileText size={11} aria-hidden />
                <span>{lesson.documents.length} PDF</span>
              </Badge>
            )}
            {lesson.practiceExamId && (
              <Badge variant="categoryBlue" className="text-[10px]">
                Có bài thực hành
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onEdit}
          className="h-7 px-2 text-xs"
        >
          <IconEdit data-icon="inline-start" aria-hidden />
          <span>Sửa</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Xóa ${lesson.title}`}
          onClick={onDelete}
          className="text-muted-foreground hover:text-destructive"
        >
          <IconTrash size={14} aria-hidden />
        </Button>
      </div>
    </div>
  )
}

export interface CourseBuilderProps {
  course: TeacherCourseDetail
}

export function CourseBuilder({ course }: CourseBuilderProps) {
  const courseSyncKey = React.useMemo(
    () =>
      JSON.stringify({
        id: course.id,
        title: course.title,
        slug: course.slug,
        subtitle: course.subtitle ?? "",
        levelTag: course.levelTag ?? "",
        skills: course.skills ?? [],
        outcomes: course.outcomes ?? [],
        coverMediaId: course.coverMediaId,
        coverUrl: course.coverUrl,
        accessModel: course.accessModel,
        priceVnd: course.priceVnd ?? null,
        defaultDurationDays: course.defaultDurationDays ?? null,
        unlockMode: course.unlockMode,
        status: course.status,
        descriptionDoc: course.descriptionDoc ?? null,
        descriptionText: course.descriptionText ?? null,
      }),
    [course]
  )
  const [syncedCourseKey, setSyncedCourseKey] = React.useState(courseSyncKey)

  // Course metadata state
  const [title, setTitle] = React.useState(course.title)
  const [slug, setSlug] = React.useState(course.slug)
  const [subtitle, setSubtitle] = React.useState(course.subtitle ?? "")
  const [levelTag, setLevelTag] = React.useState(course.levelTag ?? "")
  const [skills, setSkills] = React.useState<SkillType[]>(course.skills ?? [])
  const [outcomesText, setOutcomesText] = React.useState(
    (course.outcomes ?? []).join("\n")
  )
  const [coverMediaId, setCoverMediaId] = React.useState<string | null>(
    course.coverMediaId
  )
  const [coverUrl, setCoverUrl] = React.useState<string | null>(course.coverUrl)
  const [coverPickerOpen, setCoverPickerOpen] = React.useState(false)
  const [accessModel, setAccessModel] = React.useState<CourseAccessModel>(
    course.accessModel
  )
  const [priceVnd, setPriceVnd] = React.useState<string>(
    course.priceVnd ? String(course.priceVnd) : ""
  )
  const [durationSelect, setDurationSelect] = React.useState<string>(
    course.defaultDurationDays === null
      ? "lifetime"
      : String(course.defaultDurationDays ?? 180)
  )
  const [unlockMode, setUnlockMode] = React.useState<CourseUnlockMode>(
    course.unlockMode
  )
  const [status, setStatus] = React.useState<CourseStatus>(course.status)
  const [descriptionDoc, setDescriptionDoc] = React.useState<RichDoc | null>(
    course.descriptionDoc
  )

  if (syncedCourseKey !== courseSyncKey) {
    setSyncedCourseKey(courseSyncKey)
    setTitle(course.title)
    setSlug(course.slug)
    setSubtitle(course.subtitle ?? "")
    setLevelTag(course.levelTag ?? "")
    setSkills(course.skills ?? [])
    setOutcomesText((course.outcomes ?? []).join("\n"))
    setCoverMediaId(course.coverMediaId)
    setCoverUrl(course.coverUrl)
    setAccessModel(course.accessModel)
    setPriceVnd(course.priceVnd ? String(course.priceVnd) : "")
    setDurationSelect(
      course.defaultDurationDays === null
        ? "lifetime"
        : String(course.defaultDurationDays ?? 180)
    )
    setUnlockMode(course.unlockMode)
    setStatus(course.status)
    setDescriptionDoc(course.descriptionDoc)
  }

  const [newChapterTitle, setNewChapterTitle] = React.useState("")
  const [renamingChapter, setRenamingChapter] =
    React.useState<TeacherCourseChapterDto | null>(null)
  const [renameChapterValue, setRenameChapterValue] = React.useState("")

  // Lesson modal state
  const [lessonModalOpen, setLessonModalOpen] = React.useState(false)
  const [editingLessonId, setEditingLessonId] = React.useState<string | null>(null)
  const [lessonChapterId, setLessonChapterId] = React.useState<string>("")
  const [lessonTitle, setLessonTitle] = React.useState("")
  const [lessonFreePreview, setLessonFreePreview] = React.useState(false)
  const [lessonVideoUrl, setLessonVideoUrl] = React.useState("")
  const [lessonVideoDuration, setLessonVideoDuration] = React.useState("")
  const [lessonThresholdPct, setLessonThresholdPct] = React.useState("80")
  const [lessonDocs, setLessonDocs] = React.useState<CourseLessonDocumentInput[]>([])
  const [lessonExamId, setLessonExamId] = React.useState<string>("none")
  const [lessonRequirePractice, setLessonRequirePractice] = React.useState(false)
  const [lessonSummaryDoc, setLessonSummaryDoc] = React.useState<RichDoc | null>(null)
  const [lessonStatus, setLessonStatus] = React.useState<"draft" | "published">(
    "published"
  )
  const [uploadingPdf, setUploadingPdf] = React.useState(false)
  const [pdfUploadCategory, setPdfUploadCategory] =
    React.useState<CourseDocCategory>("class_material")
  const [pdfUploadTitle, setPdfUploadTitle] = React.useState("")
  const pdfInputRef = React.useRef<HTMLInputElement | null>(null)

  // Confirm delete states
  const [deleteChapterTarget, setDeleteChapterTarget] =
    React.useState<TeacherCourseChapterDto | null>(null)
  const [deleteLessonTarget, setDeleteLessonTarget] =
    React.useState<TeacherCourseLessonDto | null>(null)

  // Enrollments tab states
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = React.useState<string>("all")
  const [grantDialogOpen, setGrantDialogOpen] = React.useState(false)
  const [grantTargetMode, setGrantTargetMode] = React.useState<"students" | "class">(
    "students"
  )
  const [selectedStudentIds, setSelectedStudentIds] = React.useState<string[]>([])
  const [selectedClassId, setSelectedClassId] = React.useState<string>("")
  const [grantDuration, setGrantDuration] = React.useState<string>("180")
  const [editingEnrollment, setEditingEnrollment] =
    React.useState<CourseEnrollmentRow | null>(null)
  const [editExpiryDate, setEditExpiryDate] = React.useState<string>("")
  const [revokeTarget, setRevokeTarget] =
    React.useState<CourseEnrollmentRow | null>(null)

  // Mutations & Queries
  const updateCourseMutation = useUpdateTeacherCourseMutation(course.id)
  const createChapterMutation = useCreateCourseChapterMutation(course.id)
  const updateChapterMutation = useUpdateCourseChapterMutation(course.id)
  const deleteChapterMutation = useDeleteCourseChapterMutation(course.id)
  const reorderChaptersMutation = useReorderCourseChaptersMutation(course.id)
  const createLessonMutation = useCreateCourseLessonMutation(course.id)
  const updateLessonMutation = useUpdateCourseLessonMutation(course.id)
  const deleteLessonMutation = useDeleteCourseLessonMutation(course.id)
  const reorderLessonsMutation = useReorderCourseLessonsMutation(course.id)

  const presignMutation = usePresignMediaMutation()
  const confirmMediaMutation = useConfirmMediaMutation()

  const examsQuery = useExamsQuery({ kind: "practice", limit: 100 }, true)
  const practiceExams = examsQuery.data?.items ?? []

  const enrollmentsQuery = useCourseEnrollmentsQuery(
    course.id,
    enrollmentStatusFilter === "all"
      ? { limit: 50 }
      : {
          limit: 50,
          status: enrollmentStatusFilter as CourseEnrollmentRow["status"],
        },
    true
  )
  const grantEnrollmentsMutation = useGrantCourseEnrollmentsMutation(course.id)
  const updateEnrollmentMutation = useUpdateCourseEnrollmentMutation(course.id)
  const revokeEnrollmentMutation = useRevokeCourseEnrollmentMutation(course.id)

  const classesQuery = useClassesQuery(grantDialogOpen)
  const studentsQuery = useRegisteredStudentsQuery(
    { limit: 100, status: "active" },
    grantDialogOpen
  )

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const videoPreview = React.useMemo(
    () => parseVideoEmbed(lessonVideoUrl),
    [lessonVideoUrl]
  )

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsedPrice = Number(priceVnd)
    if (
      (accessModel === "standalone" || accessModel === "pro_or_standalone") &&
      (!Number.isFinite(parsedPrice) || parsedPrice <= 0)
    ) {
      toast.error("Vui lòng nhập giá bán lẻ VNĐ hợp lệ (> 0).")
      return
    }

    const defaultDurationDays =
      durationSelect === "lifetime" ? null : Number(durationSelect)
    const outcomes = outcomesText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 12)

    try {
      await updateCourseMutation.mutateAsync({
        title: title.trim(),
        slug: slug.trim().toLowerCase(),
        subtitle: subtitle.trim() || null,
        levelTag: levelTag.trim() || null,
        skills,
        outcomes,
        coverMediaId,
        accessModel,
        priceVnd:
          accessModel === "pro_included" ? null : Math.round(parsedPrice),
        defaultDurationDays,
        unlockMode,
        status,
        descriptionDoc,
        descriptionText: descriptionDoc
          ? richDocToPlainText(descriptionDoc)
          : course.descriptionText,
      })
      toast.success("Đã lưu thông tin khóa học")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể lưu khóa học."))
    }
  }

  const handleCreateChapter = async () => {
    const trimmed = newChapterTitle.trim()
    if (!trimmed) {
      toast.error("Vui lòng nhập tên chương học.")
      return
    }
    try {
      await createChapterMutation.mutateAsync({ title: trimmed })
      setNewChapterTitle("")
      toast.success("Đã thêm chương học mới")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tạo chương học."))
    }
  }

  const handleChapterDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIdx = course.chapters.findIndex((c) => c.id === String(active.id))
    const newIdx = course.chapters.findIndex((c) => c.id === String(over.id))
    if (oldIdx < 0 || newIdx < 0) return
    const orderedIds = arrayMove(course.chapters, oldIdx, newIdx).map((c) => c.id)
    try {
      await reorderChaptersMutation.mutateAsync(orderedIds)
      toast.success("Đã cập nhật thứ tự chương")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể sắp xếp chương."))
    }
  }

  const handleReorderLessonsInChapter = async (
    chapterId: string,
    lessonIds: string[]
  ) => {
    try {
      await reorderLessonsMutation.mutateAsync(
        lessonIds.map((lessonId, index) => ({
          lessonId,
          chapterId,
          order: index,
        }))
      )
      toast.success("Đã cập nhật thứ tự bài học")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể sắp xếp bài học."))
    }
  }

  const openAddLessonModal = (chapterId: string) => {
    setEditingLessonId(null)
    setLessonChapterId(chapterId)
    setLessonTitle("")
    setLessonFreePreview(false)
    setLessonVideoUrl("")
    setLessonVideoDuration("")
    setLessonThresholdPct("80")
    setLessonDocs([])
    setLessonExamId("none")
    setLessonRequirePractice(false)
    setLessonSummaryDoc(null)
    setLessonStatus("published")
    setPdfUploadTitle("")
    setLessonModalOpen(true)
  }

  const openEditLessonModal = (lesson: TeacherCourseLessonDto) => {
    setEditingLessonId(lesson.id)
    setLessonChapterId(lesson.chapterId)
    setLessonTitle(lesson.title)
    setLessonFreePreview(lesson.isFreePreview)
    setLessonVideoUrl(lesson.video?.sourceUrl ?? "")
    setLessonVideoDuration(
      lesson.video?.durationSec ? String(lesson.video.durationSec) : ""
    )
    setLessonThresholdPct(
      String(lesson.video?.completionThresholdPct ?? 80)
    )
    setLessonDocs(
      lesson.documents.map((d) => ({
        _id: d.id,
        title: d.title,
        category: d.category,
        mediaId: d.mediaId,
        ...(d.pageCount ? { pageCount: d.pageCount } : {}),
      }))
    )
    setLessonExamId(lesson.practiceExamId ?? "none")
    setLessonRequirePractice(lesson.requirePracticeSubmit)
    setLessonSummaryDoc(lesson.summaryDoc)
    setLessonStatus(lesson.status)
    setPdfUploadTitle("")
    setLessonModalOpen(true)
  }

  const handleUploadPdfFile = async (file: File) => {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Vui lòng chỉ chọn tệp PDF.")
      return
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error("Tệp PDF tối đa 20MB.")
      return
    }

    setUploadingPdf(true)
    try {
      const presign = await presignMutation.mutateAsync({
        filename: file.name,
        mimeType: "application/pdf",
        type: "document",
        size: file.size,
      })
      await uploadWithProgress(presign.uploadUrl, file, "application/pdf", () => {})
      await confirmMediaMutation.mutateAsync(presign.mediaId)

      const docTitle =
        pdfUploadTitle.trim() || file.name.replace(/\.pdf$/i, "") || "Tài liệu PDF"
      setLessonDocs((prev) => [
        ...prev,
        {
          title: docTitle,
          category: pdfUploadCategory,
          mediaId: presign.mediaId,
        },
      ])
      setPdfUploadTitle("")
      toast.success(`Đã tải lên ${docTitle}`)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể tải tệp PDF lên máy chủ."))
    } finally {
      setUploadingPdf(false)
      if (pdfInputRef.current) pdfInputRef.current.value = ""
    }
  }

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!lessonTitle.trim()) {
      toast.error("Vui lòng nhập tên bài học.")
      return
    }
    const trimmedUrl = lessonVideoUrl.trim()
    if (trimmedUrl && !parseVideoEmbed(trimmedUrl)) {
      toast.error("Link video chỉ hỗ trợ YouTube hoặc Vimeo hợp lệ.")
      return
    }

    const durationNum = Number(lessonVideoDuration)
    const thresholdNum = Number(lessonThresholdPct)
    const videoPayload = trimmedUrl
      ? {
          sourceUrl: trimmedUrl,
          ...(Number.isFinite(durationNum) && durationNum > 0
            ? { durationSec: Math.round(durationNum) }
            : {}),
          completionThresholdPct: Number.isFinite(thresholdNum)
            ? Math.min(95, Math.max(50, Math.round(thresholdNum)))
            : 80,
        }
      : null

    const payload = {
      chapterId: lessonChapterId,
      title: lessonTitle.trim(),
      isFreePreview: lessonFreePreview,
      video: videoPayload,
      documents: lessonDocs,
      practiceExamId: lessonExamId === "none" ? null : lessonExamId,
      requirePracticeSubmit: lessonExamId === "none" ? false : lessonRequirePractice,
      summaryDoc: lessonSummaryDoc,
      summaryText: lessonSummaryDoc ? richDocToPlainText(lessonSummaryDoc) : null,
      status: lessonStatus,
    }

    try {
      if (editingLessonId) {
        await updateLessonMutation.mutateAsync({
          lessonId: editingLessonId,
          payload,
        })
        toast.success("Đã cập nhật bài học")
      } else {
        await createLessonMutation.mutateAsync(payload)
        toast.success("Đã thêm bài học mới")
      }
      setLessonModalOpen(false)
    } catch (err) {
      toast.error(formatApiError(err, "Không thể lưu bài học."))
    }
  }

  const handleGrantEnrollments = async () => {
    const durationDays =
      grantDuration === "lifetime" ? null : Number(grantDuration)
    if (grantTargetMode === "students" && selectedStudentIds.length === 0) {
      toast.error("Vui lòng chọn ít nhất một học viên.")
      return
    }
    if (grantTargetMode === "class" && !selectedClassId) {
      toast.error("Vui lòng chọn lớp học.")
      return
    }

    try {
      const res = await grantEnrollmentsMutation.mutateAsync({
        ...(grantTargetMode === "students"
          ? { studentIds: selectedStudentIds }
          : { classId: selectedClassId }),
        durationDays,
      })
      toast.success(`Đã cấp quyền học cho ${res.grantedCount} học viên`)
      setGrantDialogOpen(false)
      setSelectedStudentIds([])
      setSelectedClassId("")
    } catch (err) {
      toast.error(formatApiError(err, "Không thể cấp quyền học viên."))
    }
  }

  const enrollments = enrollmentsQuery.data?.items ?? []

  return (
    <div className="flex flex-col gap-6">
      <Tabs defaultValue="curriculum">
        <TabsList>
          <TabsTrigger value="curriculum" className="gap-1.5">
            <IconBook size={15} aria-hidden />
            <span>Nội dung &amp; Chương trình</span>
          </TabsTrigger>
          <TabsTrigger value="students" className="gap-1.5">
            <IconUsers size={15} aria-hidden />
            <span>Học viên &amp; Tiến độ</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Course Metadata + Chapters & Lessons DnD */}
        <TabsContent value="curriculum" className="mt-5 flex flex-col gap-6">
          <form onSubmit={handleSaveCourse}>
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                <CardTitle className="font-heading text-base font-semibold">
                  Thông tin khóa học
                </CardTitle>
                <Button
                  type="submit"
                  size="sm"
                  disabled={updateCourseMutation.isPending}
                >
                  <IconDeviceFloppy data-icon="inline-start" aria-hidden />
                  <span>
                    {updateCourseMutation.isPending
                      ? "Đang lưu..."
                      : "Lưu thay đổi khóa học"}
                  </span>
                </Button>
              </CardHeader>

              <CardContent className="grid grid-cols-1 gap-4 pt-5 md:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="course-title">Tên khóa học</FieldLabel>
                  <Input
                    id="course-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="course-slug">Đường dẫn (Slug)</FieldLabel>
                  <Input
                    id="course-slug"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase())}
                    className="font-mono"
                    required
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="course-subtitle">Mô tả ngắn</FieldLabel>
                  <Input
                    id="course-subtitle"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="VD: Lộ trình toàn diện từ Band 5.0 lên 6.5"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="course-level">Trình độ mục tiêu</FieldLabel>
                  <Input
                    id="course-level"
                    value={levelTag}
                    onChange={(e) => setLevelTag(e.target.value)}
                    placeholder="VD: 5.0 → 6.5"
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
                    <FieldLabel htmlFor="course-price">Giá bán lẻ (VNĐ)</FieldLabel>
                    <Input
                      id="course-price"
                      type="number"
                      min={1000}
                      step={1000}
                      value={priceVnd}
                      onChange={(e) => setPriceVnd(e.target.value)}
                      placeholder="1200000"
                      className="font-mono tabular-nums"
                    />
                  </Field>
                )}

                <Field>
                  <FieldLabel>Thời hạn học mặc định</FieldLabel>
                  <Select value={durationSelect} onValueChange={setDurationSelect}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="180">6 tháng (180 ngày)</SelectItem>
                      <SelectItem value="365">1 năm (365 ngày)</SelectItem>
                      <SelectItem value="lifetime">Trọn đời</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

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

                <Field>
                  <FieldLabel>Trạng thái xuất bản</FieldLabel>
                  <Select
                    value={status}
                    onValueChange={(v) => setStatus(v as CourseStatus)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Bản nháp</SelectItem>
                      <SelectItem value="published">Đã xuất bản</SelectItem>
                      <SelectItem value="archived">Lưu trữ</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel>Ảnh bìa khóa học</FieldLabel>
                  <div className="flex flex-wrap items-center gap-3">
                    {coverUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={coverUrl}
                        alt={title}
                        className="h-12 w-20 rounded-md border border-border object-cover"
                      />
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCoverPickerOpen(true)}
                    >
                      <IconPhoto data-icon="inline-start" aria-hidden />
                      <span>{coverMediaId ? "Đổi ảnh bìa" : "Chọn ảnh bìa"}</span>
                    </Button>
                  </div>
                </Field>

                <Field className="md:col-span-2">
                  <FieldLabel>Kỹ năng liên quan</FieldLabel>
                  <div className="flex flex-wrap gap-3">
                    {ALL_SKILLS.map((sk) => {
                      const checked = skills.includes(sk)
                      return (
                        <label
                          key={sk}
                          className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-bg-subtle/40 px-3 py-1.5 text-xs"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(val) => {
                              setSkills((prev) =>
                                val ? [...prev, sk] : prev.filter((item) => item !== sk)
                              )
                            }}
                          />
                          <span>{SKILL_LABEL[sk]}</span>
                        </label>
                      )
                    })}
                  </div>
                </Field>

                <Field className="md:col-span-2">
                  <FieldLabel htmlFor="course-outcomes">
                    Mục tiêu đầu ra (mỗi dòng 1 mục tiêu)
                  </FieldLabel>
                  <Textarea
                    id="course-outcomes"
                    rows={3}
                    value={outcomesText}
                    onChange={(e) => setOutcomesText(e.target.value)}
                    placeholder="Nắm vững cấu trúc Writing Task 1&#10;Đạt tối thiểu Band 6.5 Reading"
                  />
                </Field>

                <Field className="md:col-span-2">
                  <FieldLabel>Giới thiệu chi tiết khóa học</FieldLabel>
                  <RichTextEditor
                    key={course.id}
                    value={descriptionDoc}
                    legacyText={course.descriptionText}
                    onChange={(doc) => setDescriptionDoc(doc)}
                    placeholder="Soạn mô tả tổng quan, đối tượng học viên và lộ trình khóa học..."
                  />
                </Field>
              </CardContent>
            </Card>
          </form>

          {/* Chapters & Lessons Tree */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div>
                <CardTitle className="font-heading text-base font-semibold">
                  Chương trình học ({course.chapters.length} chương)
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Kéo thả để sắp xếp thứ tự chương và bài học.
                </p>
              </div>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <Input
                  value={newChapterTitle}
                  onChange={(e) => setNewChapterTitle(e.target.value)}
                  placeholder="Tên chương mới..."
                  className="h-8 w-full text-xs sm:w-60"
                />
                <Button
                  type="button"
                  size="sm"
                  disabled={createChapterMutation.isPending}
                  onClick={() => void handleCreateChapter()}
                  className="shrink-0"
                >
                  <IconPlus data-icon="inline-start" aria-hidden />
                  <span>Thêm chương</span>
                </Button>
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-4 pt-5">
              {course.chapters.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Chưa có chương học nào. Nhập tên chương phía trên để bắt đầu xây dựng giáo trình.
                </p>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={(e) => void handleChapterDragEnd(e)}
                >
                  <SortableContext
                    items={course.chapters.map((c) => c.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {course.chapters.map((chapter) => (
                      <SortableChapterCard
                        key={chapter.id}
                        chapter={chapter}
                        onRenameChapter={(ch) => {
                          setRenamingChapter(ch)
                          setRenameChapterValue(ch.title)
                        }}
                        onDeleteChapter={(ch) => setDeleteChapterTarget(ch)}
                        onAddLesson={openAddLessonModal}
                        onEditLesson={openEditLessonModal}
                        onDeleteLesson={(les) => setDeleteLessonTarget(les)}
                        onReorderLessons={(chId, ids) =>
                          void handleReorderLessonsInChapter(chId, ids)
                        }
                      />
                    ))}
                  </SortableContext>
                </DndContext>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Student Enrollments & Progress */}
        <TabsContent value="students" className="mt-5 flex flex-col gap-4">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div>
                <CardTitle className="font-heading text-base font-semibold">
                  Học viên &amp; Tiến độ học tập
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Cấp quyền cho học viên / cả lớp, gia hạn thời gian học hoặc thu hồi quyền.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={enrollmentStatusFilter}
                  onValueChange={setEnrollmentStatusFilter}
                >
                  <SelectTrigger size="sm" className="w-36 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tất cả trạng thái</SelectItem>
                    <SelectItem value="active">Đang học</SelectItem>
                    <SelectItem value="expired">Hết hạn</SelectItem>
                    <SelectItem value="revoked">Đã thu hồi</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => setGrantDialogOpen(true)}
                >
                  <IconUserPlus data-icon="inline-start" aria-hidden />
                  <span>Cấp quyền học viên</span>
                </Button>
              </div>
            </CardHeader>

            <CardContent className="pt-4">
              {enrollmentsQuery.isLoading ? (
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : enrollmentsQuery.isError ? (
                <QueryError
                  error={enrollmentsQuery.error}
                  fallbackMessage="Không tải được danh sách học viên trong khóa học."
                  onRetry={() => void enrollmentsQuery.refetch()}
                />
              ) : enrollments.length === 0 ? (
                <Empty className="border border-dashed border-border py-10">
                  <EmptyHeader>
                    <EmptyMedia variant="icon" className="bg-primary-soft text-primary">
                      <Users aria-hidden />
                    </EmptyMedia>
                    <EmptyTitle className="text-sm font-semibold">
                      Chưa có học viên nào trong khóa học
                    </EmptyTitle>
                    <EmptyDescription className="text-xs">
                      Bấm &ldquo;Cấp quyền học viên&rdquo; để mở khóa cho học viên hoặc cả lớp học.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Học viên</TableHead>
                        <TableHead>Nguồn &amp; Trạng thái</TableHead>
                        <TableHead>Ngày vào / Hết hạn</TableHead>
                        <TableHead>Bài gần nhất</TableHead>
                        <TableHead>Tiến độ</TableHead>
                        <TableHead className="text-right">Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {enrollments.map((row) => {
                        const stMeta = ENROLLMENT_STATUS_META[row.status]
                        return (
                          <TableRow key={row.id}>
                            <TableCell>
                              <div className="font-medium text-foreground">
                                {row.studentName}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {row.studentEmail}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant={stMeta.variant}>{stMeta.label}</Badge>
                                <Badge variant="neutral" className="text-[10px]">
                                  {row.source === "vietqr"
                                    ? "VietQR"
                                    : row.source === "pro"
                                      ? "Gói PRO"
                                      : "GV/Admin cấp"}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs tabular-nums">
                              <div>Vào: {formatDateShort(row.enrolledAt)}</div>
                              <div className="text-muted-foreground">
                                Hạn:{" "}
                                {row.expiresAt
                                  ? formatDateShort(row.expiresAt)
                                  : "Trọn đời"}
                              </div>
                            </TableCell>
                            <TableCell className="max-w-44 truncate text-xs text-muted-foreground">
                              {row.lastLessonTitle ?? "Chưa học"}
                            </TableCell>
                            <TableCell className="min-w-32">
                              <div className="flex items-center gap-2">
                                <Progress value={row.progressPct} className="h-1.5 flex-1" />
                                <span className="font-mono text-xs font-semibold tabular-nums">
                                  {row.progressPct}%
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 px-2 text-xs"
                                  onClick={() => {
                                    setEditingEnrollment(row)
                                    setEditExpiryDate(
                                      row.expiresAt ? row.expiresAt.slice(0, 10) : ""
                                    )
                                  }}
                                >
                                  Gia hạn
                                </Button>
                                {row.status !== "revoked" && (
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                                    onClick={() => setRevokeTarget(row)}
                                  >
                                    Thu hồi
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Media Picker for Course Cover */}
      <MediaPicker
        open={coverPickerOpen}
        onOpenChange={setCoverPickerOpen}
        type="image"
        onSelect={(asset) => {
          setCoverMediaId(asset.id)
          setCoverUrl(asset.url)
        }}
      />

      {/* Rename Chapter Dialog */}
      <Dialog
        open={Boolean(renamingChapter)}
        onOpenChange={(open) => {
          if (!open) setRenamingChapter(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Đổi tên chương học</DialogTitle>
          </DialogHeader>
          <Input
            value={renameChapterValue}
            onChange={(e) => setRenameChapterValue(e.target.value)}
            placeholder="Nhập tên chương..."
          />
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setRenamingChapter(null)}
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={updateChapterMutation.isPending}
              onClick={async () => {
                if (!renamingChapter || !renameChapterValue.trim()) return
                try {
                  await updateChapterMutation.mutateAsync({
                    chapterId: renamingChapter.id,
                    payload: { title: renameChapterValue.trim() },
                  })
                  toast.success("Đã đổi tên chương")
                  setRenamingChapter(null)
                } catch (err) {
                  toast.error(formatApiError(err, "Không thể đổi tên chương."))
                }
              }}
            >
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Lesson Create / Edit Dialog */}
      <Dialog open={lessonModalOpen} onOpenChange={setLessonModalOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingLessonId ? "Chỉnh sửa bài học" : "Thêm bài học mới"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Gắn link video YouTube/Vimeo, tải lên tài liệu PDF chỉ xem và liên kết đề thực hành.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveLesson} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="lesson-title">Tên bài học</FieldLabel>
                <Input
                  id="lesson-title"
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="VD: Bài 1 - Chiến lược đọc hiểu Matching Headings"
                  required
                />
              </Field>

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="lesson-video-url">
                  Link Video (YouTube Unlisted / Vimeo)
                </FieldLabel>
                <Input
                  id="lesson-video-url"
                  value={lessonVideoUrl}
                  onChange={(e) => setLessonVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... hoặc https://vimeo.com/..."
                />
                {lessonVideoUrl.trim() && (
                  <FieldDescription className="text-xs">
                    {videoPreview ? (
                      <span className="text-[var(--success)]">
                        Nhận diện hợp lệ: {videoPreview.provider.toUpperCase()} ({videoPreview.videoId})
                      </span>
                    ) : (
                      <span className="text-destructive">
                        Chưa nhận diện được link YouTube hoặc Vimeo hợp lệ.
                      </span>
                    )}
                  </FieldDescription>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="lesson-duration">Thời lượng (giây)</FieldLabel>
                <Input
                  id="lesson-duration"
                  type="number"
                  min={0}
                  value={lessonVideoDuration}
                  onChange={(e) => setLessonVideoDuration(e.target.value)}
                  placeholder="VD: 900"
                  className="font-mono tabular-nums"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="lesson-threshold">
                  Ngưỡng hoàn thành video (%)
                </FieldLabel>
                <Input
                  id="lesson-threshold"
                  type="number"
                  min={50}
                  max={95}
                  value={lessonThresholdPct}
                  onChange={(e) => setLessonThresholdPct(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </Field>

              <Field>
                <FieldLabel>Đề thực hành từ Kho đề</FieldLabel>
                <Select value={lessonExamId} onValueChange={setLessonExamId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn đề thực hành" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Không gắn đề</SelectItem>
                    {practiceExams.map((ex) => (
                      <SelectItem key={ex.id} value={ex.id}>
                        {ex.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel>Trạng thái bài học</FieldLabel>
                <Select
                  value={lessonStatus}
                  onValueChange={(v) => setLessonStatus(v as "draft" | "published")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Xuất bản</SelectItem>
                    <SelectItem value="draft">Bản nháp</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                <Checkbox
                  checked={lessonFreePreview}
                  onCheckedChange={(v) => setLessonFreePreview(Boolean(v))}
                />
                <span>Cho học thử miễn phí</span>
              </label>

              {lessonExamId !== "none" && (
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                  <Checkbox
                    checked={lessonRequirePractice}
                    onCheckedChange={(v) => setLessonRequirePractice(Boolean(v))}
                  />
                  <span>Bắt buộc nộp đề thực hành để mở bài sau</span>
                </label>
              )}
            </div>

            {/* Protected PDF Attachments */}
            <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-bg-subtle/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Tài liệu PDF đính kèm (chỉ xem, chặn tải)
                </span>
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) void handleUploadPdfFile(f)
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_160px_auto]">
                <Input
                  value={pdfUploadTitle}
                  onChange={(e) => setPdfUploadTitle(e.target.value)}
                  placeholder="Tên hiển thị (để trống lấy tên file)"
                  className="h-8 text-xs"
                />
                <Select
                  value={pdfUploadCategory}
                  onValueChange={(v) => setPdfUploadCategory(v as CourseDocCategory)}
                >
                  <SelectTrigger size="sm" className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="class_material">Tài liệu trên lớp</SelectItem>
                    <SelectItem value="homework">Bài tập về nhà</SelectItem>
                    <SelectItem value="slide">Slide bài giảng</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={uploadingPdf || lessonDocs.length >= 10}
                  onClick={() => pdfInputRef.current?.click()}
                  className="h-8 text-xs"
                >
                  <IconUpload data-icon="inline-start" aria-hidden />
                  <span>{uploadingPdf ? "Đang tải..." : "Tải PDF lên"}</span>
                </Button>
              </div>

              {lessonDocs.length > 0 && (
                <div className="divide-y divide-border rounded-md border border-border bg-surface">
                  {lessonDocs.map((doc, idx) => (
                    <div
                      key={`${doc.mediaId}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <IconFileText size={14} className="shrink-0 text-primary" aria-hidden />
                        <span className="truncate font-medium">{doc.title}</span>
                        <Badge variant="neutral" className="text-[10px]">
                          {DOC_CATEGORY_LABELS[doc.category]}
                        </Badge>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Gỡ tài liệu ${doc.title}`}
                        onClick={() =>
                          setLessonDocs((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <IconTrash size={14} aria-hidden />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Field>
              <FieldLabel>Tóm tắt bài giảng (RichText)</FieldLabel>
              <RichTextEditor
                key={editingLessonId ?? "new"}
                value={lessonSummaryDoc}
                onChange={(doc) => setLessonSummaryDoc(doc)}
                placeholder="Ghi chú tóm tắt trọng tâm bài học cho học viên..."
              />
            </Field>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setLessonModalOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={
                  createLessonMutation.isPending || updateLessonMutation.isPending
                }
              >
                {createLessonMutation.isPending || updateLessonMutation.isPending
                  ? "Đang lưu..."
                  : "Lưu bài học"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Grant Course Access Dialog */}
      <Dialog open={grantDialogOpen} onOpenChange={setGrantDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Cấp quyền truy cập khóa học</DialogTitle>
            <DialogDescription className="text-xs">
              Chọn học viên lẻ hoặc cấp hàng loạt cho toàn bộ học viên trong một lớp.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <Field>
              <FieldLabel>Hình thức cấp quyền</FieldLabel>
              <Select
                value={grantTargetMode}
                onValueChange={(v) => setGrantTargetMode(v as "students" | "class")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="students">Chọn học viên cụ thể</SelectItem>
                  <SelectItem value="class">Cấp cho cả lớp học</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            {grantTargetMode === "class" ? (
              <Field>
                <FieldLabel>Chọn lớp học</FieldLabel>
                <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn lớp..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(classesQuery.data ?? []).map((cls) => (
                      <SelectItem key={cls.id} value={cls.id}>
                        {cls.name} ({cls.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ) : (
              <Field>
                <FieldLabel>Chọn học viên ({selectedStudentIds.length} đã chọn)</FieldLabel>
                <div className="max-h-48 divide-y divide-border overflow-y-auto rounded-md border border-border">
                  {(studentsQuery.data?.items ?? []).map((st) => {
                    const checked = selectedStudentIds.includes(st.id)
                    return (
                      <label
                        key={st.id}
                        className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-xs hover:bg-surface-hover"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) =>
                            setSelectedStudentIds((prev) =>
                              v
                                ? [...prev, st.id]
                                : prev.filter((id) => id !== st.id)
                            )
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium">{st.fullName}</div>
                          <div className="truncate text-[11px] text-muted-foreground">
                            {st.email}
                          </div>
                        </div>
                      </label>
                    )
                  })}
                </div>
              </Field>
            )}

            <Field>
              <FieldLabel>Thời hạn học</FieldLabel>
              <Select value={grantDuration} onValueChange={setGrantDuration}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="180">6 tháng (180 ngày)</SelectItem>
                  <SelectItem value="365">1 năm (365 ngày)</SelectItem>
                  <SelectItem value="lifetime">Trọn đời</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setGrantDialogOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={grantEnrollmentsMutation.isPending}
              onClick={() => void handleGrantEnrollments()}
            >
              {grantEnrollmentsMutation.isPending ? "Đang cấp..." : "Xác nhận cấp quyền"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Enrollment Expiry Dialog */}
      <Dialog
        open={Boolean(editingEnrollment)}
        onOpenChange={(open) => {
          if (!open) setEditingEnrollment(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Gia hạn quyền học</DialogTitle>
            <DialogDescription className="text-xs">
              Học viên: {editingEnrollment?.studentName} ({editingEnrollment?.studentEmail})
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="edit-expiry">
              Ngày hết hạn mới (để trống nếu cấp trọn đời)
            </FieldLabel>
            <Input
              id="edit-expiry"
              type="date"
              value={editExpiryDate}
              onChange={(e) => setEditExpiryDate(e.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditingEnrollment(null)}
            >
              Hủy
            </Button>
            <Button
              type="button"
              disabled={updateEnrollmentMutation.isPending}
              onClick={async () => {
                if (!editingEnrollment) return
                try {
                  await updateEnrollmentMutation.mutateAsync({
                    enrollmentId: editingEnrollment.id,
                    payload: {
                      status: "active",
                      expiresAt: editExpiryDate
                        ? new Date(`${editExpiryDate}T23:59:59.000Z`).toISOString()
                        : null,
                    },
                  })
                  toast.success("Đã cập nhật thời hạn học")
                  setEditingEnrollment(null)
                } catch (err) {
                  toast.error(formatApiError(err, "Không thể gia hạn."))
                }
              }}
            >
              Lưu thay đổi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AlertDialog: Delete Chapter */}
      <AlertDialog
        open={Boolean(deleteChapterTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteChapterTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa chương học?</AlertDialogTitle>
            <AlertDialogDescription>
              Chương &ldquo;{deleteChapterTarget?.title}&rdquo; và toàn bộ bài học bên trong sẽ bị xóa. Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deleteChapterTarget) return
                try {
                  await deleteChapterMutation.mutateAsync(deleteChapterTarget.id)
                  toast.success("Đã xóa chương học")
                } catch (err) {
                  toast.error(formatApiError(err, "Không thể xóa chương học."))
                } finally {
                  setDeleteChapterTarget(null)
                }
              }}
            >
              Xóa chương
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* AlertDialog: Delete Lesson */}
      <AlertDialog
        open={Boolean(deleteLessonTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteLessonTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa bài học?</AlertDialogTitle>
            <AlertDialogDescription>
              Bài học &ldquo;{deleteLessonTarget?.title}&rdquo; sẽ bị xóa khỏi chương trình học.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!deleteLessonTarget) return
                try {
                  await deleteLessonMutation.mutateAsync(deleteLessonTarget.id)
                  toast.success("Đã xóa bài học")
                } catch (err) {
                  toast.error(formatApiError(err, "Không thể xóa bài học."))
                } finally {
                  setDeleteLessonTarget(null)
                }
              }}
            >
              Xóa bài học
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* AlertDialog: Revoke Enrollment */}
      <AlertDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Thu hồi quyền học khóa này?</AlertDialogTitle>
            <AlertDialogDescription>
              Học viên {revokeTarget?.studentName} sẽ không thể tiếp tục truy cập các bài học trả phí trong khóa.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!revokeTarget) return
                try {
                  await revokeEnrollmentMutation.mutateAsync(revokeTarget.id)
                  toast.success("Đã thu hồi quyền học")
                } catch (err) {
                  toast.error(formatApiError(err, "Không thể thu hồi quyền học."))
                } finally {
                  setRevokeTarget(null)
                }
              }}
            >
              Thu hồi quyền
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {course.priceVnd ? (
        <span className="sr-only">{formatVnd(course.priceVnd)}</span>
      ) : null}
    </div>
  )
}
