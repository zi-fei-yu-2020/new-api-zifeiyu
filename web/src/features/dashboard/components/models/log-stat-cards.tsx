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
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { getUserQuotaDates } from '@/features/dashboard/api'
import { useModelStatCardsConfig } from '@/features/dashboard/hooks/use-dashboard-config'
import { CHART_VALUE_CLASSES } from '@/features/dashboard/lib/chart-colors'
import {
  buildQueryParams,
  calculateDashboardStats,
  getDefaultDays,
} from '@/features/dashboard/lib'
import type {
  QuotaDataItem,
  DashboardFilters,
} from '@/features/dashboard/types'
import { toIntlLocale } from '@/i18n/languages'
import { formatCompactNumber, formatNumber, formatQuota } from '@/lib/format'
import { computeTimeRange } from '@/lib/time'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

interface LogStatCardsProps {
  filters?: DashboardFilters
  onDataUpdate?: (data: QuotaDataItem[], loading: boolean) => void
}

const MAX_INLINE_STAT_CHARS = 7

function formatStatNumber(value: number, locale: Intl.LocalesArgument) {
  const fullValue = formatNumber(value, locale)
  const displayValue =
    fullValue.length > MAX_INLINE_STAT_CHARS
      ? formatCompactNumber(value, locale)
      : fullValue

  return {
    displayValue,
    fullValue,
  }
}

export function LogStatCards(props: LogStatCardsProps) {
  const { i18n } = useTranslation()
  const statCardsConfig = useModelStatCardsConfig()
  const user = useAuthStore((state) => state.auth.user)
  const isAdmin = !!(user?.role && user.role >= 10)
  const [stats, setStats] = useState<ReturnType<
    typeof calculateDashboardStats
  > | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const [timeRangeMinutes, setTimeRangeMinutes] = useState(0)

  const { filters, onDataUpdate } = props

  useEffect(() => {
    const abortController = new AbortController()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true)

    setError(false)
    onDataUpdate?.([], true)

    const timeRange = computeTimeRange(
      getDefaultDays(filters?.time_granularity),
      filters?.start_timestamp,
      filters?.end_timestamp
    )
    const timeDiff = (timeRange.end_timestamp - timeRange.start_timestamp) / 60
    setTimeRangeMinutes(timeDiff)

    void getUserQuotaDates(buildQueryParams(timeRange, filters), isAdmin)
      .then((res) => {
        if (abortController.signal.aborted) return
        const data = res?.data || []
        setStats(calculateDashboardStats(data))
        onDataUpdate?.(data, false)
      })
      .catch(() => {
        if (abortController.signal.aborted) return
        setStats(null)
        setError(true)
        onDataUpdate?.([], false)
      })
      .finally(() => {
        if (!abortController.signal.aborted) {
          setLoading(false)
        }
      })

    return () => {
      abortController.abort()
    }
  }, [filters, isAdmin, onDataUpdate])

  const adaptedStats = {
    rpm: stats?.totalCount ?? 0,
    quota: stats?.totalQuota ?? 0,
    tpm: stats?.totalTokens ?? 0,
    cacheRead: stats?.totalCacheReadTokens ?? 0,
    cacheCreation: stats?.totalCacheCreationTokens ?? 0,
  }

  const items = statCardsConfig.map((config) => {
    const rawValue = config.getValue(adaptedStats, timeRangeMinutes)
    const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
    const formatted =
      config.key === 'quota'
        ? {
            displayValue: formatQuota(rawValue),
            fullValue: formatQuota(rawValue),
          }
        : formatStatNumber(rawValue, locale)

    return {
      key: config.key,
      title: config.title,
      value: formatted.displayValue,
      fullValue: formatted.fullValue,
      desc: config.description,
      icon: config.icon,
      tone: config.tone,
    }
  })

  return (
    <div className='border-border bg-card @container/stats overflow-hidden rounded-xl border'>
      <div className='grid min-w-0 grid-cols-12'>
        {items.map((it, idx) => {
          const Icon = it.icon
          const isTotal = idx < 3
          const valueClassName = cn(
            'leading-tight font-semibold tracking-tight wrap-anywhere tabular-nums',
            isTotal
              ? 'text-lg @lg/stats:text-3xl'
              : 'text-base @lg/stats:text-xl'
          )
          let valueContent
          if (loading) {
            valueContent = (
              <div className='flex min-w-0 flex-col gap-1.5'>
                <Skeleton
                  className={cn(
                    'w-16 max-w-full',
                    isTotal ? 'h-6 @lg/stats:h-9' : 'h-5 @lg/stats:h-6'
                  )}
                />
                <Skeleton className='hidden h-3 w-24 max-w-full @2xl/stats:block' />
              </div>
            )
          } else {
            valueContent = (
              <div className='grid min-w-0 gap-1'>
                <div
                  className={cn(
                    valueClassName,
                    error
                      ? 'text-muted-foreground'
                      : CHART_VALUE_CLASSES[it.tone]
                  )}
                  title={error ? undefined : it.fullValue}
                >
                  {error ? '--' : it.value}
                </div>
                <div className='text-muted-foreground hidden text-xs @2xl/stats:block'>
                  {it.desc}
                </div>
              </div>
            )
          }

          return (
            <div
              key={it.key}
              role='group'
              aria-label={it.title}
              aria-busy={loading}
              className={cn(
                'flex min-w-0 flex-col gap-2 px-3 sm:px-5',
                isTotal
                  ? 'col-span-4 py-3.5 @lg/stats:py-5'
                  : 'border-border bg-muted/30 col-span-6 border-t py-3 @lg/stats:col-span-3'
              )}
            >
              <div className='text-muted-foreground flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5'>
                <Icon className='size-3.5 shrink-0' aria-hidden='true' />
                <div
                  className='text-foreground min-w-0 text-sm leading-snug font-medium wrap-anywhere'
                  title={it.title}
                >
                  {it.title}
                </div>
              </div>

              {valueContent}
            </div>
          )
        })}
      </div>
      {/*<p className='text-muted-foreground border-t px-3 py-2 text-xs'>*/}
      {/*  {t(*/}
      {/*    'Cache usage is recorded only after the upgrade; historical data is not backfilled.'*/}
      {/*  )}*/}
      {/*</p>*/}
    </div>
  )
}
