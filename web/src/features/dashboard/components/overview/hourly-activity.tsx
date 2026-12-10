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
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  CHART_VALUE_CLASSES,
  DASHBOARD_METRIC_TONES,
} from '@/features/dashboard/lib/chart-colors'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber, formatQuota } from '@/lib/format'
import { cn } from '@/lib/utils'

import {
  SECONDS_PER_HOUR,
  type summarizeHourlyActivity,
} from './hourly-activity-data'
import { HourlyActivityPlot } from './hourly-activity-plot'

interface HourlyActivityProps {
  activity: ReturnType<typeof summarizeHourlyActivity>
  periodStart: number
  periodEnd: number
  headingId: string
  loading: boolean
  unavailable: boolean
}

export function HourlyActivity(props: HourlyActivityProps) {
  const { t, i18n } = useTranslation()
  const [selectedHour, setSelectedHour] = useState<number | null>(null)
  const readoutId = useId()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const dateTime = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZoneName: 'shortOffset',
  })
  const formatRange = (start: number, end: number) => {
    const from = new Date(start * 1_000)
    const to = new Date(end * 1_000)
    // Keep both offsets visible when an hour crosses a clock change.
    if (from.getTimezoneOffset() !== to.getTimezoneOffset()) {
      return `${dateTime.format(from)} – ${dateTime.format(to)}`
    }
    return dateTime.formatRange(from, to)
  }
  const formatHour = (start: number) =>
    formatRange(start, start + SECONDS_PER_HOUR)

  const hours = props.activity.hours
  const selectedIndex = hours.findIndex((hour) => hour.start === selectedHour)
  const selected = hours[selectedIndex]
  const previous = selected ? hours[selectedIndex - 1] : hours.at(-1)
  const next = hours[selectedIndex + 1]
  const current = selected ?? props.activity
  const hasHours = !props.loading && hours.length > 0
  const totalLabel = t('24-hour total')
  const requestsDisplay = props.unavailable
    ? '--'
    : formatNumber(current.requests, locale)
  const quotaDisplay = props.unavailable ? '--' : formatQuota(current.quota)

  return (
    <div
      role='group'
      aria-labelledby={props.headingId}
      aria-busy={props.loading}
      className='bg-card flex min-w-0 flex-col gap-3 px-3 py-4 sm:gap-4 sm:px-6 sm:py-5'
    >
      <header className='flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-2'>
        <h3
          id={props.headingId}
          className='min-w-0 text-xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-2xl'
        >
          {t('24-hour activity')}
        </h3>
        {hasHours && (
          <Button
            type='button'
            size='sm'
            variant={selected ? 'outline' : 'secondary'}
            aria-pressed={!selected}
            aria-controls={readoutId}
            onClick={() => setSelectedHour(null)}
            className='h-auto min-h-8 max-w-full px-2.5 py-1 wrap-anywhere whitespace-normal'
          >
            {totalLabel}
          </Button>
        )}
      </header>

      <div className='border-border flex min-w-0 flex-wrap items-end justify-between gap-3 border-b pb-3'>
        <div
          id={readoutId}
          role='status'
          aria-atomic='true'
          className='grid min-w-0 flex-[1_1_15rem] gap-2.5'
        >
          <p className='text-foreground min-w-0 text-sm leading-normal wrap-anywhere tabular-nums'>
            {selected && hasHours ? (
              formatHour(selected.start)
            ) : (
              <>
                {hasHours && <span className='sr-only'>{totalLabel} </span>}
                {formatRange(props.periodStart, props.periodEnd)}
              </>
            )}
          </p>
          <dl className='grid min-w-0 grid-cols-2 gap-3 sm:gap-6'>
            <div className='grid min-w-0 gap-1'>
              <dt className='text-foreground text-sm font-medium wrap-anywhere'>
                {t('Requests')}
              </dt>
              <dd
                className={cn(
                  'text-2xl leading-none font-semibold tracking-tight wrap-anywhere tabular-nums sm:text-4xl',
                  !props.unavailable &&
                    CHART_VALUE_CLASSES[DASHBOARD_METRIC_TONES.requests]
                )}
              >
                {props.loading ? (
                  <Skeleton className='h-6 w-16 max-w-full sm:h-9' />
                ) : (
                  requestsDisplay
                )}
              </dd>
            </div>
            <div className='border-border grid min-w-0 gap-1 border-s ps-3 sm:ps-6'>
              <dt className='text-foreground text-sm font-medium wrap-anywhere'>
                {t('Usage')}
              </dt>
              <dd
                className={cn(
                  'text-2xl leading-none font-semibold tracking-tight wrap-anywhere tabular-nums sm:text-4xl',
                  !props.unavailable &&
                    CHART_VALUE_CLASSES[DASHBOARD_METRIC_TONES.quota]
                )}
              >
                {props.loading ? (
                  <Skeleton className='h-6 w-16 max-w-full sm:h-9' />
                ) : (
                  quotaDisplay
                )}
              </dd>
            </div>
          </dl>
        </div>

        {hasHours && (
          <div
            role='group'
            aria-label={t('Recorded hours')}
            className='ms-auto flex shrink-0 gap-1'
          >
            <Button
              type='button'
              variant='outline'
              size='icon-lg'
              aria-label={t('Previous')}
              aria-disabled={!previous || undefined}
              aria-controls={readoutId}
              onClick={() => {
                if (previous) setSelectedHour(previous.start)
              }}
              className='aria-disabled:opacity-45'
            >
              <ChevronLeft className='rtl:rotate-180' aria-hidden='true' />
            </Button>
            <Button
              type='button'
              variant='outline'
              size='icon-lg'
              aria-label={t('Next')}
              aria-disabled={!next || undefined}
              aria-controls={readoutId}
              onClick={() => {
                if (next) setSelectedHour(next.start)
              }}
              className='aria-disabled:opacity-45'
            >
              <ChevronRight className='rtl:rotate-180' aria-hidden='true' />
            </Button>
          </div>
        )}
      </div>

      {props.loading && <Skeleton className='h-32 w-full sm:h-36' />}
      {!props.loading && !hasHours && (
        <p className='text-muted-foreground py-3 text-sm'>
          {t('No data available')}
        </p>
      )}
      {hasHours && (
        <HourlyActivityPlot
          hours={hours}
          selectedHour={selected?.start ?? null}
          onSelect={setSelectedHour}
          periodStart={props.periodStart}
          periodEnd={props.periodEnd}
          formatHour={formatHour}
        />
      )}
    </div>
  )
}
