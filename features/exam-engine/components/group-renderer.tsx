"use client"

import * as React from "react"
import { parseMarkdownTable } from "@/features/exam-engine/lib/template-layout"
import {
  getGroupViewMeta,
  type BlankAnswers,
} from "@/features/exam-engine/lib/exam-flow"
import { MediaImages } from "@/features/exam-engine/components/exam-media"
import {
  FlowChartRenderer,
  InlineTemplateRenderer,
  MatchingFeaturesRenderer,
  RichDocTemplateRenderer,
  TableCompletionRenderer,
} from "@/features/exam-engine/components/renderers/template-renderers"
import { MCMGroupRenderer } from "@/features/exam-engine/components/renderers/mcm-group-renderer"
import { MatchingInfoRenderer } from "@/features/exam-engine/components/renderers/matching-info-renderer"
import { TemplateGroupWrapper } from "@/features/exam-engine/components/renderers/template-group-wrapper"
import { StandardGroupRenderer } from "@/features/exam-engine/components/renderers/standard-group-renderer"
import { RichMediaProvider } from "@/features/exam-engine/components/renderers/shared-text"
import type { CandidateQuestionGroup, RichDoc } from "@/lib/api/types"

export interface GroupRendererProps {
  group: CandidateQuestionGroup
  answers: BlankAnswers
  flagged: Record<string, true>
  onAnswer: (questionId: string, value: string) => void
  onToggleFlag: (questionId: string) => void
  highlightable?: boolean
  richMedia?: Record<string, string>
}

/**
 * Renders the group-level illustration (config.imageMediaId, resolved to a
 * presigned URL by the API) above the type-specific group body.
 */
export function GroupRenderer(props: GroupRendererProps) {
  return (
    <RichMediaProvider richMedia={props.richMedia}>
      <div className="space-y-4">
        <MediaImages media={props.group.media} />
        <GroupRendererBody {...props} />
      </div>
    </RichMediaProvider>
  )
}

export function GroupRendererBody({
  group,
  answers,
  flagged,
  onAnswer,
  onToggleFlag,
  highlightable = false,
}: GroupRendererProps) {
  const config = group.config || {}
  const { options, optionsPool, maxWords, wordLimitText } =
    getGroupViewMeta(group)
  const allowChangeAnswer = config.allowChangeAnswer !== false
  const templateDoc = (config.templateDoc as RichDoc | null | undefined) ?? null
  const hasTemplateDoc = Boolean(
    templateDoc?.content && templateDoc.content.length > 0
  )
  const hasPlainTemplate =
    typeof config.template === "string" && config.template.trim().length > 0

  if (group.groupType === "multiple_choice_multiple") {
    return (
      <MCMGroupRenderer
        group={group}
        options={options}
        answers={answers}
        flagged={flagged}
        onAnswer={onAnswer}
        onToggleFlag={onToggleFlag}
        highlightable={highlightable}
      />
    )
  }

  if (group.groupType === "matching_information") {
    return (
      <MatchingInfoRenderer
        group={group}
        answers={answers}
        flagged={flagged}
        onAnswer={onAnswer}
        onToggleFlag={onToggleFlag}
        highlightable={highlightable}
      />
    )
  }

  if (
    group.groupType === "matching_features" &&
    Array.isArray(config.featuresPool) &&
    (config.featuresPool as unknown[]).length > 0
  ) {
    return (
      <MatchingFeaturesRenderer
        group={group}
        answers={answers}
        flagged={flagged}
        onAnswer={onAnswer}
        onToggleFlag={onToggleFlag}
        highlightable={highlightable}
      />
    )
  }

  if (
    group.groupType === "table_completion" &&
    typeof config.template === "string" &&
    parseMarkdownTable(config.template)
  ) {
    return (
      <TemplateGroupWrapper
        group={group}
        highlightable={highlightable}
        wordLimitText={wordLimitText}
        containerClassName="space-y-4 rounded-lg border border-border bg-card p-4 sm:p-5"
      >
        <TableCompletionRenderer
          group={group}
          answers={answers}
          flagged={flagged}
          onAnswer={onAnswer}
          onToggleFlag={onToggleFlag}
          maxWords={maxWords}
          highlightable={highlightable}
        />
      </TemplateGroupWrapper>
    )
  }

  if (
    group.groupType === "flow_chart_completion" &&
    (hasTemplateDoc || hasPlainTemplate)
  ) {
    return (
      <TemplateGroupWrapper
        group={group}
        highlightable={highlightable}
        wordLimitText={wordLimitText}
        containerClassName="space-y-4 rounded-lg border border-border bg-muted/10 p-4 sm:p-5"
      >
        <FlowChartRenderer
          group={group}
          answers={answers}
          flagged={flagged}
          onAnswer={onAnswer}
          onToggleFlag={onToggleFlag}
          maxWords={maxWords}
          highlightable={highlightable}
        />
      </TemplateGroupWrapper>
    )
  }

  if (hasTemplateDoc || hasPlainTemplate) {
    const allowChangeOpt =
      typeof config.allowChangeAnswer === "boolean"
        ? config.allowChangeAnswer
        : undefined
    return (
      <TemplateGroupWrapper
        group={group}
        highlightable={highlightable}
        wordLimitText={wordLimitText}
        optionsPool={optionsPool}
      >
        {hasTemplateDoc && templateDoc ? (
          <RichDocTemplateRenderer
            groupId={group.id}
            templateDoc={templateDoc}
            questions={group.questions}
            answers={answers}
            flagged={flagged}
            onAnswer={onAnswer}
            onToggleFlag={onToggleFlag}
            optionsPool={optionsPool}
            maxWords={maxWords}
            allowChangeAnswer={allowChangeOpt}
            highlightable={highlightable}
          />
        ) : (
          <InlineTemplateRenderer
            groupId={group.id}
            template={(config.template as string) ?? ""}
            questions={group.questions}
            answers={answers}
            flagged={flagged}
            onAnswer={onAnswer}
            onToggleFlag={onToggleFlag}
            optionsPool={optionsPool}
            maxWords={maxWords}
            allowChangeAnswer={allowChangeOpt}
            highlightable={highlightable}
          />
        )}
      </TemplateGroupWrapper>
    )
  }

  return (
    <StandardGroupRenderer
      group={group}
      answers={answers}
      flagged={flagged}
      onAnswer={onAnswer}
      onToggleFlag={onToggleFlag}
      highlightable={highlightable}
      allowChangeAnswer={allowChangeAnswer}
    />
  )
}
