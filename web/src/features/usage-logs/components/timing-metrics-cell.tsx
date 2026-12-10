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
import { CircleAlert, OctagonAlert, TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { textColorMap } from '@/components/status-badge'
import { Badge } from '@/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { formatUseTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { getFirstResponseTimeColor, getResponseTimeColor } from '../lib/format'
import type { LogOtherData } from '../types'

type TimingVariant = ReturnType<typeof getResponseTimeColor> | 'neutral'

const timingBorderClass: Record<TimingVariant, string> = {
  success: 'border-s-success',
  warning: 'border-s-warning',
  danger: 'border-s-destructive',
  neutral: 'border-s-transparent',
}

export function TimingValue(props: {
  value: string
  variant: TimingVariant
  className?: string
}) {
  const { t } = useTranslation()
  const highWarning = props.variant === 'danger'
  const hasWarning = highWarning || props.variant === 'warning'
  const Icon = highWarning ? OctagonAlert : TriangleAlert
  const warning = t('Warning')
  const label = highWarning ? `${warning} (${t('High')})` : warning

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-sm leading-tight whitespace-nowrap tabular-nums',
        textColorMap[props.variant],
        props.className
      )}
    >
      <span>{props.value}</span>
      {hasWarning && (
        <Icon role='img' aria-label={label} className='size-3 shrink-0'>
          <title>{label}</title>
        </Icon>
      )}
    </span>
  )
}

interface TimingMetricsCellProps {
  useTimeSec: number
  completionTokens: number
  frtMs?: number
  isStream: boolean
  className?: string
  compact?: boolean
}

export function TimingMetricsCell(props: TimingMetricsCellProps) {
  const { t } = useTranslation()
  const firstTokenSeconds =
    props.frtMs != null && props.frtMs > 0 ? props.frtMs / 1000 : null
  const firstTokenVariant =
    firstTokenSeconds == null
      ? 'neutral'
      : getFirstResponseTimeColor(firstTokenSeconds)
  const totalTimeVariant = getResponseTimeColor(
    props.useTimeSec,
    props.completionTokens
  )
  const firstTokenLabel =
    firstTokenSeconds == null ? t('N/A') : formatUseTime(firstTokenSeconds)
  const totalTimeLabel = formatUseTime(props.useTimeSec)
  const metricClassName = cn(
    'flex min-w-0 items-baseline gap-x-1.5 border-s-2 ps-1.5',
    props.compact && 'max-w-full flex-wrap justify-end gap-y-0.5'
  )

  return (
    <div
      className={cn(
        'flex min-h-8 min-w-0 flex-col justify-center gap-0.5 text-xs leading-normal',
        props.compact &&
          'min-h-0 flex-row flex-wrap items-center gap-x-2.5 gap-y-1',
        props.className
      )}
    >
      {props.isStream && (
        <div
          className={cn(metricClassName, timingBorderClass[firstTokenVariant])}
        >
          <span className='text-muted-foreground max-w-full shrink-0'>
            {t('First token')}
          </span>
          <TimingValue value={firstTokenLabel} variant={firstTokenVariant} />
        </div>
      )}
      <div className={cn(metricClassName, timingBorderClass[totalTimeVariant])}>
        <span className='text-muted-foreground max-w-full shrink-0'>
          {t('Duration')}
        </span>
        <TimingValue value={totalTimeLabel} variant={totalTimeVariant} />
      </div>
    </div>
  )
}

interface StreamTpsCellProps {
  isStream: boolean
  compact?: boolean
  /** Task logs are asynchronous jobs; stream vs non-stream does not apply. */
  isTask?: boolean
  /** The task request returned its result inline, so it is a synchronous call. */
  isSyncTask?: boolean
  tokensPerSecond?: number | null
  streamStatus?: LogOtherData['stream_status']
  className?: string
}

export function StreamTpsCell(props: StreamTpsCellProps) {
  const { t } = useTranslation()
  const streamError =
    props.isStream && props.streamStatus?.status !== 'ok'
      ? props.streamStatus
      : undefined
  const endReason = streamError?.end_reason || 'unknown'
  const errorCount = streamError?.error_count ?? 0
  const softErrors =
    errorCount > 0 ? `${t('Soft Errors')}: ${errorCount}` : undefined
  const tpsLabel =
    props.tokensPerSecond != null
      ? `${Math.round(props.tokensPerSecond)} t/s`
      : '—'
  let streamLabel = props.isStream ? t('Stream') : t('Non-stream')
  if (props.isTask) {
    streamLabel = props.isSyncTask ? t('Sync') : t('Async')
  }

  return (
    <div
      className={cn(
        'flex shrink-0 flex-col items-start justify-center gap-0.5 text-xs leading-normal',
        props.compact && 'flex-row flex-wrap items-center gap-1.5',
        props.className
      )}
    >
      <span className='inline-flex max-w-full min-w-0 items-center gap-1'>
        <Badge
          variant={streamError ? 'destructive' : 'outline'}
          className={cn(
            'h-auto min-h-5 max-w-full min-w-0 px-1.5 text-start wrap-anywhere whitespace-normal',
            streamError && textColorMap.danger,
            !streamError &&
              (props.isStream && !props.isTask
                ? cn('border-info/30 bg-info/10', textColorMap.info)
                : 'text-muted-foreground')
          )}
        >
          {streamLabel}
        </Badge>
        {streamError && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger
                render={
                  <span
                    role='img'
                    aria-label={`${t('Stream Status')}: ${t('Error')}`}
                    aria-description={
                      softErrors ? `${endReason}. ${softErrors}` : endReason
                    }
                    tabIndex={0}
                    className='text-destructive-emphasis focus-visible:outline-ring inline-flex shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2'
                  >
                    <CircleAlert className='size-3' aria-hidden />
                  </span>
                }
              />
              <TooltipContent>
                <div className='space-y-0.5 text-xs'>
                  <p>
                    {t('Stream Status')}: {t('Error')}
                  </p>
                  <p>{endReason}</p>
                  {softErrors && <p>{softErrors}</p>}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </span>
      {(!props.compact ||
        (props.isStream && props.tokensPerSecond != null)) && (
        <span
          className={cn(
            'tabular-nums',
            props.tokensPerSecond == null
              ? 'text-muted-foreground'
              : 'text-foreground text-sm leading-tight font-medium'
          )}
        >
          {tpsLabel}
        </span>
      )}
    </div>
  )
}
