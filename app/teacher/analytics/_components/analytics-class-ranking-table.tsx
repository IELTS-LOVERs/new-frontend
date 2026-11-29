"use client"

import Link from "next/link"
import { BandBadge } from "@/components/shared/band-badge"
import { UserAvatar } from "@/components/shared/user-avatar"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ClassRosterStudent } from "@/lib/api/types"
import { formatBand } from "@/lib/format"

export interface AnalyticsClassRankingTableProps {
  ranking: ClassRosterStudent[]
  onOpenStudent: (student: ClassRosterStudent) => void
}

export function AnalyticsClassRankingTable({
  ranking,
  onOpenStudent,
}: AnalyticsClassRankingTableProps) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 className="font-heading text-sm font-semibold text-foreground sm:text-base">
          Bảng điểm học sinh
        </h2>
        <p className="text-xs text-muted-foreground">
          Sắp xếp theo điểm tổng giảm dần
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--elevation-card)]">
        <Table className="table-fixed sm:table-auto">
          <TableHeader>
            <TableRow>
              <TableHead>Học sinh</TableHead>
              <TableHead className="hidden text-center font-sans font-semibold tracking-[-0.03em] sm:table-cell">
                L
              </TableHead>
              <TableHead className="hidden text-center font-sans font-semibold tracking-[-0.03em] sm:table-cell">
                R
              </TableHead>
              <TableHead className="hidden text-center font-sans font-semibold tracking-[-0.03em] sm:table-cell">
                W
              </TableHead>
              <TableHead className="w-14 px-2 text-center font-sans font-semibold tracking-[-0.03em] sm:w-auto sm:px-4">
                Tổng
              </TableHead>
              <TableHead className="hidden text-center font-sans font-semibold tracking-[-0.03em] sm:table-cell">
                Mục tiêu
              </TableHead>
              <TableHead className="w-[6.25rem] pl-1 pr-3 text-right sm:w-auto sm:px-4" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {ranking.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-xs text-muted-foreground">
                  Lớp chưa có học sinh nào.
                </TableCell>
              </TableRow>
            ) : (
              ranking.map((s) => (
                <TableRow
                  key={s.id}
                  className="group cursor-pointer"
                  onClick={() => onOpenStudent(s)}
                >
                  <TableCell className="min-w-0 whitespace-normal font-medium text-foreground sm:whitespace-nowrap">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <UserAvatar
                        fullName={s.fullName}
                        size="xs"
                        className="shrink-0 rounded-full bg-primary-soft font-sans font-semibold text-primary ring-0"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="block leading-snug sm:truncate">{s.fullName}</span>
                        <div
                          data-slot="analytics-mobile-subline"
                          className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-sans text-[11px] font-normal leading-tight text-muted-foreground tabular-nums sm:hidden"
                        >
                          <span>{`L ${formatBand(s.listening)} · R ${formatBand(s.reading)} · W ${formatBand(s.writing)}`}</span>
                          <span>{`Mục tiêu ${formatBand(s.targetBand)}`}</span>
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums sm:table-cell">
                    <BandBadge value={s.listening} skill="listening" size="sm" />
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums sm:table-cell">
                    <BandBadge value={s.reading} skill="reading" size="sm" />
                  </TableCell>
                  <TableCell className="hidden text-center tabular-nums sm:table-cell">
                    <BandBadge value={s.writing} skill="writing" size="sm" />
                  </TableCell>
                  <TableCell className="w-14 px-2 text-center tabular-nums sm:w-auto sm:px-4">
                    <BandBadge value={s.overall} size="sm" />
                  </TableCell>
                  <TableCell className="hidden text-center font-sans text-xs font-semibold tracking-[-0.03em] text-muted-foreground tabular-nums sm:table-cell">
                    {formatBand(s.targetBand)}
                  </TableCell>
                  <TableCell className="w-[6.25rem] pl-1 pr-3 text-right sm:w-auto sm:px-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      asChild
                      className="px-1.5 text-xs text-muted-foreground transition-colors group-hover:text-foreground sm:px-3"
                    >
                      <Link
                        href={`/teacher/students/${s.id}/progress`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        Xem tiến độ
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}
