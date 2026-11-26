"use client"

import * as React from "react"
import { useAuthStore } from "@/stores/auth.store"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import { usePracticeCatalog } from "@/features/practice/hooks/use-practice-catalog"
import { PracticeSkillTabs } from "@/features/practice/components/practice-skill-tabs"
import { PracticeSpeakingPanel } from "@/features/practice/components/practice-speaking-panel"
import {
  PracticeCatalogHeader,
  PracticeCatalogToolbar,
} from "@/features/practice/components/practice-catalog-toolbar"
import { PracticeFilterSidebar } from "@/features/practice/components/practice-filter-sidebar"
import { PracticeCatalogGrid } from "@/features/practice/components/practice-catalog-grid"
import { PracticeUpgradeDialog } from "@/features/practice/components/practice-upgrade-dialog"

export default function StudentPracticePage() {
  const authUser = useAuthStore((s) => s.user)
  const isPremiumUser =
    authUser?.role !== "student" || authUser?.accountTier === "premium"
  const [upgradeModalOpen, setUpgradeModalOpen] = React.useState(false)

  const catalog = usePracticeCatalog()

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-20 font-sans">
      <div className="space-y-1">
        <h1 className="font-heading text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
          Kho luyện tập theo kỹ năng
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Chọn kỹ năng, bộ đề và dạng bài để tự luyện tập theo tốc độ của bạn.
        </p>
      </div>
      <PracticeSkillTabs
        activeSkill={catalog.activeSkill}
        speakingTabActive={catalog.speakingTabActive}
        isPremiumUser={isPremiumUser}
        onSelectSkill={catalog.selectSkill}
        onSelectSpeaking={catalog.activateSpeakingTab}
        onOpenUpgrade={() => setUpgradeModalOpen(true)}
      />

      {ENABLE_PREMIUM_TIERS && catalog.speakingTabActive ? (
        <PracticeSpeakingPanel
          isPremiumUser={isPremiumUser}
          onOpenUpgrade={() => setUpgradeModalOpen(true)}
          onBackToReading={() => catalog.selectSkill("reading")}
        />
      ) : (
        <>
          <PracticeCatalogToolbar
            statusTab={catalog.statusTab}
            uncompletedCount={catalog.uncompletedCount}
            completedCount={catalog.completedCount}
            searchInput={catalog.searchInput}
            onSelectStatusTab={catalog.setStatusTab}
            onSearchInputChange={catalog.setSearchInput}
            onSearchSubmit={catalog.submitSearch}
          />

          <div className="flex flex-col lg:flex-row items-start gap-6 pt-1">
            <PracticeFilterSidebar
              activeSkill={catalog.activeSkill}
              subPart={catalog.subPart}
              skillItemsCount={catalog.skillItems.length}
              bookFacets={catalog.bookFacets}
              selectedFacet={catalog.selectedFacet}
              bookGroupKey={catalog.bookGroupKey}
              bookLabel={catalog.bookLabel}
              onSelectSkill={catalog.selectSkill}
              onSelectSubPart={catalog.setSubPart}
              onSelectBookGroup={catalog.selectBookGroup}
              onSelectBookLabel={catalog.setBookLabel}
            />

            <div className="flex-1 w-full space-y-4">
              <PracticeCatalogHeader
                activeSkill={catalog.activeSkill}
                subPart={catalog.subPart}
                displayCount={catalog.displayItems.length}
                effectiveSortMode={catalog.effectiveSortMode}
                onSortModeChange={catalog.setSortMode}
              />

              <PracticeCatalogGrid
                activeSkill={catalog.activeSkill}
                isLoading={catalog.isLoading}
                catalogError={catalog.catalogError}
                displayItems={catalog.displayItems}
                bookSections={catalog.bookSections}
                sortedDisplayItems={catalog.sortedDisplayItems}
                isPremiumUser={isPremiumUser}
                onSelectSkill={catalog.selectSkill}
                onResetFilters={catalog.resetFilters}
                onRequestUpgrade={() => setUpgradeModalOpen(true)}
                onRetry={catalog.refetch}
              />
            </div>
          </div>
        </>
      )}

      {ENABLE_PREMIUM_TIERS && (
        <PracticeUpgradeDialog
          open={upgradeModalOpen}
          onOpenChange={setUpgradeModalOpen}
        />
      )}
    </div>
  )
}
