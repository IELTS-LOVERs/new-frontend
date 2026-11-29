"use client"

import { RichText } from "@/features/exam-engine/components/rich-text"
import { RichDocView } from "@/features/rich-text/render"
import { Badge } from "@/components/ui/badge"
import type { CreateBankGroupPayload } from "@/lib/api/questions"
import type { BankQuestionGroup } from "@/lib/api/types"
import { QUESTION_GROUP_TYPE_LABEL } from "@/lib/format"

export function groupToPayload(group: BankQuestionGroup): CreateBankGroupPayload {
  return {
    skill: group.skill,
    part: group.part,
    groupType: group.groupType,
    instructions: group.instructions ?? "",
    instructionsDoc: group.instructionsDoc ?? undefined,
    config: group.config ?? {},
    questions: (group.questions ?? []).map((q) => ({
      prompt: q.prompt ?? "",
      promptDoc: q.promptDoc ?? undefined,
      acceptedAnswers: q.acceptedAnswers ?? [],
      points: q.points ?? 1,
      explanation: q.explanation ?? undefined,
      mediaIds: q.mediaIds ?? [],
    })),
  }
}

export function GroupPreview({ group }: { group: BankQuestionGroup }) {
  return (
    <div className="flex flex-col gap-3">
      <Badge variant="secondary" className="font-medium">
        {QUESTION_GROUP_TYPE_LABEL[group.groupType] || group.groupType}
      </Badge>
      {group.instructionsDoc ? (
        <RichDocView
          doc={group.instructionsDoc}
          className="rounded-lg border border-border bg-muted/20 p-3 text-sm"
        />
      ) : (
        group.instructions && (
          <div className="rounded-lg border border-border bg-muted/20 p-3 text-sm leading-relaxed whitespace-pre-line">
            <RichText text={group.instructions} />
          </div>
        )
      )}
      <div className="flex flex-col gap-2">
        {group.questions.map((q, index) => (
          <div key={q.id} className="rounded-lg border border-border px-3 py-2">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded bg-primary/10 font-mono text-[11px] font-bold text-primary">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1 text-sm text-foreground">
                {q.promptDoc ? (
                  <RichDocView doc={q.promptDoc} className="text-sm text-foreground" />
                ) : q.prompt ? (
                  <RichText text={q.prompt} />
                ) : (
                  "—"
                )}
              </div>
            </div>
            <div className="mt-1 flex flex-wrap gap-1 pl-7">
              {(q.acceptedAnswers ?? []).map((a) => (
                <Badge key={a} variant="outline" className="font-mono text-[10px] font-normal">
                  {a}
                </Badge>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
