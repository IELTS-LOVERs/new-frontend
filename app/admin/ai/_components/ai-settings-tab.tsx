"use client"

import * as React from "react"
import { IconDeviceFloppy, IconRotate } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  AI_FEATURES,
  type AiFeature,
  type AiSettings,
  type FreeTierAccessMode,
  type UpdateAiSettingsPayload,
} from "@/lib/api/types/ai"
import {
  AI_FEATURE_DESCRIPTIONS,
  AI_FEATURE_LABELS,
  FREE_TIER_POLICY_LABELS,
} from "./ai-labels"
import { AiSwitch } from "./ai-switch"

interface SettingsDraft {
  quotas: AiSettings["quotas"]
  featureToggles: AiSettings["featureToggles"]
  freeTierPolicy: AiSettings["freeTierPolicy"]
  monthlyBudgetText: string
  models: {
    text: string
    vision: string
    audio: string
    audioFallback: string
    stt: string
    sttFallback: string
  }
}

function buildDraft(settings: AiSettings): SettingsDraft {
  return {
    quotas: {
      FREE: {
        writing_feedback: { ...settings.quotas.FREE.writing_feedback },
        speaking_feedback: { ...settings.quotas.FREE.speaking_feedback },
        dictionary_ai: { ...settings.quotas.FREE.dictionary_ai },
        exam_import: { ...settings.quotas.FREE.exam_import },
      },
      PRO: {
        writing_feedback: { ...settings.quotas.PRO.writing_feedback },
        speaking_feedback: { ...settings.quotas.PRO.speaking_feedback },
        dictionary_ai: { ...settings.quotas.PRO.dictionary_ai },
        exam_import: { ...settings.quotas.PRO.exam_import },
      },
      staff: { unlimited: settings.quotas.staff.unlimited },
    },
    featureToggles: { ...settings.featureToggles },
    freeTierPolicy: { ...settings.freeTierPolicy },
    monthlyBudgetText:
      settings.monthlyBudgetUsd !== undefined && settings.monthlyBudgetUsd !== null
        ? String(settings.monthlyBudgetUsd)
        : "",
    models: {
      text: settings.models.text ?? "",
      vision: settings.models.vision ?? "",
      audio: settings.models.audio ?? "",
      audioFallback: settings.models.audioFallback ?? "",
      stt: settings.models.stt ?? "",
      sttFallback: settings.models.sttFallback ?? "",
    },
  }
}

function clampInt(raw: string, max: number): number {
  const parsed = Number.parseInt(raw, 10)
  if (Number.isNaN(parsed) || parsed < 0) return 0
  return Math.min(max, parsed)
}

export function AiSettingsTab({
  settings,
  isSaving,
  onSave,
}: {
  settings: AiSettings
  isSaving: boolean
  onSave: (payload: UpdateAiSettingsPayload) => void
}) {
  const [draft, setDraft] = React.useState<SettingsDraft>(() => buildDraft(settings))
  const [prevUpdatedAt, setPrevUpdatedAt] = React.useState(settings.updatedAt)

  if (prevUpdatedAt !== settings.updatedAt) {
    setPrevUpdatedAt(settings.updatedAt)
    setDraft(buildDraft(settings))
  }

  const handleQuotaChange = (
    tier: "FREE" | "PRO",
    feature: AiFeature,
    period: "daily" | "monthly",
    raw: string
  ) => {
    const max = period === "daily" ? 10_000 : 100_000
    const nextValue = clampInt(raw, max)
    setDraft((prev) => ({
      ...prev,
      quotas: {
        ...prev.quotas,
        [tier]: {
          ...prev.quotas[tier],
          [feature]: {
            ...prev.quotas[tier][feature],
            [period]: nextValue,
          },
        },
      },
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const trimmedBudget = draft.monthlyBudgetText.trim()
    const parsedBudget =
      trimmedBudget === "" ? null : Math.max(0, Number(trimmedBudget) || 0)

    const payload: UpdateAiSettingsPayload = {
      quotas: draft.quotas,
      featureToggles: draft.featureToggles,
      freeTierPolicy: draft.freeTierPolicy,
      monthlyBudgetUsd: parsedBudget,
      models: {
        ...(draft.models.text.trim() ? { text: draft.models.text.trim() } : {}),
        ...(draft.models.vision.trim() ? { vision: draft.models.vision.trim() } : {}),
        ...(draft.models.audio.trim() ? { audio: draft.models.audio.trim() } : {}),
        ...(draft.models.audioFallback.trim()
          ? { audioFallback: draft.models.audioFallback.trim() }
          : {}),
        ...(draft.models.stt.trim() ? { stt: draft.models.stt.trim() } : {}),
        ...(draft.models.sttFallback.trim()
          ? { sttFallback: draft.models.sttFallback.trim() }
          : {}),
      },
    }

    onSave(payload)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Quota Matrix & Feature Toggles */}
      <Card>
        <CardHeader>
          <CardTitle>Hạn mức theo gói & Bật/tắt tính năng</CardTitle>
          <CardDescription>
            Điều chỉnh số lượt sử dụng tối đa mỗi ngày/tháng cho tài khoản Cơ bản (FREE) và Nâng cao (PRO).
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 sm:px-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-48">Tính năng</TableHead>
                <TableHead className="text-right">Cơ bản · Ngày</TableHead>
                <TableHead className="text-right">Cơ bản · Tháng</TableHead>
                <TableHead className="text-right">Nâng cao · Ngày</TableHead>
                <TableHead className="text-right">Nâng cao · Tháng</TableHead>
                <TableHead className="text-center">Trạng thái</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {AI_FEATURES.map((feature) => {
                const label = AI_FEATURE_LABELS[feature]
                const desc = AI_FEATURE_DESCRIPTIONS[feature]
                const freeQuota = draft.quotas.FREE[feature]
                const proQuota = draft.quotas.PRO[feature]
                const enabled = draft.featureToggles[feature]

                return (
                  <TableRow key={feature}>
                    <TableCell className="whitespace-normal">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium text-foreground">{label}</span>
                        <span className="text-xs text-muted-foreground">{desc}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        min={0}
                        max={10000}
                        aria-label={`Hạn mức ngày Gói Cơ bản - ${label}`}
                        value={freeQuota.daily}
                        onChange={(e) =>
                          handleQuotaChange("FREE", feature, "daily", e.target.value)
                        }
                        className="ml-auto w-22 text-right tabular-nums"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        min={0}
                        max={100000}
                        aria-label={`Hạn mức tháng Gói Cơ bản - ${label}`}
                        value={freeQuota.monthly}
                        onChange={(e) =>
                          handleQuotaChange("FREE", feature, "monthly", e.target.value)
                        }
                        className="ml-auto w-24 text-right tabular-nums"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        min={0}
                        max={10000}
                        aria-label={`Hạn mức ngày Gói Nâng cao - ${label}`}
                        value={proQuota.daily}
                        onChange={(e) =>
                          handleQuotaChange("PRO", feature, "daily", e.target.value)
                        }
                        className="ml-auto w-22 text-right tabular-nums"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        min={0}
                        max={100000}
                        aria-label={`Hạn mức tháng Gói Nâng cao - ${label}`}
                        value={proQuota.monthly}
                        onChange={(e) =>
                          handleQuotaChange("PRO", feature, "monthly", e.target.value)
                        }
                        className="ml-auto w-24 text-right tabular-nums"
                      />
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center">
                        <AiSwitch
                          checked={enabled}
                          aria-label={`Bật hoặc tắt ${label}`}
                          onCheckedChange={(checked) =>
                            setDraft((prev) => ({
                              ...prev,
                              featureToggles: {
                                ...prev.featureToggles,
                                [feature]: checked,
                              },
                            }))
                          }
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Policy & Budget + Technical Model Slugs */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Chính sách gói Cơ bản & Ngân sách</CardTitle>
            <CardDescription>
              Kiểm soát quyền truy cập cho học viên miễn phí và trần chi phí OpenRouter hàng tháng.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel htmlFor="policy-writing-access">
                  Quyền chấm Writing AI (tài khoản Cơ bản)
                </FieldLabel>
                <Select
                  value={draft.freeTierPolicy.writingAccess}
                  onValueChange={(value) =>
                    setDraft((prev) => ({
                      ...prev,
                      freeTierPolicy: {
                        ...prev.freeTierPolicy,
                        writingAccess: value as FreeTierAccessMode,
                      },
                    }))
                  }
                >
                  <SelectTrigger id="policy-writing-access" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="limited_free">
                        {FREE_TIER_POLICY_LABELS.limited_free}
                      </SelectItem>
                      <SelectItem value="pro_only">
                        {FREE_TIER_POLICY_LABELS.pro_only}
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="policy-speaking-access">
                  Quyền chấm Speaking AI (tài khoản Cơ bản)
                </FieldLabel>
                <Select
                  value={draft.freeTierPolicy.speakingAccess}
                  onValueChange={(value) =>
                    setDraft((prev) => ({
                      ...prev,
                      freeTierPolicy: {
                        ...prev.freeTierPolicy,
                        speakingAccess: value as FreeTierAccessMode,
                      },
                    }))
                  }
                >
                  <SelectTrigger id="policy-speaking-access" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="limited_free">
                        {FREE_TIER_POLICY_LABELS.limited_free}
                      </SelectItem>
                      <SelectItem value="pro_only">
                        {FREE_TIER_POLICY_LABELS.pro_only}
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="monthly-budget-usd">
                  Ngân sách AI tối đa mỗi tháng (USD)
                </FieldLabel>
                <Input
                  id="monthly-budget-usd"
                  type="number"
                  min={0}
                  max={100000}
                  step="0.5"
                  placeholder="Để trống nếu không giới hạn"
                  value={draft.monthlyBudgetText}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      monthlyBudgetText: e.target.value,
                    }))
                  }
                  className="tabular-nums"
                />
                <FieldDescription>
                  Khi chi phí tháng chạm ngưỡng này, hệ thống sẽ tạm chặn lượt miễn phí (PRO/Giáo viên vẫn hoạt động).
                </FieldDescription>
              </Field>

              <Field orientation="horizontal" className="justify-between rounded-lg border border-border bg-bg-subtle px-3.5 py-3">
                <div className="flex flex-col gap-0.5">
                  <FieldLabel htmlFor="staff-unlimited">
                    Giáo viên & Quản trị không giới hạn lượt AI
                  </FieldLabel>
                  <FieldDescription>
                    Bỏ qua kiểm tra hạn mức ngày/tháng với tài khoản giáo viên và quản trị viên.
                  </FieldDescription>
                </div>
                <AiSwitch
                  id="staff-unlimited"
                  checked={draft.quotas.staff.unlimited}
                  onCheckedChange={(checked) =>
                    setDraft((prev) => ({
                      ...prev,
                      quotas: {
                        ...prev.quotas,
                        staff: { unlimited: checked },
                      },
                    }))
                  }
                />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cấu hình Model OpenRouter</CardTitle>
            <CardDescription>
              Dành cho quản trị kỹ thuật. Nhập đúng slug model hợp lệ trên OpenRouter.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="gap-3.5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="model-text">Model chấm văn bản</FieldLabel>
                  <Input
                    id="model-text"
                    value={draft.models.text}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        models: { ...prev.models, text: e.target.value },
                      }))
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="model-vision">Model đọc ảnh / PDF</FieldLabel>
                  <Input
                    id="model-vision"
                    value={draft.models.vision}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        models: { ...prev.models, vision: e.target.value },
                      }))
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="model-audio">Model nghe Speaking</FieldLabel>
                  <Input
                    id="model-audio"
                    value={draft.models.audio}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        models: { ...prev.models, audio: e.target.value },
                      }))
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="model-audio-fallback">
                    Model nghe dự phòng
                  </FieldLabel>
                  <Input
                    id="model-audio-fallback"
                    value={draft.models.audioFallback}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        models: { ...prev.models, audioFallback: e.target.value },
                      }))
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="model-stt">Model STT</FieldLabel>
                  <Input
                    id="model-stt"
                    value={draft.models.stt}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        models: { ...prev.models, stt: e.target.value },
                      }))
                    }
                    className="font-mono text-xs"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="model-stt-fallback">
                    Model STT dự phòng
                  </FieldLabel>
                  <Input
                    id="model-stt-fallback"
                    value={draft.models.sttFallback}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        models: { ...prev.models, sttFallback: e.target.value },
                      }))
                    }
                    className="font-mono text-xs"
                  />
                </Field>
              </div>
            </FieldGroup>
          </CardContent>
          <CardFooter className="justify-between">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => setDraft(buildDraft(settings))}
            >
              <IconRotate data-icon="inline-start" aria-hidden />
              Khôi phục
            </Button>
            <Button
              type="submit"
              variant="default"
              isLoading={isSaving}
              className="font-semibold"
            >
              <IconDeviceFloppy data-icon="inline-start" aria-hidden />
              Lưu thay đổi
            </Button>
          </CardFooter>
        </Card>
      </div>
    </form>
  )
}
