/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, ArrowUpDown, HeartPulse } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  CHART_VALUE_CLASSES,
  DASHBOARD_METRIC_TONES,
} from '@/features/dashboard/lib/chart-colors'
import { getDashboardPerfMetricsSummary } from '@/features/performance-metrics/api'
import {
  formatLatency,
  formatThroughput,
  formatUptimePct,
  getSuccessRateTextClass,
} from '@/features/performance-metrics/lib/format'
import type { PerformanceSummary } from '@/features/performance-metrics/types'
import { requireServerSuccess } from '@/lib/server-error-message'
import { cn } from '@/lib/utils'

const PERFORMANCE_WINDOW_HOURS = 24
const TOP_MODEL_LIMIT = 6

type PerformanceMetric = keyof PerformanceSummary
type PerformanceSort = {
  metric: PerformanceMetric
  direction: 'ascending' | 'descending'
}

function hasMetricValue(metric: PerformanceMetric, value: number) {
  return Number.isFinite(value) && (metric === 'success_rate' || value > 0)
}

export function PerformanceHealthPanel(props: { compactEmpty?: boolean } = {}) {
  const { t } = useTranslation()
  const headingId = useId()
  const [sort, setSort] = useState<PerformanceSort | null>(null)
  const metricsQuery = useQuery({
    queryKey: ['dashboard-perf-metrics-summary', PERFORMANCE_WINDOW_HOURS],
    queryFn: async () =>
      requireServerSuccess(
        await getDashboardPerfMetricsSummary(PERFORMANCE_WINDOW_HOURS)
      ),
    staleTime: 60 * 1000,
    retry: false,
  })

  const summary = metricsQuery.data?.data.summary
  const loading = metricsQuery.isLoading
  const topModels = useMemo(() => {
    const rows = (metricsQuery.data?.data.models ?? []).slice(
      0,
      TOP_MODEL_LIMIT
    )
    if (!sort) return rows

    const multiplier = sort.direction === 'ascending' ? 1 : -1
    return rows.sort((a, b) => {
      const left = a[sort.metric]
      const right = b[sort.metric]
      const hasLeft = hasMetricValue(sort.metric, left)
      const hasRight = hasMetricValue(sort.metric, right)
      if (hasLeft !== hasRight) return hasLeft ? -1 : 1
      return hasLeft ? (left - right) * multiplier : 0
    })
  }, [metricsQuery.data, sort])

  const columns = [
    { metric: 'success_rate', label: t('Success rate') },
    { metric: 'avg_latency_ms', label: t('Average latency') },
    { metric: 'avg_tps', label: t('Throughput') },
  ] as const

  if (!loading && props.compactEmpty && topModels.length === 0) {
    return (
      <div className='border-border bg-card text-muted-foreground rounded-xl border px-4 py-3 text-sm'>
        {t('No performance data available')}
      </div>
    )
  }

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={loading}
      className='border-border bg-card h-full min-w-0 overflow-hidden rounded-xl border'
    >
      <div className='border-border flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b px-3 py-3 sm:px-5'>
        <h3
          id={headingId}
          className='text-foreground flex items-center gap-2 text-base font-semibold tracking-tight'
        >
          <HeartPulse
            className='text-muted-foreground size-4 shrink-0'
            aria-hidden='true'
          />
          {t('Performance health')}
        </h3>
        <span className='text-muted-foreground text-sm'>
          {t('Performance metrics for the last 24 hours')}
        </span>
      </div>

      <Table
        aria-label={t('Top models by traffic')}
        withContainer={false}
        className='table-fixed'
      >
        <TableHeader>
          <TableRow>
            <TableHead
              scope='col'
              className='text-foreground w-[34%] px-3 wrap-anywhere whitespace-normal sm:px-5'
            >
              {t('Top models by traffic')}
            </TableHead>
            {columns.map(({ metric, label }) => {
              const activeSort =
                sort?.metric === metric ? sort.direction : undefined
              const DirectionIcon =
                activeSort === 'ascending' ? ArrowUp : ArrowDown
              const SortIcon = activeSort ? DirectionIcon : ArrowUpDown
              return (
                <TableHead
                  key={metric}
                  scope='col'
                  aria-sort={activeSort}
                  className='px-0 text-end whitespace-normal last:pe-2 sm:last:pe-4'
                >
                  <Button
                    type='button'
                    variant='ghost'
                    disabled={topModels.length < 2}
                    onClick={() =>
                      setSort({
                        metric,
                        direction:
                          activeSort === 'ascending'
                            ? 'descending'
                            : 'ascending',
                      })
                    }
                    className='enabled:text-foreground h-auto min-h-9 w-full min-w-0 justify-end gap-0.5 px-1 py-2 text-end text-xs leading-snug wrap-anywhere whitespace-normal disabled:opacity-100 sm:gap-1 sm:px-2'
                  >
                    <span className='min-w-0'>{label}</span>
                    {topModels.length > 1 && (
                      <SortIcon
                        className='size-3 shrink-0'
                        aria-hidden='true'
                      />
                    )}
                  </Button>
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody className='[&>tr]:h-auto'>
          <TableRow className='font-semibold [--table-row-bg:var(--muted)] [--table-row-hover-bg:var(--muted)]'>
            <th
              scope='row'
              className='px-3 py-2.5 text-start wrap-anywhere sm:px-5'
            >
              {t('All models')}
            </th>
            <PerformanceCells summary={summary} loading={loading} aggregate />
          </TableRow>
          {topModels.map((model) => (
            <TableRow key={model.model_name}>
              <th
                scope='row'
                className='px-3 py-2.5 text-start font-medium wrap-anywhere sm:px-5'
              >
                {model.model_name}
              </th>
              <PerformanceCells summary={model} />
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}

function PerformanceCells(props: {
  summary?: PerformanceSummary | null
  loading?: boolean
  aggregate?: boolean
}) {
  if (props.loading) {
    return ['success', 'latency', 'throughput'].map((key) => (
      <TableCell key={key} className='last:pe-3 sm:last:pe-5'>
        <Skeleton className='ms-auto h-4 w-12 max-w-full' />
      </TableCell>
    ))
  }
  const rate = props.summary?.success_rate ?? Number.NaN
  const latency = props.summary?.avg_latency_ms ?? 0
  const throughput = props.summary?.avg_tps ?? 0
  return (
    <>
      <TableCell
        className={cn(
          'text-end font-semibold wrap-anywhere whitespace-normal',
          getSuccessRateTextClass(rate)
        )}
      >
        {formatUptimePct(rate)}
      </TableCell>
      <TableCell
        className={cn(
          'text-end wrap-anywhere whitespace-normal',
          props.aggregate &&
            hasMetricValue('avg_latency_ms', latency) &&
            CHART_VALUE_CLASSES['chart-1']
        )}
      >
        {formatLatency(latency)}
      </TableCell>
      <TableCell
        className={cn(
          'pe-3 text-end wrap-anywhere whitespace-normal sm:pe-5',
          props.aggregate &&
            hasMetricValue('avg_tps', throughput) &&
            CHART_VALUE_CLASSES[DASHBOARD_METRIC_TONES.tokens]
        )}
      >
        {formatThroughput(throughput)}
      </TableCell>
    </>
  )
}
