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
import { memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import {
  formatLatency,
  formatThroughput,
  getSuccessRateDotClass,
} from '@/features/performance-metrics/lib/format'
import type { SuccessRatePoint } from '@/features/performance-metrics/types'
import { cn } from '@/lib/utils'

export type ModelPerfBadgeData = {
  window_start?: number
  window_end?: number
  avg_latency_ms: number
  success_rate: number
  avg_tps: number
  recent_success_series?: SuccessRatePoint[]
}

export interface ModelPerfBadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  perf: ModelPerfBadgeData | undefined
}

const STATUS_SAMPLE_LIMIT = 24

export const ModelPerfBadge = memo(function ModelPerfBadge(
  props: ModelPerfBadgeProps
) {
  const { t } = useTranslation()
  const latencyText = formatLatency(props.perf?.avg_latency_ms ?? 0)
  const throughputText = formatThroughput(props.perf?.avg_tps ?? 0).replace(
    ' t/s',
    't/s'
  )
  const successRate = props.perf?.success_rate
  const hasSuccessRate =
    successRate != null &&
    Number.isFinite(successRate) &&
    successRate >= 0 &&
    successRate <= 100
  const statusSamples = useMemo(
    () =>
      (props.perf?.recent_success_series ?? [])
        .filter(
          (point) =>
            Number.isFinite(point.ts) &&
            Number.isFinite(point.success_rate) &&
            point.success_rate >= 0 &&
            point.success_rate <= 100
        )
        .sort((a, b) => a.ts - b.ts)
        .slice(-STATUS_SAMPLE_LIMIT),
    [props.perf?.recent_success_series]
  )
  const statusLabel =
    statusSamples.length > 0
      ? t('Success rate')
      : t('No performance data available')

  return (
    <div
      aria-label={t('Performance metrics for the last 24 hours')}
      className={cn(
        'flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-1',
        props.className
      )}
    >
      <dl className='flex max-w-full min-w-0 flex-auto flex-wrap items-start gap-x-3.5 gap-y-1.5 text-xs tabular-nums'>
        <div className='grid w-24 max-w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-1'>
          <dt
            title={t(
              'Success rate excludes business rejections and includes the current partial hour.'
            )}
            className='text-muted-foreground truncate text-[11px] leading-4'
          >
            {t('Status')}
          </dt>
          <dd className='text-foreground font-medium'>
            {hasSuccessRate ? `${successRate.toFixed(2)}%` : '—'}
          </dd>
          <dd
            role='img'
            aria-label={statusLabel}
            title={statusLabel}
            className='col-span-full mt-1 flex h-2.5 max-w-full items-center gap-px'
          >
            {statusSamples.length > 0 ? (
              statusSamples.map((sample) => (
                <span
                  key={sample.ts}
                  aria-hidden
                  className={cn(
                    'h-full w-[3px] shrink-0 rounded-xs',
                    getSuccessRateDotClass(sample.success_rate)
                  )}
                />
              ))
            ) : (
              <span className='text-muted-foreground'>—</span>
            )}
          </dd>
        </div>
        <div title={t('Average latency')} className='max-w-full min-w-0'>
          <dt className='text-muted-foreground text-[11px] leading-4 wrap-anywhere'>
            {t('Latency short')}
          </dt>
          <dd className='text-foreground mt-0.5 font-medium wrap-anywhere'>
            {latencyText === '—' ? '—s' : latencyText}
          </dd>
        </div>
        <div title={t('Throughput')} className='max-w-full min-w-0'>
          <dt className='text-muted-foreground text-[11px] leading-4 wrap-anywhere'>
            {t('Throughput short')}
          </dt>
          <dd className='text-foreground mt-0.5 font-medium wrap-anywhere'>
            {throughputText === '—' ? '—t/s' : throughputText}
          </dd>
        </div>
      </dl>
      {props.children}
    </div>
  )
})
