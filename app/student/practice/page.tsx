"use client"

import * as React from "react"
import { IconCrown } from "@tabler/icons-react"
import { WorkspaceHeader } from "@/components/layout/workspace-header"
import {
  StartExamDialog,
  type StartExamDialogTarget,
} from "@/components/shared/start-exam-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PracticeCatalogGrid } from "@/features/practice/components/practice-catalog-grid"
import { PracticeCatalogSidebar } from "@/features/practice/components/practice-catalog-sidebar"
import { PracticeFilterBar } from "@/features/practice/components/practice-filter-bar"
import { PracticeHistoryDrawer } from "@/features/practice/components/practice-history-drawer"
import { PracticeUpgradeDialog } from "@/features/practice/components/practice-upgrade-dialog"
import { usePracticeCatalog } from "@/features/practice/hooks/use-practice-catalog"
import type { PracticeCatalogItem } from "@/lib/api/types"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { hasClientProAccess } from "@/lib/pro-access"
import { useAuthStore } from "@/stores/auth.store"

type HistoryDrawerTarget =
  | { mode: "skill" }
  | { mode: "exam"; examId: string; examTitle: string }

export default function StudentPracticePage() {
  const authUser = useAuthStore((s) => s.user)
  const isPremiumUser = hasClientProAccess(authUser)

  const [upgradeModalOpen, setUpgradeModalOpen] = React.useState(false)
  const [historyOpen, setHistoryOpen] = React.useState(false)
  const [historyTarget, setHistoryTarget] = React.useState<HistoryDrawerTarget>({
    mode: "skill",
  })
  const [startTarget, setStartTarget] =
    React.useState<StartExamDialogTarget | null>(null)
  const [startDialogOpen, setStartDialogOpen] = React.useState(false)

  const catalog = usePracticeCatalog()

  const handleStartPractice = React.useCallback((item: PracticeCatalogItem) => {
    setStartTarget({
      kind: "practice",
      examId: item.examId,
      previewItem: item,
    })
    setStartDialogOpen(true)
  }, [])

  const handleOpenSkillHistory = React.useCallback(() => {
    setHistoryTarget({ mode: "skill" })
    setHistoryOpen(true)
  }, [])

  const handleOpenExamHistory = React.useCallback((item: PracticeCatalogItem) => {
    setHistoryTarget({
      mode: "exam",
      examId: item.examId,
      examTitle: item.title,
    })
    setHistoryOpen(true)
  }, [])

  const headerActions = ENABLE_PREMIUM_TIERS ? (
    isPremiumUser ? (
      <Badge variant="pending">
        <IconCrown aria-hidden />
        Tài khoản Nâng cao
      </Badge>
    ) : (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setUpgradeModalOpen(true)}
      >
        <IconCrown data-icon="inline-start" aria-hidden />
        Tài khoản Cơ bản · Nâng cấp
      </Button>
    )
  ) : undefined

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 pb-16">
      <WorkspaceHeader
        title="Kho Tự luyện"
        description="Chọn kỹ năng, dạng câu hỏi và bộ đề để tự luyện tập theo tốc độ của bạn."
        actions={headerActions}
      />

      <PracticeFilterBar
        activeSkill={catalog.activeSkill}
        speakingTabActive={catalog.speakingTabActive}
        onSelectSkill={catalog.selectSkill}
        onSelectSpeaking={catalog.activateSpeakingTab}
        subPart={catalog.subPart}
        onSelectSubPart={catalog.setSubPart}
        questionType={catalog.questionType}
        questionTypeOptions={catalog.questionTypeOptions}
        onSelectQuestionType={catalog.setQuestionType}
        questionTypes={catalog.questionTypes}
        onSelectQuestionTypes={catalog.setQuestionTypes}
        topic={catalog.topic}
        topicOptions={catalog.topicOptions}
        onSelectTopic={catalog.setTopic}
        collectionName={catalog.collectionName}
        collectionOptions={catalog.collectionOptions}
        onSelectCollectionName={catalog.setCollectionName}
        statusFilter={catalog.statusFilter}
        onSelectStatusFilter={catalog.setStatusFilter}
        searchInput={catalog.searchInput}
        onSearchInputChange={catalog.setSearchInput}
        onSearchSubmit={catalog.submitSearch}
        onClearSearch={catalog.clearSearch}
        sortMode={catalog.sortMode}
        effectiveSortMode={catalog.effectiveSortMode}
        onSortModeChange={catalog.setSortMode}
        displayCount={catalog.displayItems.length}
        activeFilterCount={catalog.activeFilterCount}
        onResetFilters={catalog.resetFilters}
        onOpenHistory={handleOpenSkillHistory}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[236px_minmax(0,1fr)] lg:items-start">
        <PracticeCatalogSidebar
          activeSkill={catalog.activeSkill}
          speakingTabActive={catalog.speakingTabActive}
          onSelectSkill={catalog.selectSkill}
          onSelectSpeaking={catalog.activateSpeakingTab}
          subPart={catalog.subPart}
          onSelectSubPart={catalog.setSubPart}
          collectionName={catalog.collectionName}
          collectionOptions={catalog.collectionOptions}
          collectionTree={catalog.collectionTree}
          onSelectCollectionName={catalog.setCollectionName}
        />

        <PracticeCatalogGrid
          activeSkill={catalog.activeSkill}
          speakingTabActive={catalog.speakingTabActive}
          activeFilterCount={catalog.activeFilterCount}
          isLoading={catalog.isLoading}
          catalogError={catalog.catalogError}
          displayItems={catalog.displayItems}
          bookSections={catalog.bookSections}
          sortedDisplayItems={catalog.sortedDisplayItems}
          isPremiumUser={isPremiumUser}
          onSelectSkill={catalog.selectSkill}
          onResetFilters={catalog.resetFilters}
          onStartPractice={handleStartPractice}
          onRequestUpgrade={() => setUpgradeModalOpen(true)}
          onOpenExamHistory={handleOpenExamHistory}
          onRetry={catalog.refetch}
        />
      </div>

      <PracticeHistoryDrawer
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        activeSkill={catalog.activeSkill}
        mode={historyTarget.mode}
        examId={historyTarget.mode === "exam" ? historyTarget.examId : undefined}
        examTitle={
          historyTarget.mode === "exam" ? historyTarget.examTitle : undefined
        }
      />

      <StartExamDialog
        open={startDialogOpen}
        onOpenChange={setStartDialogOpen}
        target={startTarget}
      />

      {ENABLE_PREMIUM_TIERS && (
        <PracticeUpgradeDialog
          open={upgradeModalOpen}
          onOpenChange={setUpgradeModalOpen}
        />
      )}
    </div>
  )
}
