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
import { Link } from '@tanstack/react-router'
import { ArrowRight, ShieldCheck, TrendingDown } from 'lucide-react'
import { useId, useMemo, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { getUserQuotaDates } from '@/features/dashboard/api'
import { useSummaryCardsConfig } from '@/features/dashboard/hooks/use-dashboard-config'
import { CHART_VALUE_CLASSES } from '@/features/dashboard/lib/chart-colors'
import { useStatus } from '@/hooks/use-status'
import { getCurrencyLabel, isCurrencyDisplayEnabled } from '@/lib/currency'
import { formatNumber, formatQuota } from '@/lib/format'
import { requireServerSuccess } from '@/lib/server-error-message'
import { computeTimeRange } from '@/lib/time'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

import { ModelUsageComparison } from '../models/model-usage-comparison'
import { StatCard } from '../ui/stat-card'
import { HourlyActivity } from './hourly-activity'
import { summarizeHourlyActivity } from './hourly-activity-data'

function getRunwayDays(
  remainQuota: number,
  recentUsage: number
): number | null {
  if (remainQuota <= 0 || recentUsage <= 0) return null
  const days = remainQuota / recentUsage
  if (!Number.isFinite(days)) return null
  return days
}

type HealthLevel = 'healthy' | 'caution' | 'critical'

function getHealthLevel(remainQuota: number, recentUsage: number): HealthLevel {
  if (remainQuota <= 0) return 'critical'
  const days = getRunwayDays(remainQuota, recentUsage)
  if (days !== null && days < 3) return 'caution'
  return 'healthy'
}

const HEALTH_CONFIG: Record<
  HealthLevel,
  { dotClass: string; labelKey: string }
> = {
  healthy: {
    dotClass: 'bg-success',
    labelKey: 'Healthy',
  },
  caution: {
    dotClass: 'bg-warning',
    labelKey: 'Low balance',
  },
  critical: {
    dotClass: 'bg-destructive',
    labelKey: 'Balance depleted',
  },
}

export function SummaryCards() {
  const { t } = useTranslation()
  const headingId = useId()
  const user = useAuthStore((state) => state.auth.user)
  const { status, loading } = useStatus()

  const summaryTimeRange = useMemo(() => computeTimeRange(1), [])
  const remainQuota = Number(user?.quota ?? 0)
  const usedQuota = Number(user?.used_quota ?? 0)
  const requestCount = Number(user?.request_count ?? 0)

  const usageTrendQuery = useQuery({
    queryKey: [
      'dashboard',
      'overview',
      'summary-sparklines',
      summaryTimeRange.start_timestamp,
      summaryTimeRange.end_timestamp,
    ],
    queryFn: async () =>
      requireServerSuccess(
        await getUserQuotaDates({
          start_timestamp: summaryTimeRange.start_timestamp,
          end_timestamp: summaryTimeRange.end_timestamp,
          default_time: 'hour',
        })
      ),
    staleTime: 60 * 1000,
  })

  const summaryValues = useMemo(() => {
    return {
      usedDisplay: formatQuota(usedQuota),
      requestCountDisplay: formatNumber(requestCount),
    }
  }, [requestCount, usedQuota])

  const currencyEnabledFromStore = isCurrencyDisplayEnabled()
  const statusCurrencyFlag =
    typeof status?.display_in_currency === 'boolean'
      ? Boolean(status.display_in_currency)
      : undefined
  const currencyEnabled =
    statusCurrencyFlag !== undefined
      ? statusCurrencyFlag
      : currencyEnabledFromStore
  const currencyLabel = currencyEnabled ? getCurrencyLabel() : 'Tokens'

  const rows = usageTrendQuery.data?.data
  const activity = useMemo(() => summarizeHourlyActivity(rows), [rows])
  const recentUsage = activity.quota

  const healthLevel = getHealthLevel(remainQuota, recentUsage)
  const healthCfg = HEALTH_CONFIG[healthLevel]
  const runwayDays = getRunwayDays(remainQuota, recentUsage)

  const balanceDisplay = formatQuota(remainQuota)
  let runwayDisplay: string
  if (runwayDays !== null) {
    if (runwayDays < 1) {
      runwayDisplay = t('Less than 1 day left')
    } else if (runwayDays > 999) {
      runwayDisplay = `999+ ${t('days')}`
    } else {
      runwayDisplay = `~${formatNumber(Math.floor(runwayDays))} ${t('days')}`
    }
  } else if (remainQuota <= 0) {
    runwayDisplay = t('Balance depleted')
  } else {
    runwayDisplay = t('No recent usage')
  }

  const items = useSummaryCardsConfig({
    ...summaryValues,
    currencyEnabled,
    currencyLabel,
  })

  return (
    <section
      aria-labelledby={headingId}
      className='border-border bg-card text-card-foreground @container/summary overflow-hidden rounded-xl border'
    >
      <div className='grid min-w-0 @4xl/summary:grid-cols-[minmax(0,2.6fr)_minmax(16rem,1fr)]'>
        <HourlyActivity
          activity={activity}
          periodStart={summaryTimeRange.start_timestamp}
          periodEnd={summaryTimeRange.end_timestamp}
          headingId={headingId}
          loading={loading || usageTrendQuery.isPending}
          unavailable={usageTrendQuery.isError && !usageTrendQuery.data}
        />
        <aside className='border-border @container grid min-w-0 content-start border-t @4xl/summary:border-s @4xl/summary:border-t-0'>
          <div className='text-foreground grid min-w-0 gap-3 px-3 py-4 sm:px-4'>
            <div className='flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1'>
              <span className='text-sm font-medium'>
                {t('Credit remaining')}
              </span>
              <span className='text-muted-foreground inline-flex min-w-0 items-center gap-1.5 text-xs font-medium'>
                <span
                  className={cn(
                    'size-1.5 shrink-0 rounded-full',
                    healthCfg.dotClass
                  )}
                  aria-hidden='true'
                />
                {t(healthCfg.labelKey)}
              </span>
            </div>

            <div
              className={cn(
                'max-w-full text-[length:clamp(1rem,var(--balance-font-size),2.75rem)] leading-none font-semibold tracking-tight wrap-anywhere tabular-nums',
                CHART_VALUE_CLASSES['chart-3']
              )}
              // Size against the card, not the viewport. Keep the complete value;
              // exceptionally long currency labels can wrap at the readable minimum.
              style={
                {
                  '--balance-font-size': `${155 / balanceDisplay.length}cqi`,
                } as CSSProperties
              }
            >
              {balanceDisplay}
            </div>

            <div className='flex min-w-0 flex-wrap items-center justify-between gap-2'>
              <dl className='grid min-w-0 gap-0.5 text-sm'>
                <dt className='text-muted-foreground flex items-center gap-1.5'>
                  {runwayDays !== null && runwayDays < 3 ? (
                    <TrendingDown
                      className='size-3.5 shrink-0'
                      aria-hidden='true'
                    />
                  ) : (
                    <ShieldCheck
                      className='size-3.5 shrink-0'
                      aria-hidden='true'
                    />
                  )}
                  {t('Runway')}
                </dt>
                <dd className='min-w-0 font-medium wrap-anywhere tabular-nums'>
                  {runwayDisplay}
                </dd>
              </dl>
              <Button
                variant='outline'
                size='sm'
                className='h-auto min-h-8 px-2.5 py-1 whitespace-normal'
                render={<Link to='/wallet' />}
              >
                {t('Wallet')}
                <ArrowRight data-icon='inline-end' />
              </Button>
            </div>
          </div>
          {rows && rows.length > 0 && (
            <ModelUsageComparison
              data={rows}
              overview
              className='border-border border-t'
            />
          )}
        </aside>
      </div>
      <div className='border-border divide-border grid min-w-0 grid-cols-2 divide-x border-t'>
        {items.map((item) => (
          <div key={item.key} className='min-w-0 px-3 py-3 sm:px-6'>
            <StatCard
              title={item.title}
              value={item.value}
              description={item.description}
              icon={item.icon}
              tone={item.tone}
              loading={loading}
              compactMobile
            />
          </div>
        ))}
      </div>
    </section>
  )
}
