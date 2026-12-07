"use client"

import * as React from "react"
import type { Editor } from "@tiptap/react"

import {
  IconCheck,
  IconColumnInsertRight,
  IconColumnRemove,
  IconHighlight,
  IconLibraryPhoto,
  IconList,
  IconListNumbers,
  IconPhoto,
  IconRowInsertBottom,
  IconRowRemove,
  IconTable,
  IconTableRow,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react"

import { MediaPicker } from "@/components/shared/media-picker"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover,
  PopoverContent,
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
import { cn } from "@/lib/utils"
import {
  FONT_SIZE_OPTIONS,
  LINE_HEIGHT_OPTIONS,
  RICH_HIGHLIGHT_COLORS,
  RICH_HIGHLIGHT_COLOR_LABELS,
  RICH_TEXT_COLORS,
  RICH_TEXT_COLOR_LABELS,
  clampFontSize,
  clampLineHeight,
  clampRichHighlightColor,
  clampRichTextColor,
  type TextAlignValue,
} from "./schema"

function ToolbarButton({
  active,
  disabled,
  title,
  onClick,
  className,
  children,
}: {
  active?: boolean
  disabled?: boolean
  title: string
  onClick: () => void
  className?: string
  children: React.ReactNode
}) {
  return (
    <Button
      type="button"
      variant={active ? "secondary" : "outline"}
      size="sm"
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "h-8 min-w-8 px-2 text-xs",
        active && "border-primary/40 bg-primary/10 text-primary",
        className
      )}
    >
      {children}
    </Button>
  )
}

function Divider() {
  return <span className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden />
}

const ALIGN_OPTIONS: Array<{
  value: TextAlignValue
  title: string
  label: string
  className: string
}> = [
  {
    value: "left",
    title: "Canh trái",
    label: "Trái",
    className: "text-left",
  },
  {
    value: "center",
    title: "Canh giữa",
    label: "Giữa",
    className: "text-center",
  },
  {
    value: "right",
    title: "Canh phải",
    label: "Phải",
    className: "text-right",
  },
]

export function RichTextToolbar({
  editor,
  disabled,
  compact = false,
  onUploadImageFiles,
  extra,
  className,
}: {
  editor: Editor | null
  disabled?: boolean
  compact?: boolean
  onUploadImageFiles?: (files: File[]) => void
  extra?: React.ReactNode
  className?: string
}) {
  const [, forceRender] = React.useReducer((value) => value + 1, 0)
  const [textColorOpen, setTextColorOpen] = React.useState(false)
  const [highlightColorOpen, setHighlightColorOpen] = React.useState(false)
  const [mediaPickerOpen, setMediaPickerOpen] = React.useState(false)
  const imageInputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    if (!editor) return
    const update = () => forceRender()
    editor.on("transaction", update)
    editor.on("selectionUpdate", update)
    editor.on("focus", update)
    editor.on("blur", update)
    return () => {
      editor.off("transaction", update)
      editor.off("selectionUpdate", update)
      editor.off("focus", update)
      editor.off("blur", update)
    }
  }, [editor])

  if (!editor) return null

  const chain = () => editor.chain().focus()
  const textStyleAttrs = editor.getAttributes("textStyle") ?? {}
  const highlightAttrs = editor.getAttributes("highlight") ?? {}

  const currentFontSize = clampFontSize(textStyleAttrs.fontSize)
  const currentTextColor = clampRichTextColor(textStyleAttrs.color)
  const currentHighlightColor = clampRichHighlightColor(highlightAttrs.color)
  const isHighlightActive = editor.isActive("highlight")
  const inTable = editor.isActive("table")

  const currentLineHeight = clampLineHeight(
    editor.getAttributes("paragraph")?.lineHeight ??
      editor.getAttributes("heading")?.lineHeight
  )
  const lineHeightIsCustom =
    !!currentLineHeight &&
    !LINE_HEIGHT_OPTIONS.some((lh) => lh === currentLineHeight)
  const headingLevel = ([1, 2, 3] as const).find((level) =>
    editor.isActive("heading", { level })
  )
  const currentBlock = headingLevel ? `h${headingLevel}` : "p"
  const fontSizeIsCustom =
    !!currentFontSize &&
    !FONT_SIZE_OPTIONS.some((size) => `${size}px` === currentFontSize)

  return (
    <div
      className={cn("flex flex-wrap items-center gap-1", className)}
      role="toolbar"
      aria-label="Định dạng văn bản"
    >
      <ToolbarButton
        title="In đậm (Ctrl+B)"
        active={editor.isActive("bold")}
        disabled={disabled}
        onClick={() => chain().toggleBold().run()}
        className="font-bold"
      >
        B
      </ToolbarButton>
      <ToolbarButton
        title="In nghiêng (Ctrl+I)"
        active={editor.isActive("italic")}
        disabled={disabled}
        onClick={() => chain().toggleItalic().run()}
        className="italic"
      >
        I
      </ToolbarButton>
      <ToolbarButton
        title="Gạch chân (Ctrl+U)"
        active={editor.isActive("underline")}
        disabled={disabled}
        onClick={() => chain().toggleUnderline().run()}
        className="underline"
      >
        U
      </ToolbarButton>
      <ToolbarButton
        title="Gạch ngang"
        active={editor.isActive("strike")}
        disabled={disabled}
        onClick={() => chain().toggleStrike().run()}
        className="line-through"
      >
        S
      </ToolbarButton>

      {/* 10-color Text Color Picker */}
      <Popover open={textColorOpen} onOpenChange={setTextColorOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant={currentTextColor ? "secondary" : "outline"}
            size="sm"
            disabled={disabled}
            title="Màu chữ"
            aria-label="Màu chữ"
            onMouseDown={(event) => event.preventDefault()}
            className={cn(
              "h-8 min-w-8 flex-col gap-0.5 px-2 text-xs font-semibold",
              currentTextColor && "border-primary/40 bg-primary/10"
            )}
          >
            <span className="leading-none">A</span>
            <span
              className="h-1 w-3.5 rounded-full"
              style={{
                backgroundColor: currentTextColor ?? "currentColor",
              }}
              aria-hidden
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-56 p-2.5"
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Màu chữ
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {RICH_TEXT_COLORS.map((hex) => {
                const selected = currentTextColor === hex
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={RICH_TEXT_COLOR_LABELS[hex]}
                    title={RICH_TEXT_COLOR_LABELS[hex]}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      chain().setColor?.(hex).run()
                      setTextColorOpen(false)
                    }}
                    className={cn(
                      "flex size-8 items-center justify-center rounded-md border transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      selected
                        ? "border-primary ring-2 ring-primary/30"
                        : "border-border"
                    )}
                    style={{ backgroundColor: hex }}
                  >
                    {selected && (
                      <IconCheck className="size-3.5 text-white" aria-hidden />
                    )}
                  </button>
                )
              })}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 justify-start px-2 text-xs"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                chain().unsetColor?.().run()
                setTextColorOpen(false)
              }}
            >
              Mặc định
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      {/* 10-color Multicolor Highlight Picker */}
      <Popover open={highlightColorOpen} onOpenChange={setHighlightColorOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant={isHighlightActive ? "secondary" : "outline"}
            size="sm"
            disabled={disabled}
            title="Màu tô sáng"
            aria-label="Màu tô sáng"
            aria-pressed={isHighlightActive}
            onMouseDown={(event) => event.preventDefault()}
            className={cn(
              "h-8 min-w-8 flex-col gap-0.5 px-2 text-xs",
              isHighlightActive && "border-primary/40 bg-primary/10"
            )}
          >
            <IconHighlight className="size-3.5" aria-hidden />
            <span
              className="h-1 w-3.5 rounded-full"
              style={{
                backgroundColor:
                  currentHighlightColor ??
                  (isHighlightActive ? "#fef08a" : "transparent"),
              }}
              aria-hidden
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-56 p-2.5"
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Màu tô sáng
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {RICH_HIGHLIGHT_COLORS.map((hex) => {
                const selected = currentHighlightColor === hex
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={RICH_HIGHLIGHT_COLOR_LABELS[hex]}
                    title={RICH_HIGHLIGHT_COLOR_LABELS[hex]}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      chain().setHighlight({ color: hex }).run()
                      setHighlightColorOpen(false)
                    }}
                    className={cn(
                      "flex size-8 items-center justify-center rounded-md border transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      selected
                        ? "border-primary ring-2 ring-primary/30"
                        : "border-border"
                    )}
                    style={{ backgroundColor: hex }}
                  >
                    {selected && (
                      <IconCheck className="size-3.5 text-stone-900" aria-hidden />
                    )}
                  </button>
                )
              })}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 justify-start px-2 text-xs"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                chain().unsetHighlight?.().run()
                setHighlightColorOpen(false)
              }}
            >
              Bỏ tô sáng
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <Divider />

      <Select
        value={currentFontSize ?? "__default__"}
        disabled={disabled}
        onValueChange={(value) => {
          if (value === "__default__") {
            chain().unsetFontSize().run()
            return
          }
          chain().setFontSize(value).run()
        }}
      >
        <SelectTrigger
          size="sm"
          aria-label="Cỡ chữ"
          title="Cỡ chữ"
          className="text-xs text-foreground"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          position="popper"
          align="start"
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <SelectGroup>
            <SelectItem value="__default__" className="text-xs">
              14 (Mặc định)
            </SelectItem>
            {fontSizeIsCustom && currentFontSize && (
              <SelectItem value={currentFontSize} className="text-xs">
                {currentFontSize}
              </SelectItem>
            )}
            {FONT_SIZE_OPTIONS.map((size) => (
              <SelectItem key={size} value={`${size}px`} className="text-xs">
                {size}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select
        value={currentLineHeight ?? "__default__"}
        disabled={disabled}
        onValueChange={(value) => {
          if (value === "__default__") {
            chain().unsetBlockLineHeight().run()
            return
          }
          chain().setBlockLineHeight(value).run()
        }}
      >
        <SelectTrigger
          size="sm"
          aria-label="Giãn dòng"
          title="Khoảng cách dòng"
          className="text-xs text-foreground"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          position="popper"
          align="start"
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <SelectGroup>
            <SelectItem value="__default__" className="text-xs">
              Giãn dòng
            </SelectItem>
            {lineHeightIsCustom && currentLineHeight && (
              <SelectItem value={currentLineHeight} className="text-xs">
                {currentLineHeight}×
              </SelectItem>
            )}
            {LINE_HEIGHT_OPTIONS.map((lh) => (
              <SelectItem key={lh} value={lh} className="text-xs">
                {lh}×
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      {!compact && (
        <>
          <Divider />
          <ToolbarButton
            title="Tiêu đề lớn"
            active={currentBlock === "h1"}
            disabled={disabled}
            onClick={() => chain().setHeading({ level: 1 }).run()}
          >
            H1
          </ToolbarButton>
          <ToolbarButton
            title="Tiêu đề vừa"
            active={currentBlock === "h2"}
            disabled={disabled}
            onClick={() => chain().setHeading({ level: 2 }).run()}
          >
            H2
          </ToolbarButton>
          <ToolbarButton
            title="Tiêu đề nhỏ"
            active={currentBlock === "h3"}
            disabled={disabled}
            onClick={() => chain().setHeading({ level: 3 }).run()}
          >
            H3
          </ToolbarButton>
          <ToolbarButton
            title="Đoạn văn thường"
            active={currentBlock === "p"}
            disabled={disabled}
            onClick={() => chain().setParagraph().run()}
          >
            P
          </ToolbarButton>
        </>
      )}

      <Divider />

      {ALIGN_OPTIONS.map((option) => (
        <ToolbarButton
          key={option.value}
          title={option.title}
          active={editor.isActive({ textAlign: option.value })}
          disabled={disabled}
          onClick={() => {
            if (option.value === "left") {
              chain().unsetTextAlign().run()
              return
            }
            chain().setTextAlign(option.value).run()
          }}
          className="px-1.5"
        >
          <span className="flex w-4 flex-col gap-[3px]" aria-hidden>
            {[0, 1, 2].map((row) => (
              <span
                key={row}
                className={cn(
                  "block h-[2px] w-full rounded-full bg-current opacity-70",
                  option.value === "center" && row !== 2 && "mx-auto w-3/4",
                  option.value === "right" && "ml-auto w-3/4",
                  option.value === "left" && "w-3/4"
                )}
              />
            ))}
          </span>
          <span className="sr-only">{option.title}</span>
        </ToolbarButton>
      ))}

      <Divider />

      <ToolbarButton
        title="Danh sách gạch đầu dòng"
        active={editor.isActive("bulletList")}
        disabled={disabled}
        onClick={() => chain().toggleBulletList().run()}
        className="px-1.5"
      >
        <IconList size={15} stroke={1.8} />
      </ToolbarButton>
      <ToolbarButton
        title="Danh sách đánh số"
        active={editor.isActive("orderedList")}
        disabled={disabled}
        onClick={() => chain().toggleOrderedList().run()}
        className="px-1.5"
      >
        <IconListNumbers size={15} stroke={1.8} />
      </ToolbarButton>

      <Divider />

      {/* Table Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant={inTable ? "secondary" : "outline"}
            size="sm"
            disabled={disabled}
            title="Bảng"
            aria-label="Bảng"
            onMouseDown={(e) => e.preventDefault()}
            className={cn(
              "h-8 min-w-8 px-2 text-xs",
              inTable && "border-primary/40 bg-primary/10 text-primary"
            )}
          >
            <IconTable size={15} stroke={1.8} aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="w-52"
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>Bảng</DropdownMenuLabel>
            <DropdownMenuItem
              onSelect={() =>
                chain()
                  .insertTable?.({ rows: 3, cols: 3, withHeaderRow: true })
                  .run()
              }
            >
              <IconTable aria-hidden />
              Chèn bảng 3×3
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              disabled={!inTable}
              onSelect={() => chain().addRowBefore?.().run()}
            >
              <IconRowInsertBottom className="rotate-180" aria-hidden />
              Thêm hàng trên
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!inTable}
              onSelect={() => chain().addRowAfter?.().run()}
            >
              <IconRowInsertBottom aria-hidden />
              Thêm hàng dưới
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!inTable}
              onSelect={() => chain().deleteRow?.().run()}
            >
              <IconRowRemove aria-hidden />
              Xoá hàng
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              disabled={!inTable}
              onSelect={() => chain().addColumnBefore?.().run()}
            >
              <IconColumnInsertRight className="rotate-180" aria-hidden />
              Thêm cột trái
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!inTable}
              onSelect={() => chain().addColumnAfter?.().run()}
            >
              <IconColumnInsertRight aria-hidden />
              Thêm cột phải
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!inTable}
              onSelect={() => chain().deleteColumn?.().run()}
            >
              <IconColumnRemove aria-hidden />
              Xoá cột
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              disabled={!inTable}
              onSelect={() => chain().toggleHeaderRow?.().run()}
            >
              <IconTableRow aria-hidden />
              Bật/tắt hàng tiêu đề
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              disabled={!inTable}
              onSelect={() => chain().deleteTable?.().run()}
            >
              <IconTrash aria-hidden />
              Xoá bảng
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Image Menu (Upload / MediaPicker) */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          if (files.length > 0) {
            onUploadImageFiles?.(files)
          }
          event.target.value = ""
        }}
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant={editor.isActive("image") ? "secondary" : "outline"}
            size="sm"
            disabled={disabled}
            title="Chèn ảnh"
            aria-label="Chèn ảnh"
            onMouseDown={(e) => e.preventDefault()}
            className={cn(
              "h-8 min-w-8 px-2 text-xs",
              editor.isActive("image") &&
                "border-primary/40 bg-primary/10 text-primary"
            )}
          >
            <IconPhoto size={15} stroke={1.8} aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="w-52"
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>Hình ảnh</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => imageInputRef.current?.click()}>
              <IconUpload aria-hidden />
              Tải ảnh từ máy
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setMediaPickerOpen(true)}>
              <IconLibraryPhoto aria-hidden />
              Chọn từ Thư viện Media
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {mediaPickerOpen && (
        <MediaPicker
          open={mediaPickerOpen}
          onOpenChange={setMediaPickerOpen}
          type="image"
          onSelect={(asset) => {
            chain()
              .setRichImage?.({
                mediaId: asset.id,
                src: asset.url,
                alt: asset.originalName || "Hình ảnh minh hoạ",
                widthPct: 100,
                uploading: false,
                error: null,
              })
              .run()
          }}
        />
      )}

      {!compact && (
        <>
          <Divider />
          <ToolbarButton
            title="Trích dẫn"
            active={editor.isActive("blockquote")}
            disabled={disabled}
            onClick={() => chain().toggleBlockquote().run()}
          >
            “ ”
          </ToolbarButton>
          <ToolbarButton
            title="Hoàn tác (Ctrl+Z)"
            disabled={disabled || !editor.can().undo()}
            onClick={() => chain().undo().run()}
          >
            ↶
          </ToolbarButton>
          <ToolbarButton
            title="Làm lại (Ctrl+Shift+Z)"
            disabled={disabled || !editor.can().redo()}
            onClick={() => chain().redo().run()}
          >
            ↷
          </ToolbarButton>
          <ToolbarButton
            title="Xoá định dạng"
            disabled={disabled}
            onClick={() => chain().unsetAllMarks().clearNodes().run()}
          >
            Xoá ĐD
          </ToolbarButton>
        </>
      )}

      {extra && (
        <>
          <Divider />
          {extra}
        </>
      )}
    </div>
  )
}
