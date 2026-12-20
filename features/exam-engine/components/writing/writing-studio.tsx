"use client"

import * as React from "react"
import {
  IconLayoutSidebarRightCollapse,
  IconLayoutSidebarRightExpand,
  IconListDetails,
  IconPencil,
  IconTools,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { countWords, findWritingQuestion } from "@/features/exam-engine/lib/exam-flow"
import { useClipboardGuard } from "@/features/exam-engine/hooks/use-clipboard-guard"
import { useInsertAtCursor } from "@/features/exam-engine/hooks/use-insert-at-cursor"
import { useWritingOutline } from "@/features/exam-engine/hooks/use-writing-outline"
import { useWritingTelemetry } from "@/features/exam-engine/hooks/use-writing-telemetry"
import type { WritingTelemetryBridge } from "@/features/exam-engine/hooks/use-exam-room-controller"
import { useIsMobile } from "@/hooks/use-mobile"
import type {
  CandidateSection,
  IWritingDiscipline,
  IWritingSupport,
  WritingOutlineDto,
} from "@/lib/api/types"
import { useExamSessionStore } from "@/stores/exam-session.store"
import { OutlineBuilder } from "./outline-builder"
import { WritingEditorPane } from "./writing-editor-pane"
import { WritingPromptPane } from "./writing-prompt-pane"
import { WritingToolsPane } from "./writing-tools-pane"

function useStudioBreakpoints() {
  const isMobileHook = useIsMobile()
  const [viewport, setViewport] = React.useState<{
    isXlDesktop: boolean
    isBelow1024: boolean
  }>({
    isXlDesktop: true,
    isBelow1024: false,
  })

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return
    }
    const xlMql = window.matchMedia("(min-width: 1280px)")
    const tabletMql = window.matchMedia("(max-width: 1023px)")
    const update = () => {
      setViewport({
        isXlDesktop: xlMql.matches,
        isBelow1024: tabletMql.matches,
      })
    }
    update()
    xlMql.addEventListener("change", update)
    tabletMql.addEventListener("change", update)
    return () => {
      xlMql.removeEventListener("change", update)
      tabletMql.removeEventListener("change", update)
    }
  }, [])

  return {
    isMobile: isMobileHook || viewport.isBelow1024,
    isXlDesktop: !isMobileHook && !viewport.isBelow1024 && viewport.isXlDesktop,
  }
}

export interface WritingStudioProps {
  attemptId?: string | null
  examId?: string
  section: CandidateSection
  answers: Record<string, { value: string; updatedAt: number; dirty: boolean }>
  writingTask: "task1" | "task2"
  onSwitchTask: (t: "task1" | "task2") => void
  onAnswer: (questionId: string, value: string) => void
  richMedia?: Record<string, string>
  writingSupport?: IWritingSupport
  writingDiscipline?: IWritingDiscipline
  initialOutlines?: Record<string, WritingOutlineDto>
  onRegisterTelemetryBridge?: (bridge: WritingTelemetryBridge | null) => void
}

export function WritingStudio({
  attemptId: propAttemptId,
  examId: propExamId,
  section,
  answers,
  writingTask,
  onSwitchTask,
  onAnswer,
  richMedia,
  writingSupport: propWritingSupport,
  writingDiscipline: propWritingDiscipline,
  initialOutlines,
  onRegisterTelemetryBridge,
}: WritingStudioProps) {
  const storeAttemptId = useExamSessionStore((s) => s.attemptId)
  const storeExam = useExamSessionStore((s) => s.exam)
  const storeOutlines = useExamSessionStore((s) => s.writingOutlines)
  const setStoreOutline = useExamSessionStore((s) => s.setWritingOutline)

  const attemptId = propAttemptId ?? storeAttemptId
  const examId = propExamId ?? storeExam?.id
  const resolvedRichMedia = richMedia ?? storeExam?.richMedia
  const writingSupport = propWritingSupport ?? storeExam?.writingSupport
  const writingDiscipline = propWritingDiscipline ?? storeExam?.writingDiscipline

  const { isMobile, isXlDesktop } = useStudioBreakpoints()

  const task1Q = findWritingQuestion(section, "writing_task_1")
  const task2Q = findWritingQuestion(section, "writing_task_2")
  const effectiveTask: "task1" | "task2" =
    writingTask === "task1" && !task1Q && task2Q
      ? "task2"
      : writingTask === "task2" && !task2Q && task1Q
        ? "task1"
        : writingTask
  const currentQ = effectiveTask === "task1" ? task1Q : task2Q
  const text = currentQ ? (answers[currentQ.id]?.value ?? "") : ""

  const [centerTab, setCenterTab] = React.useState<"writing" | "outline">("writing")
  const [editorMode, setEditorMode] = React.useState<"free" | "structured">("free")
  const [toolsCollapsed, setToolsCollapsed] = React.useState(false)
  const [toolsSheetOpen, setToolsSheetOpen] = React.useState(false)
  const [outlineDrawerOpen, setOutlineDrawerOpen] = React.useState(false)

  const editorContainerRef = React.useRef<HTMLDivElement | null>(null)
  const programmaticInsertRef = React.useRef(false)
  const prevQuestionIdRef = React.useRef<string | undefined>(undefined)

  const taskNumber: 1 | 2 = effectiveTask === "task1" ? 1 : 2
  const serverOutline = currentQ
    ? (initialOutlines?.[currentQ.id] ?? storeOutlines[currentQ.id] ?? null)
    : null

  const {
    outline,
    saveStatus: outlineSaveStatus,
    updateOutline,
  } = useWritingOutline({
    attemptId,
    questionId: currentQ?.id,
    task: taskNumber,
    serverOutline,
    enabled: Boolean(attemptId && currentQ?.id),
    onSynced: (synced) => {
      setStoreOutline(synced)
    },
  })

  const telemetry = useWritingTelemetry({
    questionId: currentQ?.id,
    editorMode,
    enabled: Boolean(currentQ?.id),
  })

  React.useEffect(() => {
    if (!onRegisterTelemetryBridge) return
    onRegisterTelemetryBridge({
      consumeDeltas: telemetry.consumeDeltas,
      restoreDeltas: telemetry.restoreDeltas,
    })
    return () => {
      onRegisterTelemetryBridge(null)
    }
  }, [onRegisterTelemetryBridge, telemetry.consumeDeltas, telemetry.restoreDeltas])

  // Track baseline word count when switching tasks without triggering burst false-positives
  React.useEffect(() => {
    if (!currentQ?.id) return
    if (prevQuestionIdRef.current !== currentQ.id) {
      prevQuestionIdRef.current = currentQ.id
      telemetry.recordWordCountChange(countWords(text), { skipBaseline: true })
    }
  }, [currentQ?.id, telemetry, text])

  const blockClipboard = writingDiscipline?.blockClipboard ?? true
  useClipboardGuard(
    blockClipboard,
    (action) => {
      if (action === "PASTE" || action === "DROP") telemetry.recordBlockedPaste()
    },
    {
      targetRef: editorContainerRef,
      description: "Chế độ luyện tập kỷ luật tắt sao chép/dán trong khung viết.",
    }
  )

  const { registerActiveEditor, recordSelection, insertAtCursor } =
    useInsertAtCursor()

  const handleEditorChange = React.useCallback(
    (nextVal: string) => {
      if (!currentQ) return
      const wasProgrammatic = programmaticInsertRef.current
      programmaticInsertRef.current = false
      telemetry.recordWordCountChange(countWords(nextVal), {
        programmatic: wasProgrammatic,
      })
      onAnswer(currentQ.id, nextVal)
    },
    [currentQ, onAnswer, telemetry]
  )

  const handleInsertCollocation = React.useCallback(
    (phrase: string) => {
      programmaticInsertRef.current = true
      const inserted = insertAtCursor(phrase)
      if (!inserted) {
        programmaticInsertRef.current = false
      } else if (!isXlDesktop) {
        setToolsSheetOpen(false)
      }
    },
    [insertAtCursor, isXlDesktop]
  )

  // Optional writingDiscipline.timeLimitMinutes countdown (never auto-submits)
  const timeLimitMinutes = writingDiscipline?.timeLimitMinutes
  const [elapsedLimitSeconds, setElapsedLimitSeconds] = React.useState(0)
  React.useEffect(() => {
    if (typeof timeLimitMinutes !== "number") return
    const timer = setInterval(() => {
      setElapsedLimitSeconds((prev) => prev + 1)
    }, 1_000)
    return () => clearInterval(timer)
  }, [timeLimitMinutes])

  const remainingLimitSeconds =
    typeof timeLimitMinutes === "number"
      ? Math.max(0, timeLimitMinutes * 60 - elapsedLimitSeconds)
      : null

  const outlineTips =
    effectiveTask === "task1"
      ? writingSupport?.outlineTips?.task1
      : writingSupport?.outlineTips?.task2

  const promptPane = (
    <WritingPromptPane
      task1Q={task1Q}
      task2Q={task2Q}
      effectiveTask={effectiveTask}
      currentQ={currentQ}
      sectionMedia={section.media}
      onSwitchTask={onSwitchTask}
      isPractice
      richMedia={resolvedRichMedia}
    />
  )

  const editorPane = (
    <WritingEditorPane
      questionId={currentQ?.id}
      task={effectiveTask}
      value={text}
      onChange={handleEditorChange}
      editorMode={editorMode}
      onEditorModeChange={setEditorMode}
      outline={outline}
      activeWritingSeconds={telemetry.activeWritingSeconds}
      timeLimitMinutes={timeLimitMinutes}
      remainingLimitSeconds={remainingLimitSeconds}
      blockClipboard={blockClipboard}
      editorContainerRef={editorContainerRef}
      onKeystroke={telemetry.recordKeystroke}
      onRegisterActiveEditor={registerActiveEditor}
      onRecordSelection={recordSelection}
    />
  )

  const outlinePane = currentQ ? (
    <OutlineBuilder
      task={taskNumber}
      questionId={currentQ.id}
      outline={outline}
      saveStatus={outlineSaveStatus}
      outlineTips={outlineTips}
      onChange={updateOutline}
      onStartWriting={() => {
        setCenterTab("writing")
        setOutlineDrawerOpen(false)
      }}
    />
  ) : null

  const toolsPane = (
    <WritingToolsPane
      attemptId={attemptId}
      examId={examId}
      writingSupport={writingSupport}
      onInsertCollocation={handleInsertCollocation}
    />
  )

  const centerPane = (
    <div className="flex h-full flex-col overflow-hidden bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-3 py-1.5 sm:px-4">
        <Tabs
          value={isMobile ? "writing" : centerTab}
          onValueChange={(v) => setCenterTab(v as "writing" | "outline")}
        >
          <TabsList className="h-8">
            <TabsTrigger value="writing" className="gap-1.5 px-2.5 text-xs">
              <IconPencil className="size-3.5" aria-hidden />
              <span>Bài viết</span>
            </TabsTrigger>
            {!isMobile && (
              <TabsTrigger value="outline" className="gap-1.5 px-2.5 text-xs">
                <IconListDetails className="size-3.5" aria-hidden />
                <span>Dàn ý</span>
              </TabsTrigger>
            )}
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-1.5">
          {isMobile && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOutlineDrawerOpen(true)}
              className="h-8 gap-1 text-xs"
            >
              <IconListDetails className="size-3.5" aria-hidden />
              <span>Dàn ý</span>
            </Button>
          )}

          {isXlDesktop ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setToolsCollapsed((prev) => !prev)}
              aria-label={toolsCollapsed ? "Mở công cụ" : "Ẩn công cụ"}
              className="h-8 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              {toolsCollapsed ? (
                <>
                  <IconLayoutSidebarRightExpand className="size-4" aria-hidden />
                  <span>Mở công cụ</span>
                </>
              ) : (
                <>
                  <IconLayoutSidebarRightCollapse className="size-4" aria-hidden />
                  <span>Ẩn công cụ</span>
                </>
              )}
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setToolsSheetOpen(true)}
              className="h-8 gap-1 text-xs"
            >
              <IconTools className="size-3.5" aria-hidden />
              <span>Công cụ</span>
            </Button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {!isMobile && centerTab === "outline" ? outlinePane : editorPane}
      </div>
    </div>
  )

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {isMobile ? (
        <ResizablePanelGroup orientation="vertical" className="h-full w-full">
          <ResizablePanel
            defaultSize={42}
            minSize={18}
            className="overflow-hidden bg-card"
          >
            {promptPane}
          </ResizablePanel>

          <ResizableHandle
            withHandle
            aria-label="Kéo để chỉnh tỷ lệ đề bài và bài viết"
            className="touch-none bg-border/80 transition-colors hover:bg-primary/50 aria-[orientation=horizontal]:h-2.5 aria-[orientation=horizontal]:after:h-7"
          />

          <ResizablePanel
            defaultSize={58}
            minSize={22}
            className="overflow-hidden bg-background"
          >
            {centerPane}
          </ResizablePanel>
        </ResizablePanelGroup>
      ) : isXlDesktop ? (
        <ResizablePanelGroup orientation="horizontal" className="h-full w-full">
          <ResizablePanel
            defaultSize={28}
            minSize={20}
            className="overflow-hidden border-r border-border bg-card"
          >
            {promptPane}
          </ResizablePanel>

          <ResizableHandle
            withHandle
            aria-label="Kéo để chỉnh tỷ lệ đề bài và bài viết"
            className="touch-none bg-border/80 transition-colors hover:bg-primary/50 aria-[orientation=vertical]:w-2 aria-[orientation=vertical]:after:w-6"
          />

          <ResizablePanel
            defaultSize={toolsCollapsed ? 72 : 47}
            minSize={30}
            className="overflow-hidden bg-background"
          >
            {centerPane}
          </ResizablePanel>

          {!toolsCollapsed && (
            <>
              <ResizableHandle
                withHandle
                aria-label="Kéo để chỉnh tỷ lệ bài viết và công cụ"
                className="touch-none bg-border/80 transition-colors hover:bg-primary/50 aria-[orientation=vertical]:w-2 aria-[orientation=vertical]:after:w-6"
              />
              <ResizablePanel
                defaultSize={25}
                minSize={18}
                className="overflow-hidden border-l border-border bg-card"
              >
                {toolsPane}
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>
      ) : (
        <ResizablePanelGroup orientation="horizontal" className="h-full w-full">
          <ResizablePanel
            defaultSize={36}
            minSize={24}
            className="overflow-hidden border-r border-border bg-card"
          >
            {promptPane}
          </ResizablePanel>

          <ResizableHandle
            withHandle
            aria-label="Kéo để chỉnh tỷ lệ đề bài và bài viết"
            className="touch-none bg-border/80 transition-colors hover:bg-primary/50 aria-[orientation=vertical]:w-2 aria-[orientation=vertical]:after:w-6"
          />

          <ResizablePanel
            defaultSize={64}
            minSize={32}
            className="overflow-hidden bg-background"
          >
            {centerPane}
          </ResizablePanel>
        </ResizablePanelGroup>
      )}

      {/* Tablet / Mobile Tools Sheet */}
      <Sheet open={toolsSheetOpen} onOpenChange={setToolsSheetOpen}>
        <SheetContent
          side={isMobile ? "bottom" : "right"}
          className={isMobile ? "h-[80dvh] p-0" : "w-full p-0 sm:max-w-md"}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Công cụ hỗ trợ viết</SheetTitle>
            <SheetDescription>Từ điển, Collocations và Sổ tay ghi chú.</SheetDescription>
          </SheetHeader>
          {toolsPane}
        </SheetContent>
      </Sheet>

      {/* Mobile Outline Bottom Sheet */}
      <Sheet open={outlineDrawerOpen} onOpenChange={setOutlineDrawerOpen}>
        <SheetContent side="bottom" className="h-[85dvh] p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Phân tích đề &amp; Lập dàn ý</SheetTitle>
            <SheetDescription>Lập dàn ý trước khi viết bài.</SheetDescription>
          </SheetHeader>
          {outlinePane}
        </SheetContent>
      </Sheet>
    </div>
  )
}
