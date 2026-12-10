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
import { VChart } from '@visactor/react-vchart'
import { useMemo, useCallback, useId } from 'react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getUserQuotaDataByUsers } from '@/features/dashboard/api'
import {
  TIME_GRANULARITY_OPTIONS,
  TIME_RANGE_PRESETS,
} from '@/features/dashboard/constants'
import { useDashboardChartTheme } from '@/features/dashboard/hooks/use-dashboard-chart-theme'
import { DASHBOARD_METRIC_TONES } from '@/features/dashboard/lib/chart-colors'
import {
  getDefaultDays,
  saveGranularity,
  processUserChartData,
} from '@/features/dashboard/lib'
import type { UserChartsFilters } from '@/features/dashboard/types'
import { requireServerSuccess } from '@/lib/server-error-message'
import { getRollingDateRange, type TimeGranularity } from '@/lib/time'
import { VCHART_OPTION } from '@/lib/vchart'

import { UsageRanking } from '../ui/usage-ranking'

const TOP_USER_LIMIT_OPTIONS = [5, 10, 20, 50]
const USER_CHART_TAB_CLASS_NAME =
  'min-w-0 max-w-full flex-none px-2.5 text-xs wrap-anywhere whitespace-normal data-active:border-primary/35 data-active:bg-accent data-active:text-accent-foreground data-active:hover:bg-accent data-active:hover:text-accent-foreground'

interface UserChartsProps {
  filters: UserChartsFilters
  onFiltersChange: (filters: UserChartsFilters) => void
}

export function UserCharts(props: UserChartsProps) {
  const { t } = useTranslation()
  const headingId = useId()
  const { chartTheme, palette, themeReady } = useDashboardChartTheme({
    emphasizeAxisLabels: true,
  })

  // The selection is owned by the dashboard parent so it persists across
  // sub-section switches; the rolling window is derived from the chosen range.
  const timeGranularity = props.filters.timeGranularity
  const selectedRange = props.filters.selectedRange
  const topUserLimit = props.filters.topUserLimit
  const onFiltersChange = props.onFiltersChange

  const timeRange = useMemo(() => {
    const { start, end } = getRollingDateRange(selectedRange)
    return {
      start_timestamp: Math.floor(start.getTime() / 1000),
      end_timestamp: Math.floor(end.getTime() / 1000),
    }
  }, [selectedRange])

  const handleRangeChange = useCallback(
    (days: number) => {
      onFiltersChange({ ...props.filters, selectedRange: days })
    },
    [onFiltersChange, props.filters]
  )

  const handleGranularityChange = useCallback(
    (g: TimeGranularity) => {
      saveGranularity(g)
      onFiltersChange({
        ...props.filters,
        timeGranularity: g,
        selectedRange: getDefaultDays(g),
      })
    },
    [onFiltersChange, props.filters]
  )

  const handleTopUserLimitChange = useCallback(
    (limit: number) => {
      onFiltersChange({ ...props.filters, topUserLimit: limit })
    },
    [onFiltersChange, props.filters]
  )

  const { data: userData, isLoading } = useQuery({
    queryKey: ['dashboard', 'user-quota', timeRange],
    queryFn: async () =>
      requireServerSuccess(await getUserQuotaDataByUsers(timeRange)),
    select: (res) => (res.success ? res.data : []),
    staleTime: 60_000,
  })

  const chartData = useMemo(
    () =>
      processUserChartData(
        isLoading ? [] : (userData ?? []),
        timeGranularity,
        t,
        topUserLimit,
        palette
      ),
    [userData, isLoading, timeGranularity, t, topUserLimit, palette]
  )
  const rankingTitle = t('User Consumption Ranking')
  const chartLoading = isLoading || !themeReady
  const hasRanking = chartData.ranking.rows.length > 0

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={isLoading}
      className='border-border bg-card @container/user-usage min-w-0 overflow-hidden rounded-xl border'
    >
      <div className='border-border flex min-w-0 flex-col gap-3 border-b px-3 py-4 sm:px-5'>
        <h3
          id={headingId}
          className='text-foreground text-lg font-semibold tracking-tight'
        >
          {t('User Consumption Trend')}
        </h3>
        <div className='flex min-w-0 flex-wrap items-end gap-x-4 gap-y-2'>
          <Tabs
            value={String(selectedRange)}
            onValueChange={(value) => handleRangeChange(Number(value))}
            className='max-w-full min-w-0'
          >
            <span className='text-muted-foreground text-xs font-medium'>
              {t('Time range')}
            </span>
            <TabsList
              aria-label={t('Time range')}
              className='max-w-full flex-wrap'
            >
              {TIME_RANGE_PRESETS.map((preset) => (
                <TabsTrigger
                  key={preset.days}
                  value={String(preset.days)}
                  className={USER_CHART_TAB_CLASS_NAME}
                >
                  {t(preset.label)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <Tabs
            value={timeGranularity}
            onValueChange={(value) =>
              handleGranularityChange(value as TimeGranularity)
            }
            className='max-w-full min-w-0'
          >
            <span className='text-muted-foreground text-xs font-medium'>
              {t('Time Granularity')}
            </span>
            <TabsList
              aria-label={t('Time Granularity')}
              className='max-w-full flex-wrap'
            >
              {TIME_GRANULARITY_OPTIONS.map((opt) => (
                <TabsTrigger
                  key={opt.value}
                  value={opt.value}
                  className={USER_CHART_TAB_CLASS_NAME}
                >
                  {t(opt.label)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <Tabs
            value={String(topUserLimit)}
            onValueChange={(value) => handleTopUserLimitChange(Number(value))}
            className='max-w-full min-w-0'
          >
            <span className='text-muted-foreground text-xs font-medium'>
              {t('Top Users')}
            </span>
            <TabsList
              aria-label={t('Top Users')}
              className='max-w-full flex-wrap'
            >
              {TOP_USER_LIMIT_OPTIONS.map((limit) => (
                <TabsTrigger
                  key={limit}
                  value={String(limit)}
                  className={USER_CHART_TAB_CLASS_NAME}
                >
                  {t('Top {{count}}', { count: limit })}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>

      <div className='grid min-w-0 @4xl/user-usage:grid-cols-[minmax(0,1.65fr)_minmax(18rem,1fr)]'>
        <div className='h-80 min-w-0 px-2 py-3 sm:h-[28rem] sm:px-4'>
          {chartLoading && <Skeleton className='h-full w-full' />}
          {!chartLoading && !hasRanking && (
            <p className='text-muted-foreground grid h-full place-items-center text-sm'>
              {t('No data available')}
            </p>
          )}
          {!chartLoading && hasRanking && (
            <VChart
              key={`user-trend-${topUserLimit}`}
              spec={{
                ...chartData.spec_user_trend,
                title: { visible: false },
                theme: chartTheme,
                background: 'transparent',
              }}
              option={VCHART_OPTION}
            />
          )}
        </div>
        <div className='border-border min-w-0 border-t @4xl/user-usage:border-s @4xl/user-usage:border-t-0'>
          <h4 className='text-foreground px-3 py-3 text-sm font-semibold sm:px-4'>
            {rankingTitle}
          </h4>
          {isLoading && <Skeleton className='m-3 h-28 sm:m-4' />}
          {!isLoading && !hasRanking && (
            <p className='text-muted-foreground px-3 pb-5 text-sm sm:px-4'>
              {t('No data available')}
            </p>
          )}
          {!isLoading && hasRanking && (
            <UsageRanking
              label={rankingTitle}
              entityLabel={t('User')}
              metricLabel={t('Quota')}
              rows={chartData.ranking.rows}
              totalDisplay={chartData.ranking.totalDisplay}
              metricTone={DASHBOARD_METRIC_TONES.quota}
              scrollable={chartData.ranking.rows.length > 8}
            />
          )}
        </div>
      </div>
    </section>
  )
}
