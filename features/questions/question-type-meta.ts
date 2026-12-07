import {
  IconBallpen,
  IconCheck,
  IconChecklist,
  IconChevronRight,
  IconCircleCheck,
  IconFile,
  IconHelpCircle,
  IconLink,
  IconMapPin,
  IconMessageCircle,
  IconMicrophone,
  IconNote,
  IconPencil,
  IconSearch,
  IconTable,
  type TablerIcon,
} from "@tabler/icons-react"
import type { QuestionGroupType, SkillType } from "@/lib/api/types"

export const CATEGORY_ICON: Record<string, TablerIcon> = {
  "Lựa chọn": IconCircleCheck,
  "Xác định thông tin": IconCheck,
  "Nối ghép": IconLink,
  "Điền từ": IconPencil,
  "Gán nhãn": IconMapPin,
  "Trả lời ngắn": IconMessageCircle,
  "Viết (Writing)": IconBallpen,
  "Nói (Speaking)": IconMicrophone,
}

export interface QuestionTypeMeta {
  type: QuestionGroupType
  label: string
  category: string
  categoryIcon: TablerIcon
  description: string
  skills: SkillType[]
  icon: TablerIcon
  keywords: string[]
}

export const QUESTION_TYPE_DETAILS: Record<
  QuestionGroupType,
  {
    description: string
    skills: SkillType[]
    icon: TablerIcon
    keywords: string[]
  }
> = {
  multiple_choice_single: {
    description: "Chọn 1 phương án chính xác nhất trong 4 lựa chọn (A, B, C, D).",
    skills: ["listening", "reading"],
    icon: IconCircleCheck,
    keywords: ["mcq", "trac nghiem", "single", "chon 1", "lua chon"],
  },
  multiple_choice_multiple: {
    description: "Chọn 2 hoặc nhiều phương án đúng theo yêu cầu từ danh sách lựa chọn.",
    skills: ["listening", "reading"],
    icon: IconChecklist,
    keywords: ["mcq", "trac nghiem", "multiple", "chon nhieu"],
  },
  true_false_not_given: {
    description: "Đối chiếu tính chính xác của nhận định dựa trên dữ kiện thực tế trong bài đọc.",
    skills: ["reading"],
    icon: IconCheck,
    keywords: ["tfng", "true", "false", "not given", "dung", "sai", "khong co"],
  },
  yes_no_not_given: {
    description: "Đối chiếu nhận định với quan điểm, lập trường hoặc ý kiến của tác giả.",
    skills: ["reading"],
    icon: IconHelpCircle,
    keywords: ["ynng", "yes", "no", "not given", "quan diem", "y kien"],
  },
  matching_headings: {
    description: "Nối tiêu đề tóm tắt thích hợp nhất (i, ii, iii...) cho từng đoạn văn.",
    skills: ["reading"],
    icon: IconLink,
    keywords: ["headings", "tieu de", "noi doan", "ghep tieu de"],
  },
  matching_information: {
    description: "Xác định đoạn văn nào chứa thông tin hoặc chi tiết cụ thể được nêu.",
    skills: ["listening", "reading"],
    icon: IconSearch,
    keywords: ["information", "thong tin", "tim doan", "which paragraph contains"],
  },
  matching_features: {
    description: "Nối các nhận định, phát hiện với danh sách tên người, địa danh hoặc tổ chức.",
    skills: ["listening", "reading"],
    icon: IconLink,
    keywords: ["features", "dac diem", "ten nguoi", "chuyen gia", "noi dac diem"],
  },
  matching_sentence_endings: {
    description: "Ghép nửa đầu câu với phần kết thúc phù hợp nhất dựa trên nội dung bài đọc.",
    skills: ["reading"],
    icon: IconLink,
    keywords: ["sentence endings", "ghep cau", "noi duoi cau", "ket thuc cau"],
  },
  sentence_completion: {
    description: "Điền từ vào chỗ trống để hoàn thành các câu trích xuất theo giới hạn từ.",
    skills: ["listening", "reading"],
    icon: IconPencil,
    keywords: ["dien tu", "hoan thanh cau", "dien cau", "sentence"],
  },
  note_completion: {
    description: "Hoàn thành phần ghi chú tóm tắt ý chính với giới hạn số từ quy định.",
    skills: ["listening", "reading"],
    icon: IconNote,
    keywords: ["note", "ghi chu", "dien ghi chu"],
  },
  table_completion: {
    description: "Điền dữ liệu, từ khóa còn thiếu vào các ô tương ứng trong bảng biểu.",
    skills: ["listening", "reading"],
    icon: IconTable,
    keywords: ["table", "bang", "dien bang"],
  },
  summary_completion: {
    description: "Điền từ lấy trực tiếp từ bài đọc vào các chỗ trống trong đoạn tóm tắt.",
    skills: ["listening", "reading"],
    icon: IconFile,
    keywords: ["summary", "tom tat", "dien tom tat"],
  },
  summary_completion_options: {
    description: "Chọn từ trong hộp danh sách cho sẵn (box of options) để điền vào đoạn tóm tắt.",
    skills: ["reading"],
    icon: IconFile,
    keywords: ["summary options", "danh sach", "hop tu vung", "chon tu dien"],
  },
  form_completion: {
    description: "Điền biểu mẫu thông tin cá nhân (thường gặp trong Listening Part 1).",
    skills: ["listening"],
    icon: IconNote,
    keywords: ["form", "bieu mau", "dien don", "thong tin ca nhan"],
  },
  flow_chart_completion: {
    description: "Điền từ còn thiếu vào các bước trong quy trình hoặc chu trình tuần tự.",
    skills: ["listening", "reading"],
    icon: IconChevronRight,
    keywords: ["flow chart", "quy trinh", "so do chu trinh", "cac buoc"],
  },
  map_labelling: {
    description: "Xác định và gán nhãn các vị trí trên bản đồ hoặc sơ đồ hướng dẫn (Listening).",
    skills: ["listening"],
    icon: IconMapPin,
    keywords: ["map", "ban do", "dia diem", "vi tri", "so do khu vuc"],
  },
  diagram_labelling: {
    description: "Điền nhãn cho các bộ phận cấu tạo của sơ đồ kỹ thuật, máy móc, cơ chế.",
    skills: ["listening", "reading"],
    icon: IconMapPin,
    keywords: ["diagram", "so do", "cau tao", "bo phan"],
  },
  short_answer: {
    description: "Trả lời câu hỏi mở ngắn gọn theo đúng giới hạn số từ yêu cầu (VD: NO MORE THAN THREE WORDS).",
    skills: ["listening", "reading"],
    icon: IconMessageCircle,
    keywords: ["short answer", "tra loi ngan", "cau hoi ngan"],
  },
  writing_task_1: {
    description: "Miêu tả, so sánh biểu đồ, bản đồ hoặc quy trình (tối thiểu 150 từ).",
    skills: ["writing"],
    icon: IconBallpen,
    keywords: ["writing 1", "task 1", "bieu do", "viet", "report"],
  },
  writing_task_2: {
    description: "Bài luận nghị luận xã hội về một vấn đề hoặc quan điểm (tối thiểu 250 từ).",
    skills: ["writing"],
    icon: IconBallpen,
    keywords: ["writing 2", "task 2", "essay", "nghi luan", "bai luan"],
  },
  speaking_part_1: {
    description: "Phỏng vấn ngắn theo các chủ đề quen thuộc (giới hạn thời gian trả lời mỗi câu).",
    skills: ["speaking"],
    icon: IconMicrophone,
    keywords: ["speaking 1", "part 1", "interview", "phong van", "noi"],
  },
  speaking_part_2: {
    description: "Nói độc thoại theo Cue Card (1 phút chuẩn bị, tối đa 2 phút trình bày).",
    skills: ["speaking"],
    icon: IconMicrophone,
    keywords: ["speaking 2", "part 2", "cue card", "doc thoai", "noi"],
  },
  speaking_part_3: {
    description: "Thảo luận chuyên sâu các câu hỏi mở rộng liên quan đến chủ đề Part 2.",
    skills: ["speaking"],
    icon: IconMicrophone,
    keywords: ["speaking 3", "part 3", "discussion", "thao luan", "noi"],
  },
}
