export const ERROR_CODE_VI_MAP: Record<string, string> = {
  // ===== Auth & Account (12) =====
  VALIDATION_ERROR: "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại thông tin đã nhập.",
  INVALID_CREDENTIALS: "Email hoặc mật khẩu không chính xác.",
  OLD_PASSWORD_INCORRECT: "Mật khẩu hiện tại không chính xác.",
  ACCOUNT_PENDING: "Tài khoản đang chờ quản trị viên phê duyệt.",
  ACCOUNT_REJECTED: "Tài khoản của bạn đã bị từ chối.",
  ACCOUNT_SUSPENDED: "Tài khoản của bạn đang bị tạm khoá.",
  UNAUTHORIZED: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.",
  TOKEN_EXPIRED: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  TOKEN_REVOKED: "Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại.",
  SESSION_REQUIRED: "Vui lòng đăng nhập để tiếp tục.",
  SESSION_REPLACED: "Tài khoản đã được đăng nhập trên một thiết bị khác.",
  REFRESH_TOKEN_INVALID: "Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.",

  // ===== Access & HTTP Generic (6) =====
  PREMIUM_REQUIRED: "Tính năng này chỉ dành cho tài khoản Nâng cao.",
  FORBIDDEN: "Bạn không có quyền thực hiện thao tác này.",
  NOT_FOUND: "Không tìm thấy dữ liệu yêu cầu.",
  CONFLICT: "Dữ liệu bị xung đột. Vui lòng tải lại trang và thử lại.",
  TOO_MANY_REQUESTS: "Bạn thao tác quá nhanh. Vui lòng chờ một lát rồi thử lại.",
  INTERNAL_SERVER_ERROR: "Máy chủ đang gặp sự cố. Vui lòng thử lại sau.",

  // ===== Classes & Students (7) =====
  CLASS_CODE_INVALID: "Mã lớp không hợp lệ hoặc không tồn tại.",
  CLASS_HAS_ACTIVE_ASSIGNMENTS: "Không thể xoá lớp học đang có bài tập được giao.",
  STUDENT_ALREADY_IN_CLASS: "Học viên đã có mặt trong lớp học này.",
  STUDENT_NOT_IN_CLASS: "Học viên không thuộc lớp học này.",
  STUDENT_ID_REQUIRED: "Vui lòng chọn học viên.",
  INVALID_STUDENT_ID: "Mã học viên không hợp lệ.",
  INVALID_CLASS_ID: "Mã lớp học không hợp lệ.",

  // ===== Collections (4) =====
  COLLECTION_EXISTS: "Bộ đề đã tồn tại.",
  COLLECTION_HAS_CHILDREN: "Không thể xoá bộ đề đang chứa bộ đề con.",
  INVALID_PARENT: "Bộ đề cha không hợp lệ.",
  SAME_COLLECTION: "Không thể chọn bộ đề làm cha của chính mình.",

  // ===== Exams & Curriculum (22) =====
  INVALID_EXAM_ID: "Mã đề thi không hợp lệ.",
  CURRICULUM_PART_MISMATCH: "Phần học không khớp với cấu trúc bài thi.",
  EXAM_ALREADY_SUBMITTED: "Bài thi này đã được nộp trước đó.",
  EXAM_BAND_CONVERSION_INVALID: "Bảng quy đổi band điểm của đề thi không hợp lệ.",
  EXAM_CLOSED: "Đề thi đã đóng.",
  EXAM_EMPTY: "Đề thi chưa có câu hỏi nào.",
  EXAM_GROUP_EMPTY: "Nhóm câu hỏi chưa có câu hỏi nào.",
  EXAM_HAS_ATTEMPTS: "Đề thi đã có học sinh làm bài nên không thể thực hiện thao tác này.",
  EXAM_INVALID_DATES: "Thời gian mở hoặc đóng đề thi không hợp lệ.",
  EXAM_INVALID_DURATION: "Thời lượng làm bài thi không hợp lệ.",
  EXAM_KIND_IMMUTABLE: "Không thể thay đổi loại đề thi sau khi đã tạo.",
  EXAM_NOT_CLOSED: "Đề thi chưa ở trạng thái đã đóng.",
  EXAM_NOT_OPENED: "Đề thi chưa đến thời gian mở.",
  EXAM_NOT_PUBLISHED: "Đề thi chưa được xuất bản.",
  EXAM_CANNOT_EDIT_PUBLISHED: "Không thể chỉnh sửa trực tiếp đề thi đang xuất bản.",
  EXAM_NOT_SUBMITTED: "Bài làm chưa được nộp.",
  EXAM_POINTS_EXCEEDS_40: "Tổng số điểm của đề thi không được vượt quá 40.",
  EXAM_QUESTION_MISSING_ANSWER: "Có câu hỏi chưa được thiết lập đáp án đúng.",
  EXAM_SCORING_MODE_IMMUTABLE: "Không thể thay đổi cách chấm điểm sau khi đã có bài làm.",
  EXAM_SECTION_EMPTY: "Phần thi chưa có câu hỏi nào.",
  PRACTICE_MUST_HAVE_SECTIONS: "Bài luyện tập phải có ít nhất một phần thi.",
  PRACTICE_NOT_ASSIGNABLE: "Không thể giao bài luyện tập này cho lớp.",

  // ===== Attempts & Assignments (8) =====
  SUBMISSION_IN_PROGRESS: "Bài làm đang được hệ thống xử lý nộp. Vui lòng chờ giây lát.",
  ATTEMPT_ASSIGNMENT_CONFLICT: "Bài làm hiện tại xung đột với bài tập được giao.",
  ASSIGNMENT_DEADLINE_PASSED: "Đã quá hạn nộp bài tập.",
  ASSIGNMENT_HAS_ACTIVE_ATTEMPTS: "Không thể sửa hoặc xoá bài tập khi đang có học viên làm bài.",
  ASSIGNMENT_REQUIRED: "Bài thi này yêu cầu làm thông qua bài tập được giao.",
  ASSIGNMENT_MAX_ATTEMPTS_REACHED: "Bạn đã hết lượt làm bài cho bài tập này.",
  ATTEMPT_NOT_OWNED: "Bạn không có quyền truy cập bài làm này.",
  EXAM_EXPIRED: "Thời gian làm bài đã hết.",

  // ===== Media (3) =====
  MEDIA_NOT_UPLOADED: "Tệp media chưa hoàn tất tải lên.",
  MEDIA_INVALID_FILE: "Tệp tải lên không hợp lệ hoặc không đúng định dạng cho phép.",
  MEDIA_IN_USE: "Tệp media đang được sử dụng trong đề thi hoặc câu hỏi nên không thể xoá.",

  // ===== Permissions, AI, Import & Upgrade Modules (17) =====
  SCORE_HIDDEN: "Điểm số và đáp án của bài thi này hiện đang được ẩn bởi giáo viên.",
  TEACHER_MODE_FORBIDDEN: "Tài khoản giáo viên chuyên chấm không có quyền thực hiện thao tác này.",
  AI_DISABLED: "Tính năng AI hiện đang tạm tắt.",
  AI_QUOTA_EXCEEDED: "Bạn đã hết lượt sử dụng AI trong kỳ hiện tại. Vui lòng thử lại sau.",
  AI_JOB_IN_PROGRESS: "Yêu cầu xử lý AI đang được thực hiện. Vui lòng chờ giây lát.",
  AI_PROVIDER_UNAVAILABLE: "Dịch vụ AI tạm thời gián đoạn. Vui lòng thử lại sau.",
  AI_INVALID_RESPONSE: "Hệ thống AI trả về dữ liệu chưa hợp lệ. Vui lòng thử lại.",
  IMPORT_UNSUPPORTED_FILE: "Định dạng tệp nhập đề không được hỗ trợ (chỉ nhận PDF hoặc DOCX).",
  IMPORT_PARSE_FAILED: "Không thể trích xuất nội dung từ tệp đề thi đã tải lên.",
  IMPORT_ALREADY_COMMITTED: "Đề thi từ lượt nhập này đã được tạo trước đó.",
  REVISION_CONFLICT: "Nội dung đã được cập nhật ở nơi khác. Vui lòng tải lại trước khi lưu.",
  RECORDING_INVALID: "Bản ghi âm không hợp lệ hoặc chưa sẵn sàng.",
  LESSON_STEP_UNAVAILABLE: "Bước học này chưa khả dụng cho bài luyện tập hiện tại.",
  DISCUSSION_LOCKED: "Mục thảo luận của nội dung này hiện đã bị khoá.",
  PLACEMENT_ALREADY_COMPLETED: "Bạn đã hoàn thành bài kiểm tra đầu vào này rồi.",
  PLAN_INPUT_INVALID: "Thông tin thiết lập lộ trình học tập chưa hợp lệ.",
  COURSE_LESSON_LOCKED: "Bài học này đang bị khoá. Vui lòng hoàn thành bài trước đó.",

  // ===== Billing, SePay & Teacher Grading (10) =====
  BILLING_PLAN_NOT_FOUND: "Gói dịch vụ không tồn tại.",
  BILLING_PLAN_INACTIVE: "Gói dịch vụ hiện tạm ngừng bán.",
  ORDER_NOT_FOUND: "Không tìm thấy đơn thanh toán.",
  ORDER_EXPIRED: "Đơn thanh toán đã hết hạn. Vui lòng tạo đơn mới.",
  ORDER_ALREADY_PAID: "Đơn hàng này đã được thanh toán trước đó.",
  ORDER_CANCEL_FORBIDDEN: "Không thể huỷ đơn hàng ở trạng thái hiện tại.",
  WEBHOOK_SIGNATURE_INVALID: "Chữ ký xác thực thanh toán không hợp lệ.",
  TEACHER_GRADING_ALREADY_REQUESTED: "Bài làm này đã có yêu cầu giáo viên chấm đang chờ xử lý.",
  TEACHER_GRADING_NOT_ELIGIBLE: "Bài làm này chưa đủ điều kiện gửi giáo viên chấm.",
  INSUFFICIENT_GRADING_CREDITS: "Bạn không còn lượt đặt giáo viên chấm. Vui lòng mua thêm lượt.",

  // ===== Courses, Google OAuth & Notifications (11) =====
  COURSE_NOT_FOUND: "Khóa học không tồn tại hoặc đã bị gỡ.",
  COURSE_NOT_PUBLISHED: "Khóa học này chưa được xuất bản.",
  COURSE_ALREADY_ENROLLED: "Bạn đã sở hữu khóa học này rồi.",
  COURSE_NOT_ENROLLED: "Bạn cần đăng ký hoặc nâng cấp PRO để học khóa học này.",
  COURSE_SLUG_CONFLICT: "Đường dẫn khóa học đã tồn tại. Vui lòng chọn tên khác.",
  COURSE_LESSON_NOT_FOUND: "Bài học trong khóa không tồn tại.",
  COURSE_PDF_NOT_FOUND: "Tài liệu PDF không tồn tại hoặc đã bị gỡ.",
  GOOGLE_AUTH_NOT_CONFIGURED: "Đăng nhập bằng Google hiện chưa được cấu hình trên hệ thống.",
  GOOGLE_TOKEN_INVALID: "Phiên xác thực Google không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.",
  GOOGLE_EMAIL_UNVERIFIED: "Tài khoản Google của bạn chưa xác minh email.",
  GOOGLE_ACCOUNT_MISMATCH: "Tài khoản Google này không khớp với tài khoản đã liên kết.",
  NOTIFICATION_NOT_FOUND: "Không tìm thấy thông báo.",
  GRADING_CLAIMED_BY_OTHER: "Bài làm này hiện đang được một giáo viên khác giữ quyền chấm.",

  // ===== Client Transport / HTTP =====
  NETWORK_ERROR: "Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.",
  REQUEST_TIMEOUT: "Yêu cầu quá thời gian chờ. Vui lòng thử lại.",
  ABORT_ERROR: "Yêu cầu đã bị huỷ. Vui lòng thử lại.",
  INVALID_RESPONSE: "Phản hồi từ máy chủ không hợp lệ.",
  EXPORT_FAILED: "Không thể xuất tệp CSV. Vui lòng thử lại.",
  HTTP_ERROR: "Máy chủ trả về phản hồi lỗi. Vui lòng thử lại.",
  UNKNOWN_ERROR: "Đã xảy ra lỗi không xác định. Vui lòng thử lại.",
}

const DEFAULT_ERROR_MESSAGE = "Đã xảy ra lỗi. Vui lòng thử lại."

const VIETNAMESE_CHAR_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i

const GENERIC_VI_MESSAGES = new Set([
  "Đã xảy ra lỗi không xác định.",
  "Đã xảy ra lỗi. Vui lòng thử lại.",
])

function hasVietnameseText(text: string): boolean {
  return VIETNAMESE_CHAR_REGEX.test(text)
}

function isRawTechnicalMessage(text: string): boolean {
  return /^(HTTP \d+|Failed to fetch|NetworkError|Load failed|The user aborted|AbortError|Unexpected token|JSON)/i.test(
    text.trim()
  )
}

function isAbortError(error: unknown): boolean {
  if (error instanceof Error && error.name === "AbortError") return true
  if (
    typeof DOMException !== "undefined" &&
    error instanceof DOMException &&
    error.name === "AbortError"
  ) {
    return true
  }
  return false
}

const NETWORK_TYPE_ERROR_REGEX =
  /failed to fetch|networkerror|load failed|fetch failed|network request failed|err_network/i

function isNetworkTypeError(error: TypeError): boolean {
  return NETWORK_TYPE_ERROR_REGEX.test(error.message)
}

export function formatHttpStatusError(status: number): string {
  if (status === 0) return ERROR_CODE_VI_MAP.NETWORK_ERROR
  if (status === 400) return "Yêu cầu không hợp lệ. Vui lòng kiểm tra lại dữ liệu."
  if (status === 401) return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
  if (status === 403) return ERROR_CODE_VI_MAP.FORBIDDEN
  if (status === 404) return ERROR_CODE_VI_MAP.NOT_FOUND
  if (status === 408) return ERROR_CODE_VI_MAP.REQUEST_TIMEOUT
  if (status === 409) return ERROR_CODE_VI_MAP.CONFLICT
  if (status === 413) return "Dung lượng tệp hoặc dữ liệu tải lên vượt quá giới hạn cho phép."
  if (status === 429) return ERROR_CODE_VI_MAP.TOO_MANY_REQUESTS
  if (status >= 500) return ERROR_CODE_VI_MAP.INTERNAL_SERVER_ERROR
  return ERROR_CODE_VI_MAP.UNKNOWN_ERROR
}

interface DuckTypedApiError {
  name?: unknown
  status?: unknown
  code?: unknown
  message?: unknown
}

export function formatApiError(
  error: unknown,
  fallback: string = DEFAULT_ERROR_MESSAGE
): string {
  if (!error) return fallback

  if (typeof error === "string") {
    const trimmed = error.trim()
    if (trimmed && !isRawTechnicalMessage(trimmed) && hasVietnameseText(trimmed)) {
      return trimmed
    }
    return fallback
  }

  if (isAbortError(error)) {
    return "Yêu cầu quá thời gian chờ hoặc đã bị huỷ. Vui lòng thử lại."
  }

  if (error instanceof TypeError && isNetworkTypeError(error)) {
    return ERROR_CODE_VI_MAP.NETWORK_ERROR
  }

  if (error instanceof SyntaxError) {
    return ERROR_CODE_VI_MAP.INVALID_RESPONSE
  }

  if (typeof error === "object") {
    const candidate = error as DuckTypedApiError
    const hasApiShape =
      candidate.name === "ApiError" ||
      typeof candidate.status === "number" ||
      typeof candidate.code === "string"

    if (hasApiShape) {
      const status = typeof candidate.status === "number" ? candidate.status : undefined
      const code = typeof candidate.code === "string" ? candidate.code.trim() : ""
      const message = typeof candidate.message === "string" ? candidate.message.trim() : ""

      if (
        message &&
        !GENERIC_VI_MESSAGES.has(message) &&
        !isRawTechnicalMessage(message) &&
        hasVietnameseText(message)
      ) {
        return message
      }

      if (code && Object.hasOwn(ERROR_CODE_VI_MAP, code)) {
        if (
          (code === "UNKNOWN_ERROR" || code === "HTTP_ERROR") &&
          typeof status === "number" &&
          status > 0
        ) {
          return formatHttpStatusError(status)
        }
        return ERROR_CODE_VI_MAP[code]
      }

      if (typeof status === "number") {
        return formatHttpStatusError(status)
      }

      return fallback
    }
  }

  if (error instanceof Error) {
    const message = error.message.trim()
    if (message && !isRawTechnicalMessage(message) && hasVietnameseText(message)) {
      return message
    }
    return fallback
  }

  return fallback
}
