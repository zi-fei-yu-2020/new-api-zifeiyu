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

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

import type { RankingPeriod } from '../types'

const PERIODS: { id: RankingPeriod; labelKey: string }[] = [
  { id: 'today', labelKey: 'Today' },
  { id: 'week', labelKey: 'Week' },
  { id: 'month', labelKey: 'Month' },
  { id: 'year', labelKey: 'Year' },
]

type RankingsHeroProps = {
  period: RankingPeriod
  onPeriodChange: (period: RankingPeriod) => void
}

/**
 * Hero strip for the rankings page. Intentionally minimal — title +
 * subtitle + period tabs only.
 */
export function RankingsHero(props: RankingsHeroProps) {
  const { t } = useTranslation()

  return (
    <section className='border-border flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:pb-5'>
      <div className='min-w-0'>
        <h1 className='text-foreground text-[clamp(2rem,4vw,3rem)] leading-tight font-semibold tracking-tight wrap-anywhere'>
          {t('Rankings')}
        </h1>
        <p className='text-muted-foreground mt-2 max-w-xl text-sm leading-relaxed text-pretty wrap-anywhere'>
          {t(
            'Discover the most-used models and rising vendors on the platform, updated from live usage data.'
          )}
        </p>
      </div>

      <Tabs
        value={props.period}
        onValueChange={(value) => {
          const period = PERIODS.find((option) => option.id === value)
          if (period) props.onPeriodChange(period.id)
        }}
        className='w-full min-w-0 sm:w-auto sm:max-w-[48%] sm:shrink-0'
      >
        <TabsList
          variant='line'
          aria-label={t('Period')}
          className='grid h-auto w-full min-w-0 grid-cols-4 items-stretch gap-1 border-0'
        >
          {PERIODS.map((period) => (
            <TabsTrigger
              key={period.id}
              value={period.id}
              className='data-active:text-primary h-auto min-h-11 min-w-0 px-1.5 py-2 text-center text-xs leading-snug wrap-anywhere whitespace-normal sm:min-h-9 sm:px-3 sm:text-sm'
            >
              {t(period.labelKey)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </section>
  )
}
