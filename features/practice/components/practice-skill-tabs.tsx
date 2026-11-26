"use client"

import {
  IconBook,
  IconCrown,
  IconHeadphones,
  IconMicrophone,
  IconPencil,
} from "@tabler/icons-react"
import { ENABLE_PREMIUM_TIERS } from "@/lib/feature-flags"
import type { PracticeSkill } from "@/features/practice/lib/practice-skill"
import { cn } from "@/lib/utils"

export interface PracticeSkillTabsProps {
  activeSkill: PracticeSkill
  speakingTabActive: boolean
  isPremiumUser: boolean
  onSelectSkill: (skill: PracticeSkill) => void
  onSelectSpeaking: () => void
  onOpenUpgrade: () => void
}

export function PracticeSkillTabs({
  activeSkill,
  speakingTabActive,
  isPremiumUser,
  onSelectSkill,
  onSelectSpeaking,
  onOpenUpgrade,
}: PracticeSkillTabsProps) {
  return (
    <div className="flex items-center gap-6 border-b border-border px-1 overflow-x-auto select-none">
      <button
        type="button"
        onClick={() => onSelectSkill("reading")}
        className={cn(
          "flex items-center gap-2 pb-3 pt-1 text-sm font-semibold transition-all cursor-pointer relative shrink-0",
          !speakingTabActive && activeSkill === "reading"
            ? "text-primary"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <IconBook
          size={21}
          className={
            !speakingTabActive && activeSkill === "reading"
              ? "text-primary"
              : "text-muted-foreground/45"
          }
        />
        <span>Reading</span>
        {!speakingTabActive && activeSkill === "reading" && (
          <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
        )}
      </button>

      <button
        type="button"
        onClick={() => onSelectSkill("listening")}
        className={cn(
          "flex items-center gap-2 pb-3 pt-1 text-sm font-semibold transition-all cursor-pointer relative shrink-0",
          !speakingTabActive && activeSkill === "listening"
            ? "text-primary"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <IconHeadphones
          size={21}
          className={
            !speakingTabActive && activeSkill === "listening"
              ? "text-primary"
              : "text-muted-foreground/45"
          }
        />
        <span>Listening</span>
        {!speakingTabActive && activeSkill === "listening" && (
          <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
        )}
      </button>

      <button
        type="button"
        onClick={() => onSelectSkill("writing")}
        className={cn(
          "flex items-center gap-2 pb-3 pt-1 text-sm font-semibold transition-all cursor-pointer relative shrink-0",
          !speakingTabActive && activeSkill === "writing"
            ? "text-primary"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <IconPencil
          size={21}
          className={
            !speakingTabActive && activeSkill === "writing"
              ? "text-primary"
              : "text-muted-foreground/45"
          }
        />
        <span>Writing</span>
        {ENABLE_PREMIUM_TIERS && (
          <span className="rounded bg-[var(--brand-brass-light)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--brand-brass)]">
            Pro
          </span>
        )}
        {!speakingTabActive && activeSkill === "writing" && (
          <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
        )}
      </button>

      {ENABLE_PREMIUM_TIERS && (
        <button
          type="button"
          onClick={onSelectSpeaking}
          className={cn(
            "flex items-center gap-2 pb-3 pt-1 text-sm font-semibold transition-all cursor-pointer relative shrink-0",
            speakingTabActive
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <IconMicrophone
            size={21}
            className={
              speakingTabActive ? "text-primary" : "text-muted-foreground/45"
            }
          />
          <span>Speaking</span>
          <span className="rounded bg-[var(--brand-brass-light)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--brand-brass)]">
            Pro
          </span>
          {speakingTabActive && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full" />
          )}
        </button>
      )}

      {ENABLE_PREMIUM_TIERS && (
        <button
          type="button"
          onClick={onOpenUpgrade}
          className={cn(
            "ml-auto mb-2 inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
            isPremiumUser
              ? "bg-[var(--brand-brass-light)] text-[var(--brand-brass)] border border-[var(--brand-brass)]/30"
              : "bg-muted text-muted-foreground hover:text-foreground border border-border"
          )}
        >
          <IconCrown size={13} />
          <span>
            {isPremiumUser ? "Tài khoản Pro" : "Tài khoản miễn phí · Nâng cấp"}
          </span>
        </button>
      )}
    </div>
  )
}
