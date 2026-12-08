"use client"

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"
import { ApiError } from "@/lib/api/client"
import {
  createCourseChapterApi,
  createCourseLessonApi,
  createCourseLessonDiscussionApi,
  createTeacherCourseApi,
  deleteCourseChapterApi,
  deleteCourseLessonApi,
  deleteTeacherCourseApi,
  enrollInCourseApi,
  getCourseBySlugApi,
  getCourseLessonApi,
  getTeacherCourseDetailApi,
  grantCourseEnrollmentsApi,
  listCourseEnrollmentsApi,
  listCourseLessonDiscussionsApi,
  listPublicCoursesApi,
  listTeacherCoursesApi,
  reorderCourseChaptersApi,
  reorderCourseLessonsApi,
  revokeCourseEnrollmentApi,
  updateCourseChapterApi,
  updateCourseEnrollmentApi,
  updateCourseLessonApi,
  updateCourseLessonProgressApi,
  updateTeacherCourseApi,
  type ListCourseEnrollmentsParams,
  type ListPublicCoursesParams,
} from "@/lib/api/courses"
import { formatApiError } from "@/lib/api/error-messages"
import { queryKeys } from "@/lib/api/query-keys"
import type {
  CreateCourseChapterPayload,
  CreateCourseLessonPayload,
  CreateDiscussionPayload,
  CreateTeacherCoursePayload,
  DiscussionSortMode,
  GrantCourseEnrollmentPayload,
  UpdateCourseChapterPayload,
  UpdateCourseEnrollmentPayload,
  UpdateCourseLessonPayload,
  UpdateCourseLessonProgressPayload,
  UpdateTeacherCoursePayload,
} from "@/lib/api/types"

export function usePublicCoursesQuery(
  params: ListPublicCoursesParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.courses.catalog(params),
    queryFn: () => listPublicCoursesApi(params),
    enabled,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  })
}

export function useCourseDetailQuery(slug: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.courses.detail(slug),
    queryFn: () => getCourseBySlugApi(slug),
    enabled: enabled && Boolean(slug),
    staleTime: 30_000,
  })
}

export function useEnrollCourseMutation(slug: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => enrollInCourseApi(slug),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.courses.all })
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
  })
}

export function useCourseLessonQuery(
  slug: string,
  lessonId: string,
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.courses.lesson(slug, lessonId),
    queryFn: () => getCourseLessonApi(slug, lessonId),
    enabled: enabled && Boolean(slug) && Boolean(lessonId),
    staleTime: 15_000,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status > 0 && error.status < 500) {
        return false
      }
      return failureCount < 1
    },
  })
}

export function useUpdateLessonProgressMutation(slug: string, lessonId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateCourseLessonProgressPayload) =>
      updateCourseLessonProgressApi(slug, lessonId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.lesson(slug, lessonId),
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.detail(slug),
      })
      void queryClient.invalidateQueries({
        queryKey: ["courses", "catalog"],
      })
    },
  })
}

export function useCourseLessonDiscussionsInfiniteQuery(
  slug: string,
  lessonId: string,
  sort: DiscussionSortMode,
  enabled = true
) {
  return useInfiniteQuery({
    queryKey: queryKeys.courses.lessonDiscussions(slug, lessonId, sort),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      listCourseLessonDiscussionsApi({
        slug,
        lessonId,
        sort,
        cursor: pageParam,
        limit: 20,
      }),
    getNextPageParam: (lastPage) => lastPage?.nextCursor ?? undefined,
    enabled: enabled && Boolean(slug) && Boolean(lessonId),
    staleTime: 30_000,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status > 0 && error.status < 500) {
        return false
      }
      return failureCount < 1
    },
  })
}

export function useCreateCourseLessonDiscussionMutation(
  slug: string,
  lessonId: string
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (
      payload: Omit<CreateDiscussionPayload, "examId" | "courseLessonId">
    ) => createCourseLessonDiscussionApi(slug, lessonId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["courses", "lessonDiscussions", slug, lessonId],
      })
    },
    onError: (err) => {
      if (
        err instanceof ApiError &&
        (err.status === 429 || err.code === "TOO_MANY_REQUESTS")
      ) {
        toast.error("Bạn đăng quá nhanh, thử lại sau ít phút")
        return
      }
      toast.error(formatApiError(err, "Không thể đăng câu hỏi."))
    },
  })
}

// ---------- Teacher Course Builder Hooks ----------

export function useTeacherCoursesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.courses.teacherList(),
    queryFn: listTeacherCoursesApi,
    enabled,
    staleTime: 30_000,
  })
}

export function useTeacherCourseDetailQuery(courseId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.courses.teacherDetail(courseId),
    queryFn: () => getTeacherCourseDetailApi(courseId),
    enabled: enabled && Boolean(courseId),
    staleTime: 15_000,
  })
}

export function useCreateTeacherCourseMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateTeacherCoursePayload) =>
      createTeacherCourseApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.courses.teacherAll })
      void queryClient.invalidateQueries({ queryKey: ["courses", "catalog"] })
    },
  })
}

export function useUpdateTeacherCourseMutation(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateTeacherCoursePayload) =>
      updateTeacherCourseApi(courseId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.teacherDetail(courseId),
      })
      void queryClient.invalidateQueries({ queryKey: queryKeys.courses.teacherList() })
      void queryClient.invalidateQueries({ queryKey: ["courses", "catalog"] })
    },
  })
}

export function useDeleteTeacherCourseMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (courseId: string) => deleteTeacherCourseApi(courseId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.courses.teacherAll })
      void queryClient.invalidateQueries({ queryKey: ["courses", "catalog"] })
    },
  })
}

export function useCreateCourseChapterMutation(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCourseChapterPayload) =>
      createCourseChapterApi(courseId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.teacherDetail(courseId),
      })
    },
  })
}

export function useUpdateCourseChapterMutation(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      chapterId,
      payload,
    }: {
      chapterId: string
      payload: UpdateCourseChapterPayload
    }) => updateCourseChapterApi(courseId, chapterId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.teacherDetail(courseId),
      })
    },
  })
}

export function useDeleteCourseChapterMutation(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (chapterId: string) => deleteCourseChapterApi(courseId, chapterId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.teacherDetail(courseId),
      })
    },
  })
}

export function useReorderCourseChaptersMutation(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (chapterIds: string[]) =>
      reorderCourseChaptersApi(courseId, chapterIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.teacherDetail(courseId),
      })
    },
  })
}

export function useCreateCourseLessonMutation(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCourseLessonPayload) =>
      createCourseLessonApi(courseId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.teacherDetail(courseId),
      })
    },
  })
}

export function useUpdateCourseLessonMutation(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      lessonId,
      payload,
    }: {
      lessonId: string
      payload: UpdateCourseLessonPayload
    }) => updateCourseLessonApi(courseId, lessonId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.teacherDetail(courseId),
      })
    },
  })
}

export function useDeleteCourseLessonMutation(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (lessonId: string) => deleteCourseLessonApi(courseId, lessonId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.teacherDetail(courseId),
      })
    },
  })
}

export function useReorderCourseLessonsMutation(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (
      items: Array<{ lessonId: string; chapterId: string; order: number }>
    ) => reorderCourseLessonsApi(courseId, items),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.teacherDetail(courseId),
      })
    },
  })
}

export function useCourseEnrollmentsQuery(
  courseId: string,
  params: ListCourseEnrollmentsParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.courses.teacherEnrollments(courseId, params),
    queryFn: () => listCourseEnrollmentsApi(courseId, params),
    enabled: enabled && Boolean(courseId),
    staleTime: 15_000,
    placeholderData: (prev) => prev,
  })
}

export function useGrantCourseEnrollmentsMutation(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: GrantCourseEnrollmentPayload) =>
      grantCourseEnrollmentsApi(courseId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["courses", "teacher", "enrollments", courseId],
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.teacherDetail(courseId),
      })
    },
  })
}

export function useUpdateCourseEnrollmentMutation(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      enrollmentId,
      payload,
    }: {
      enrollmentId: string
      payload: UpdateCourseEnrollmentPayload
    }) => updateCourseEnrollmentApi(courseId, enrollmentId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["courses", "teacher", "enrollments", courseId],
      })
    },
  })
}

export function useRevokeCourseEnrollmentMutation(courseId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (enrollmentId: string) =>
      revokeCourseEnrollmentApi(courseId, enrollmentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["courses", "teacher", "enrollments", courseId],
      })
      void queryClient.invalidateQueries({
        queryKey: queryKeys.courses.teacherDetail(courseId),
      })
    },
  })
}
