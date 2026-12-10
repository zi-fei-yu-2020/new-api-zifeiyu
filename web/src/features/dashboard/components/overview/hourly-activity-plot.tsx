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
import { useTranslation } from 'react-i18next'

import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  DASHBOARD_METRIC_TONES,
  type ChartTone,
} from '@/features/dashboard/lib/chart-colors'
import { toIntlLocale } from '@/i18n/languages'
import { formatCompactNumber, formatNumber, formatQuota } from '@/lib/format'
import { cn } from '@/lib/utils'

import { SECONDS_PER_HOUR, type ActivityHour } from './hourly-activity-data'

type PlotScale = { min: number; max: number }

const trackHeight = 'min-h-16 sm:min-h-[clamp(3.5rem,9dvh,5.5rem)]'

function ScaleLabel(props: {
  label: string
  scale: PlotScale
  formatValue: (value: number) => string
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col justify-between gap-0.5 pe-1.5 py-1.5 text-xs leading-tight wrap-anywhere sm:pe-3',
        trackHeight
      )}
    >
      <span className='text-foreground font-medium'>{props.label}</span>
      <span className='text-foreground font-semibold tabular-nums'>
        {props.formatValue(props.scale.max)}
      </span>
      {props.scale.min !== props.scale.max && (
        <span className='text-foreground tabular-nums'>
          {props.formatValue(props.scale.min)}
        </span>
      )}
    </div>
  )
}

function ActivityMark(props: {
  value: number
  scale: PlotScale
  tone: ChartTone
}) {
  const span = props.scale.max - props.scale.min || 1
  return (
    <span className='relative block min-w-0'>
      <span
        className='absolute inset-x-[15%] min-h-px rounded-xs sm:inset-x-[23%]'
        style={{
          backgroundColor: `var(--${props.tone})`,
          bottom: `${((Math.min(props.value, 0) - props.scale.min) / span) * 100}%`,
          height: `${(Math.abs(props.value) / span) * 100}%`,
        }}
      />
    </span>
  )
}

interface HourlyActivityPlotProps {
  hours: readonly ActivityHour[]
  periodStart: number
  periodEnd: number
  selectedHour: number | null
  formatHour: (start: number) => string
  onSelect: (start: number) => void
}

export function HourlyActivityPlot(props: HourlyActivityPlotProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const tickFormat = new Intl.DateTimeFormat(locale, {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const first = props.hours[0]
  const last = props.hours.at(-1)
  if (!first || !last) return null

  const axisStart = Math.min(
    first.start,
    Math.ceil(props.periodStart / SECONDS_PER_HOUR) * SECONDS_PER_HOUR
  )
  const axisEnd = Math.max(
    last.start,
    Math.floor(props.periodEnd / SECONDS_PER_HOUR) * SECONDS_PER_HOUR
  )
  const slotCount = (axisEnd - axisStart) / SECONDS_PER_HOUR + 1
  const requests = props.hours.map((hour) => hour.requests)
  const quotas = props.hours.map((hour) => hour.quota)
  const requestsScale = {
    min: Math.min(0, ...requests),
    max: Math.max(0, ...requests),
  }
  const quotaScale = {
    min: Math.min(0, ...quotas),
    max: Math.max(0, ...quotas),
  }

  return (
    <div className='grid min-w-0 flex-1 grid-cols-[minmax(3.25rem,0.23fr)_minmax(0,1fr)] grid-rows-[minmax(min-content,1fr)_auto] @2xl/summary:grid-cols-[6rem_minmax(0,1fr)]'>
      <div
        aria-hidden='true'
        className='divide-border grid min-w-0 grid-rows-2 divide-y'
      >
        <ScaleLabel
          label={t('Requests')}
          scale={requestsScale}
          formatValue={(n) => formatCompactNumber(n, locale)}
        />
        <ScaleLabel
          label={t('Usage')}
          scale={quotaScale}
          formatValue={formatQuota}
        />
      </div>
      <RadioGroup
        aria-label={t('Recorded hours')}
        value={props.selectedHour}
        onValueChange={(value) => {
          if (typeof value === 'number') {
            props.onSelect(value)
          }
        }}
        className='border-border relative isolate min-w-0 gap-0 border-s border-b bg-(--table-header)'
        style={{
          gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))`,
        }}
      >
        <div
          className='pointer-events-none col-span-full col-start-1 row-start-1 grid grid-rows-2'
          aria-hidden='true'
        >
          <div className={cn('border-border border-b', trackHeight)} />
          <div className={trackHeight} />
        </div>
        {props.hours.map((hour) => {
          const label = props.formatHour(hour.start)
          return (
            <RadioGroupItem
              key={hour.start}
              value={hour.start}
              aria-label={label}
              title={`${label}\n${t('Requests')} · ${formatNumber(hour.requests, locale)}\n${t('Usage')} · ${formatQuota(hour.quota)}`}
              className='hover:bg-accent/65 data-checked:bg-accent data-checked:border-primary/65 relative grid aspect-auto size-full min-w-0 cursor-pointer grid-rows-2 items-stretch justify-stretch rounded-none border-x border-y-0 border-transparent bg-transparent after:hidden focus-visible:z-10 focus-visible:-outline-offset-2'
              style={{
                gridColumn: (hour.start - axisStart) / SECONDS_PER_HOUR + 1,
                gridRow: 1,
              }}
              nativeButton
              render={(buttonProps) => (
                <button {...buttonProps} type='button'>
                  <ActivityMark
                    value={hour.requests}
                    scale={requestsScale}
                    tone={DASHBOARD_METRIC_TONES.requests}
                  />
                  <ActivityMark
                    value={hour.quota}
                    scale={quotaScale}
                    tone={DASHBOARD_METRIC_TONES.quota}
                  />
                </button>
              )}
            />
          )
        })}
      </RadioGroup>
      <div
        aria-hidden='true'
        className='text-foreground col-start-2 flex min-w-0 flex-wrap justify-between gap-x-1 pt-1.5 text-xs tabular-nums'
      >
        <span>{tickFormat.format(axisStart * 1_000)}</span>
        <span>{tickFormat.format((axisEnd + SECONDS_PER_HOUR) * 1_000)}</span>
      </div>
    </div>
  )
}
