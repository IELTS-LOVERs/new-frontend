import { describe, expect, it } from "vitest"
import { ApiError } from "./client"
import {
  ERROR_CODE_VI_MAP,
  formatApiError,
  formatHttpStatusError,
} from "./error-messages"
import { UploadError } from "@/lib/media-file"

const ALL_BACKEND_STANDARD_ERROR_CODES = [
  "VALIDATION_ERROR",
  "INVALID_CREDENTIALS",
  "OLD_PASSWORD_INCORRECT",
  "ACCOUNT_PENDING",
  "ACCOUNT_REJECTED",
  "ACCOUNT_SUSPENDED",
  "CLASS_CODE_INVALID",
  "CLASS_HAS_ACTIVE_ASSIGNMENTS",
  "COLLECTION_EXISTS",
  "COLLECTION_HAS_CHILDREN",
  "INVALID_PARENT",
  "SAME_COLLECTION",
  "STUDENT_ALREADY_IN_CLASS",
  "STUDENT_NOT_IN_CLASS",
  "STUDENT_ID_REQUIRED",
  "INVALID_STUDENT_ID",
  "INVALID_CLASS_ID",
  "INVALID_EXAM_ID",
  "CURRICULUM_PART_MISMATCH",
  "EXAM_ALREADY_SUBMITTED",
  "EXAM_BAND_CONVERSION_INVALID",
  "EXAM_CLOSED",
  "EXAM_EMPTY",
  "EXAM_GROUP_EMPTY",
  "EXAM_HAS_ATTEMPTS",
  "EXAM_INVALID_DATES",
  "EXAM_INVALID_DURATION",
  "EXAM_KIND_IMMUTABLE",
  "EXAM_NOT_CLOSED",
  "EXAM_NOT_OPENED",
  "EXAM_NOT_PUBLISHED",
  "EXAM_CANNOT_EDIT_PUBLISHED",
  "EXAM_NOT_SUBMITTED",
  "EXAM_POINTS_EXCEEDS_40",
  "EXAM_QUESTION_MISSING_ANSWER",
  "EXAM_SCORING_MODE_IMMUTABLE",
  "EXAM_SECTION_EMPTY",
  "PRACTICE_MUST_HAVE_SECTIONS",
  "PRACTICE_NOT_ASSIGNABLE",
  "PREMIUM_REQUIRED",
  "SUBMISSION_IN_PROGRESS",
  "ATTEMPT_ASSIGNMENT_CONFLICT",
  "ASSIGNMENT_DEADLINE_PASSED",
  "ASSIGNMENT_HAS_ACTIVE_ATTEMPTS",
  "ASSIGNMENT_REQUIRED",
  "ASSIGNMENT_MAX_ATTEMPTS_REACHED",
  "MEDIA_NOT_UPLOADED",
  "MEDIA_INVALID_FILE",
  "MEDIA_IN_USE",
  "UNAUTHORIZED",
  "TOKEN_EXPIRED",
  "TOKEN_REVOKED",
  "SESSION_REQUIRED",
  "SESSION_REPLACED",
  "REFRESH_TOKEN_INVALID",
  "FORBIDDEN",
  "ATTEMPT_NOT_OWNED",
  "EXAM_EXPIRED",
  "NOT_FOUND",
  "CONFLICT",
  "TOO_MANY_REQUESTS",
  "INTERNAL_SERVER_ERROR",
  "SCORE_HIDDEN",
  "TEACHER_MODE_FORBIDDEN",
  "AI_DISABLED",
  "AI_QUOTA_EXCEEDED",
  "AI_JOB_IN_PROGRESS",
  "AI_PROVIDER_UNAVAILABLE",
  "AI_INVALID_RESPONSE",
  "IMPORT_UNSUPPORTED_FILE",
  "IMPORT_PARSE_FAILED",
  "IMPORT_ALREADY_COMMITTED",
  "REVISION_CONFLICT",
  "RECORDING_INVALID",
  "LESSON_STEP_UNAVAILABLE",
  "DISCUSSION_LOCKED",
  "PLACEMENT_ALREADY_COMPLETED",
  "PLAN_INPUT_INVALID",
  "COURSE_LESSON_LOCKED",
  "BILLING_PLAN_NOT_FOUND",
  "BILLING_PLAN_INACTIVE",
  "ORDER_NOT_FOUND",
  "ORDER_EXPIRED",
  "ORDER_ALREADY_PAID",
  "ORDER_CANCEL_FORBIDDEN",
  "WEBHOOK_SIGNATURE_INVALID",
  "TEACHER_GRADING_ALREADY_REQUESTED",
  "TEACHER_GRADING_NOT_ELIGIBLE",
  "INSUFFICIENT_GRADING_CREDITS",
  "COURSE_NOT_FOUND",
  "COURSE_NOT_PUBLISHED",
  "COURSE_ALREADY_ENROLLED",
  "COURSE_NOT_ENROLLED",
  "COURSE_SLUG_CONFLICT",
  "COURSE_LESSON_NOT_FOUND",
  "COURSE_PDF_NOT_FOUND",
  "GOOGLE_AUTH_NOT_CONFIGURED",
  "GOOGLE_TOKEN_INVALID",
  "GOOGLE_EMAIL_UNVERIFIED",
  "GOOGLE_ACCOUNT_MISMATCH",
  "NOTIFICATION_NOT_FOUND",
] as const

describe("ERROR_CODE_VI_MAP", () => {
  it("maps every single one of the 101 backend StandardErrorCode values plus client transport codes", () => {
    expect(ALL_BACKEND_STANDARD_ERROR_CODES).toHaveLength(101)
    for (const code of ALL_BACKEND_STANDARD_ERROR_CODES) {
      expect(ERROR_CODE_VI_MAP[code]).toBeTruthy()
    }
    expect(ERROR_CODE_VI_MAP.NETWORK_ERROR).toBeTruthy()
    expect(ERROR_CODE_VI_MAP.REQUEST_TIMEOUT).toBeTruthy()
    expect(ERROR_CODE_VI_MAP.ABORT_ERROR).toBeTruthy()
    expect(ERROR_CODE_VI_MAP.INVALID_RESPONSE).toBeTruthy()
    expect(ERROR_CODE_VI_MAP.EXPORT_FAILED).toBeTruthy()
  })
})

describe("formatHttpStatusError", () => {
  it("formats network, client, rate-limit, and server status codes in Vietnamese", () => {
    expect(formatHttpStatusError(0)).toContain("Không thể kết nối")
    expect(formatHttpStatusError(400)).toContain("không hợp lệ")
    expect(formatHttpStatusError(401)).toContain("Phiên đăng nhập")
    expect(formatHttpStatusError(403)).toContain("không có quyền")
    expect(formatHttpStatusError(404)).toContain("Không tìm thấy")
    expect(formatHttpStatusError(409)).toContain("xung đột")
    expect(formatHttpStatusError(413)).toContain("Dung lượng")
    expect(formatHttpStatusError(429)).toContain("quá nhanh")
    expect(formatHttpStatusError(502)).toContain("Máy chủ đang gặp sự cố")
  })
})

describe("formatApiError", () => {
  it("translates AbortError, network TypeError, and SyntaxError to natural Vietnamese while ignoring non-network TypeError", () => {
    expect(formatApiError(new DOMException("Aborted", "AbortError"))).toContain(
      "quá thời gian chờ"
    )
    expect(formatApiError(new TypeError("Failed to fetch"))).toBe(ERROR_CODE_VI_MAP.NETWORK_ERROR)
    expect(formatApiError(new TypeError("NetworkError when attempting to fetch resource."))).toBe(
      ERROR_CODE_VI_MAP.NETWORK_ERROR
    )
    expect(formatApiError(new TypeError("Load failed"))).toBe(ERROR_CODE_VI_MAP.NETWORK_ERROR)
    expect(formatApiError(new TypeError("fetch failed"))).toBe(ERROR_CODE_VI_MAP.NETWORK_ERROR)
    expect(formatApiError(new TypeError("Network request failed"))).toBe(
      ERROR_CODE_VI_MAP.NETWORK_ERROR
    )
    expect(formatApiError(new TypeError("ERR_NETWORK"))).toBe(ERROR_CODE_VI_MAP.NETWORK_ERROR)

    expect(
      formatApiError(
        new TypeError("Cannot read properties of undefined (reading 'push')"),
        "Lỗi giao diện."
      )
    ).toBe("Lỗi giao diện.")
    expect(formatApiError(new TypeError("x is not a function"), "Lỗi xử lý.")).toBe("Lỗi xử lý.")
    expect(formatApiError(new TypeError("Đã có lỗi định dạng dữ liệu"), "Fallback")).toBe(
      "Đã có lỗi định dạng dữ liệu"
    )

    expect(formatApiError(new SyntaxError("Unexpected token < in JSON"))).toContain(
      "Phản hồi từ máy chủ không hợp lệ"
    )
  })

  it("maps known ApiError codes when message is English or generic, while preserving specific Vietnamese messages", () => {
    expect(
      formatApiError(new ApiError(400, "INVALID_PARENT", "Invalid parent collection"))
    ).toBe(ERROR_CODE_VI_MAP.INVALID_PARENT)

    expect(
      formatApiError(new ApiError(400, "EXAM_BAND_CONVERSION_INVALID", "Invalid band map"))
    ).toBe(ERROR_CODE_VI_MAP.EXAM_BAND_CONVERSION_INVALID)

    expect(
      formatApiError(new ApiError(400, "MEDIA_INVALID_FILE", "Invalid file"))
    ).toBe(ERROR_CODE_VI_MAP.MEDIA_INVALID_FILE)

    expect(
      formatApiError(
        new ApiError(
          400,
          "INVALID_PARENT",
          "Hệ thống chỉ hỗ trợ tối đa 2 cấp bộ đề (Gốc -> Bộ con)."
        )
      )
    ).toBe("Hệ thống chỉ hỗ trợ tối đa 2 cấp bộ đề (Gốc -> Bộ con).")

    expect(
      formatApiError(new ApiError(500, "SERVER_ERROR", "Lỗi dịch vụ anti-cheat"))
    ).toBe("Lỗi dịch vụ anti-cheat")
  })

  it("preserves Vietnamese UploadError messages and falls back on raw English Error", () => {
    expect(formatApiError(new UploadError("Lỗi kết nối mạng khi tải lên", true))).toBe(
      "Lỗi kết nối mạng khi tải lên"
    )
    expect(formatApiError(new UploadError("Tải lên thất bại (HTTP 413)", false))).toBe(
      "Tải lên thất bại (HTTP 413)"
    )
    expect(formatApiError(new UploadError("Failed to fetch"), "Tải tệp thất bại.")).toBe(
      "Tải tệp thất bại."
    )
    expect(formatApiError(new Error("fail users"), "Không tải được danh sách.")).toBe(
      "Không tải được danh sách."
    )
    expect(formatApiError(null, "Mặc định")).toBe("Mặc định")
  })

  it("delegates HTTP_ERROR with positive status to formatHttpStatusError and ignores Object.prototype keys", () => {
    expect(
      formatApiError(new ApiError(502, "HTTP_ERROR", "HTTP 502 Bad Gateway"))
    ).toBe(formatHttpStatusError(502))

    expect(formatApiError(new ApiError(413, "HTTP_ERROR", ""))).toBe(
      formatHttpStatusError(413)
    )

    expect(formatApiError(new ApiError(0, "HTTP_ERROR", ""))).toBe(
      ERROR_CODE_VI_MAP.HTTP_ERROR
    )

    const constructorResult = formatApiError(
      new ApiError(400, "constructor", "Bad"),
      "Lỗi mặc định"
    )
    expect(typeof constructorResult).toBe("string")
    expect(constructorResult).toBe(formatHttpStatusError(400))

    const toStringResult = formatApiError(
      new ApiError(400, "toString", "Bad"),
      "Lỗi mặc định"
    )
    expect(typeof toStringResult).toBe("string")
    expect(toStringResult).toBe(formatHttpStatusError(400))

    const duckTypedPrototypeResult = formatApiError(
      { code: "valueOf", message: "Bad" },
      "Lỗi mặc định"
    )
    expect(typeof duckTypedPrototypeResult).toBe("string")
    expect(duckTypedPrototypeResult).toBe("Lỗi mặc định")
  })
})
