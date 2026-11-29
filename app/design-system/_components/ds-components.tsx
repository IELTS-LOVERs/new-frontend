"use client"

import * as React from "react"
import {
  IconAlertCircle,
  IconBook,
  IconFileText,
  IconInfoCircle,
  IconPencil,
  IconPlus,
  IconVolume,
} from "@tabler/icons-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { AreaTrendChart, SkillBarsChart } from "@/components/shared/charts"
import {
  AssignmentStatusBadge,
  ExamStatusBadge,
  SubmissionStatusBadge,
  SuspiciousBadge,
  WritingPendingBadge,
} from "@/components/shared/status-badge"
import { cn } from "@/lib/utils"
import {
  DS_SKILL_BAR_ITEMS,
  DS_TREND_BAND_SERIES,
  DS_TREND_LABELS,
  DS_TREND_PERCENT_SERIES,
} from "./ds-data"

export function DsComponents() {
  const [skillFilter, setSkillFilter] = React.useState<string>("reading")
  const [selectedSkillSelect, setSelectedSkillSelect] = React.useState<string>("reading")
  const [selectedExamMode, setSelectedExamMode] = React.useState<"real" | "practice">("real")
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [chartUnit, setChartUnit] = React.useState<"band" | "percent">("band")

  return (
    <section id="components" className="section ds-section">
      <div className="wrap ds-stack-lg">
        <div className="ds-section-head max-w-3xl">
          <span className="block font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
            02 · Thư viện Thành phần (@shadcn)
          </span>
          <h2 className="ds-h2 text-foreground">
            Điều khiển, Nhãn trạng thái, Biểu mẫu & Biểu đồ
          </h2>
          <p className="ds-body text-text-secondary">
            Toàn bộ nút bấm, ô nhập và select chuẩn hóa chiều cao 36px trên desktop (40px trên di động), bo góc 6px/8px, sử dụng thẳng thành phần `@/components/ui/*`.
          </p>
        </div>

        {/* Actions + Badges + ToggleGroup */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12" data-ui="controls-workbench">
          <Card className="lg:col-span-4">
            <CardHeader>
              <h3 data-slot="card-title" className="font-heading text-base font-semibold text-foreground leading-tight">
                Nút bấm & Trạng thái
              </h3>
              <CardDescription>Động từ + Đối tượng, một nút chính mỗi nhóm.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                <Button variant="default">
                  <IconPlus data-icon="inline-start" aria-hidden />
                  Tạo đề thi mới
                </Button>
                <Button variant="outline">Chỉnh sửa</Button>
                <Button variant="secondary">Lưu nháp</Button>
                <Button variant="ghost">Xem trước</Button>
                <Button variant="destructive">Xoá đề</Button>
                <Button variant="default" disabled>
                  <Spinner data-icon="inline-start" aria-hidden />
                  Đang lưu...
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <Button size="sm" variant="outline">
                  Nhỏ (32px)
                </Button>
                <Button size="default" variant="outline">
                  Chuẩn (36px)
                </Button>
                <Button size="lg" variant="outline">
                  Lớn (40px)
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-4">
            <CardHeader>
              <h3 data-slot="card-title" className="font-heading text-base font-semibold text-foreground leading-tight">
                Nhãn trạng thái và phân loại
              </h3>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-1.5">
                <SubmissionStatusBadge status="not_started" />
                <SubmissionStatusBadge status="in_progress" />
                <SubmissionStatusBadge status="submitted" />
                <SubmissionStatusBadge status="expired" />
                <ExamStatusBadge status="published" />
                <AssignmentStatusBadge status="active" />
                <WritingPendingBadge />
                <SuspiciousBadge label="Cần đối chiếu" />
              </div>

              <div className="flex flex-wrap gap-1.5 border-t border-border pt-3">
                <Badge variant="categoryBlue">Listening</Badge>
                <Badge variant="categoryTeal">Reading</Badge>
                <Badge variant="categoryOrange">Writing</Badge>
                <Badge variant="categoryCyan">Speaking</Badge>
                <Badge variant="categoryGray">Tài liệu</Badge>
                <Badge variant="categoryGreen">Từ vựng</Badge>
                <Badge variant="categoryPink">Ngữ pháp</Badge>
                <Badge variant="categoryPurple">Chủ đề</Badge>
                <Badge variant="categoryRed">Lỗi thường gặp</Badge>
                <Badge variant="categoryYellow">Chiến thuật</Badge>
              </div>

              <div className="flex flex-col gap-2 border-t border-border pt-3">
                <span className="text-xs font-medium text-muted-foreground">
                  ToggleGroup lọc kỹ năng:
                </span>
                <ToggleGroup
                  type="single"
                  variant="outline"
                  spacing={0}
                  value={skillFilter}
                  onValueChange={(v) => {
                    if (v) setSkillFilter(v)
                  }}
                >
                  <ToggleGroupItem value="reading">
                    <IconBook data-icon="inline-start" aria-hidden />
                    Reading
                  </ToggleGroupItem>
                  <ToggleGroupItem value="listening">
                    <IconVolume data-icon="inline-start" aria-hidden />
                    Listening
                  </ToggleGroupItem>
                  <ToggleGroupItem value="writing">
                    <IconPencil data-icon="inline-start" aria-hidden />
                    Writing
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            </CardContent>
          </Card>

          {/* Fields + Select + Popover + Dialog */}
          <Card className="lg:col-span-4">
            <CardHeader>
              <h3 data-slot="card-title" className="font-heading text-base font-semibold text-foreground leading-tight">
                Field, Select & Lớp phủ
              </h3>
              <CardDescription>Trạng thái hợp lệ, báo lỗi và Popover / Dialog.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <FieldGroup className="gap-3">
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="ds-student-name">Họ và tên thí sinh</FieldLabel>
                  <Input id="ds-student-name" defaultValue="Nguyễn Minh Anh" />
                </Field>

                <Field data-invalid="true" className="gap-1.5">
                  <FieldLabel htmlFor="ds-exam-code">Mã đề (trạng thái báo lỗi)</FieldLabel>
                  <Input id="ds-exam-code" defaultValue="CAM-19-R" aria-invalid="true" />
                  <FieldError>Mã đề phải theo mẫu IELTS-YYYY-NN.</FieldError>
                </Field>

                <Field className="gap-1.5">
                  <FieldLabel htmlFor="ds-skill-select">Chọn kỹ năng</FieldLabel>
                  <Select value={selectedSkillSelect} onValueChange={setSelectedSkillSelect}>
                    <SelectTrigger id="ds-skill-select" className="w-full">
                      <SelectValue placeholder="Chọn kỹ năng" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="reading">Reading</SelectItem>
                        <SelectItem value="listening">Listening</SelectItem>
                        <SelectItem value="writing">Writing</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldDescription className="text-xs">
                    Chiều cao đồng nhất 36px với Input và Button.
                  </FieldDescription>
                </Field>
              </FieldGroup>

              <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                      Mở Popover hiển thị
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start">
                    <PopoverHeader>
                      <PopoverTitle>Tùy chỉnh hiển thị</PopoverTitle>
                      <PopoverDescription>
                        Nền Popover dùng màu đặc và viền 1px, không blur kính mờ.
                      </PopoverDescription>
                    </PopoverHeader>
                  </PopoverContent>
                </Popover>

                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="secondary" size="sm">
                      Mở Dialog chọn chế độ
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Chọn chế độ làm bài Reading</DialogTitle>
                      <DialogDescription>
                        Chế độ Thi thật khóa đồng hồ 60 phút; Luyện tập cho phép chọn từng Passage.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-2.5 py-1">
                      {(
                        [
                          {
                            id: "real",
                            title: "Thi thật (Full Test · 60:00)",
                            desc: "Mô phỏng phòng thi máy tính Cambridge chuẩn.",
                          },
                          {
                            id: "practice",
                            title: "Luyện tập theo Passage",
                            desc: "Lọc riêng dạng True/False/Not Given hoặc Matching Headings.",
                          },
                        ] as const
                      ).map((opt) => (
                        <label
                          key={opt.id}
                          className={cn(
                            "block cursor-pointer rounded-lg border p-3.5 transition-colors",
                            selectedExamMode === opt.id
                              ? "border-primary bg-primary-soft"
                              : "border-border bg-surface hover:bg-item-hover"
                          )}
                        >
                          <input
                            type="radio"
                            name="ds-exam-mode"
                            className="sr-only"
                            checked={selectedExamMode === opt.id}
                            onChange={() => setSelectedExamMode(opt.id)}
                          />
                          <span className="block text-sm font-semibold text-foreground">
                            {opt.title}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            {opt.desc}
                          </span>
                        </label>
                      ))}
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Đóng
                      </Button>
                      <Button variant="default" onClick={() => setIsDialogOpen(false)}>
                        Xác nhận chế độ
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Feedback + Tabs + Table */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-5">
            <Card>
              <CardHeader>
                <h3 data-slot="card-title" className="font-heading text-base font-semibold text-foreground leading-tight">
                  Thông báo & Trạng thái trống
                </h3>
                <CardDescription>Sử dụng Alert và Empty chuẩn hóa.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Alert className="border-[var(--info-border)] bg-[var(--info-bg)] text-foreground">
                  <IconInfoCircle className="text-[var(--info)]" aria-hidden />
                  <AlertTitle>Đã bật tự động lưu 0ms</AlertTitle>
                  <AlertDescription>
                    Mọi thay đổi câu trả lời được giữ tại IndexedDB trước khi đồng bộ máy chủ.
                  </AlertDescription>
                </Alert>

                <Alert
                  variant="destructive"
                  className="border-[var(--error-border)] bg-[var(--danger-bg)]"
                >
                  <IconAlertCircle aria-hidden />
                  <AlertTitle>Phiên làm bài đã hết hạn</AlertTitle>
                  <AlertDescription>
                    Vui lòng đăng nhập lại để tiếp tục đồng bộ bài thi hiện tại.
                  </AlertDescription>
                </Alert>

                <Empty className="border border-dashed border-border bg-background p-6">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <IconFileText aria-hidden />
                    </EmptyMedia>
                    <EmptyTitle className="text-base">Chưa có bài Writing chờ chấm</EmptyTitle>
                    <EmptyDescription>
                      Giao bài mới hoặc chọn bộ đề Task 2 từ kho học liệu.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </CardContent>
            </Card>
          </div>

          <Card padding="none" className="overflow-hidden lg:col-span-7">
            <CardHeader className="px-4 pt-4 pb-3 border-b border-border mb-0">
              <h3 data-slot="card-title" className="font-heading text-base font-semibold text-foreground leading-tight">
                Bảng Dữ liệu & Tabs Điều hướng
              </h3>
              <CardDescription>Hàng bảng 42px chuẩn mật độ, số liệu tabular-nums.</CardDescription>
              <CardAction>
                <Badge variant="info">3 đề</Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="p-4 flex flex-col gap-4">
              <Tabs defaultValue="exams">
                <TabsList>
                  <TabsTrigger value="exams">Đề thi thử</TabsTrigger>
                  <TabsTrigger value="practice">Bài luyện tập</TabsTrigger>
                </TabsList>
                <TabsContent value="exams" className="pt-2">
                  <div className="overflow-hidden rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead>Tên đề thi</TableHead>
                          <TableHead>Kỹ năng</TableHead>
                          <TableHead>Trạng thái</TableHead>
                          <TableHead className="text-right">Bài nộp</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell className="font-medium text-foreground">
                            Cambridge 19 · Reading Test 02
                          </TableCell>
                          <TableCell className="text-muted-foreground">Reading</TableCell>
                          <TableCell>
                            <SubmissionStatusBadge status="in_progress" />
                          </TableCell>
                          <TableCell className="text-right font-mono tabular-nums">128</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium text-foreground">
                            Academic Listening Mock 07
                          </TableCell>
                          <TableCell className="text-muted-foreground">Listening</TableCell>
                          <TableCell>
                            <SubmissionStatusBadge status="submitted" />
                          </TableCell>
                          <TableCell className="text-right font-mono tabular-nums">94</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium text-foreground">
                            Writing Task 2 · Urban Planning
                          </TableCell>
                          <TableCell className="text-muted-foreground">Writing</TableCell>
                          <TableCell>
                            <WritingPendingBadge />
                          </TableCell>
                          <TableCell className="text-right font-mono tabular-nums">42</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </TabsContent>
                <TabsContent value="practice" className="pt-2">
                  <p className="text-sm text-muted-foreground">
                    Luyện tập theo từng Passage / Part tách biệt khỏi đồng hồ thi thật.
                  </p>
                </TabsContent>
              </Tabs>
            </CardContent>
            <CardFooter className="mt-0 bg-bg-subtle/60 px-4 py-2.5 justify-between text-xs text-muted-foreground">
              <span>Band mục tiêu: 7.5</span>
              <span className="font-mono font-semibold text-foreground tabular-nums">
                264 lượt làm bài
              </span>
            </CardFooter>
          </Card>
        </div>

        {/* New AreaTrendChart & SkillBarsChart */}
        <div className="flex flex-col gap-4">
          <h3 className="ds-h3 text-foreground">
            Biểu đồ Xu hướng (AreaTrendChart) & Thanh Kỹ năng (SkillBarsChart)
          </h3>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
            <div className="lg:col-span-8">
              <AreaTrendChart
                series={chartUnit === "band" ? DS_TREND_BAND_SERIES : DS_TREND_PERCENT_SERIES}
                labels={DS_TREND_LABELS}
                targetValue={chartUnit === "band" ? 7.5 : 85}
                targetLabel={chartUnit === "band" ? "Mục tiêu 7.5" : "Mục tiêu 85%"}
                min={chartUnit === "band" ? 4.5 : 40}
                max={chartUnit === "band" ? 9 : 100}
                unitOptions={[
                  { id: "band", label: "Band" },
                  { id: "percent", label: "% đúng" },
                ]}
                activeUnitId={chartUnit}
                onUnitChange={(id) => setChartUnit(id as "band" | "percent")}
              />
            </div>
            <Card className="lg:col-span-4">
              <CardHeader>
                <h3 data-slot="card-title" className="font-heading text-base font-semibold text-foreground leading-tight">
                  Đối chiếu 4 Kỹ năng
                </h3>
                <CardDescription>Hiển thị trực tiếp khoảng cách tới band mục tiêu.</CardDescription>
              </CardHeader>
              <CardContent>
                <SkillBarsChart items={DS_SKILL_BAR_ITEMS} targetBand={7.5} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  )
}
