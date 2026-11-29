"use client"

import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { IconSearch, IconX } from "@tabler/icons-react"
import {
  MONITORING_EVENT_OPTIONS,
  type MonitoringEventFilter,
  type MonitoringSeverityFilter,
} from "./monitoring-helpers"

export interface MonitoringFilterBarProps {
  search: string
  onSearchChange: (value: string) => void
  severity: MonitoringSeverityFilter
  onSeverityChange: (value: MonitoringSeverityFilter) => void
  eventType: MonitoringEventFilter
  onEventTypeChange: (value: MonitoringEventFilter) => void
  onClearFilters: () => void
}

export function MonitoringFilterBar({
  search,
  onSearchChange,
  severity,
  onSeverityChange,
  eventType,
  onEventTypeChange,
  onClearFilters,
}: MonitoringFilterBarProps) {
  const hasFilters =
    Boolean(search.trim()) || severity !== "actionable" || eventType !== "all"

  return (
    <div
      data-testid="monitoring-filter-bar"
      className="flex flex-wrap items-center gap-2"
    >
      <InputGroup className="w-full sm:max-w-xs">
        <InputGroupAddon align="inline-start">
          <IconSearch aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm học sinh hoặc tên đề thi..."
          aria-label="Tìm học sinh hoặc tên đề thi"
          className="text-sm"
        />
        {search.length > 0 && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label="Xoá từ khoá tìm kiếm"
              onClick={() => onSearchChange("")}
            >
              <IconX aria-hidden />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>

      <Select
        value={severity}
        onValueChange={(v) => onSeverityChange(v as MonitoringSeverityFilter)}
      >
        <SelectTrigger
          size="sm"
          className="w-48"
          aria-label="Lọc theo mức độ"
          data-testid="monitoring-severity-select"
        >
          <SelectValue placeholder="Mức độ" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="actionable">Cao và trung bình</SelectItem>
            <SelectItem value="high">Cao (70–100)</SelectItem>
            <SelectItem value="medium">Trung bình (30–69)</SelectItem>
            <SelectItem value="low">Nhiễu thấp (0–29)</SelectItem>
            <SelectItem value="all">Tất cả mức độ</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>

      <Select
        value={eventType}
        onValueChange={(v) => onEventTypeChange(v as MonitoringEventFilter)}
      >
        <SelectTrigger
          size="sm"
          className="w-48"
          aria-label="Lọc theo sự kiện"
          data-testid="monitoring-event-select"
        >
          <SelectValue placeholder="Sự kiện" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="all">Sự kiện: Tất cả</SelectItem>
            {MONITORING_EVENT_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      {hasFilters && (
        <Button type="button" variant="ghost" size="sm" onClick={onClearFilters}>
          Xoá bộ lọc
        </Button>
      )}
    </div>
  )
}
