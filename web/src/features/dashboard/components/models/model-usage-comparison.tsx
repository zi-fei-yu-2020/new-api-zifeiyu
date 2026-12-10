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
import { useId, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { DASHBOARD_METRIC_TONES } from '@/features/dashboard/lib/chart-colors'
import type { FlowMetric, QuotaDataItem } from '@/features/dashboard/types'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber, formatQuota } from '@/lib/format'
import { cn } from '@/lib/utils'

import { UsageRanking } from '../ui/usage-ranking'

export function ModelUsageComparison(props: {
  data: readonly QuotaDataItem[]
  loading?: boolean
  overview?: boolean
  className?: string
}) {
  const { t, i18n } = useTranslation()
  const headingId = useId()
  const [metric, setMetric] = useState<FlowMetric>('requests')
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const heading = props.overview ? t('Requests (24h)') : t('Top Models')
  const metricLabels = {
    requests: t('Requests'),
    tokens: t('Tokens'),
    quota: t('Quota'),
  }
  const totals = useMemo(() => {
    const models = new Map<string, Record<FlowMetric, number>>()
    for (const row of props.data) {
      const label = row.model_name || ''
      const entry = models.get(label) ?? { requests: 0, tokens: 0, quota: 0 }
      entry.requests += Number(row.count) || 0
      entry.tokens += Number(row.token_used) || 0
      entry.quota += Number(row.quota) || 0
      models.set(label, entry)
    }
    return models
  }, [props.data])
  const ranked = useMemo(
    () =>
      Array.from(totals, ([label, counts]) => ({
        label,
        value: counts[metric],
      }))
        .filter((row) => Number.isFinite(row.value) && row.value !== 0)
        .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label)),
    [totals, metric]
  )
  const total = ranked.reduce((sum, row) => sum + row.value, 0)
  const hasShares =
    Number.isFinite(total) && total > 0 && ranked.every((row) => row.value >= 0)
  const formatValue = (value: number) =>
    metric === 'quota' ? formatQuota(value) : formatNumber(value, locale)
  const limit = props.overview ? 3 : 10
  const rows = ranked.slice(0, limit).map((row) => ({
    id: `model:${row.label}`,
    label: row.label || t('Unknown'),
    amount: formatValue(row.value),
    fraction: hasShares ? row.value / total : null,
  }))
  if (ranked.length > limit) {
    const remaining = ranked
      .slice(limit)
      .reduce((sum, row) => sum + row.value, 0)
    rows.push({
      id: 'other-models',
      label: t('Other'),
      amount: formatValue(remaining),
      fraction: hasShares ? remaining / total : null,
    })
  }

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={props.loading}
      className={cn('min-w-0', props.className)}
    >
      <header className='border-border flex min-w-0 flex-wrap items-center justify-between gap-2 border-b px-3 py-3 sm:px-4'>
        <h3
          id={headingId}
          className='text-foreground min-w-0 text-base font-semibold tracking-tight'
        >
          {heading}
        </h3>
        {!props.overview && (
          <ToggleGroup
            aria-label={heading}
            value={[metric]}
            onValueChange={([value]) => {
              if (
                value === 'requests' ||
                value === 'tokens' ||
                value === 'quota'
              ) {
                setMetric(value)
              }
            }}
            variant='outline'
            size='sm'
            spacing={1}
            className='max-w-full min-w-0 flex-wrap'
          >
            <ToggleGroupItem
              value='requests'
              className='h-auto min-h-8 max-w-full py-1 wrap-anywhere whitespace-normal'
            >
              {t('By requests')}
            </ToggleGroupItem>
            <ToggleGroupItem
              value='tokens'
              className='h-auto min-h-8 max-w-full py-1 wrap-anywhere whitespace-normal'
            >
              {t('By tokens')}
            </ToggleGroupItem>
            <ToggleGroupItem
              value='quota'
              className='h-auto min-h-8 max-w-full py-1 wrap-anywhere whitespace-normal'
            >
              {t('By quota')}
            </ToggleGroupItem>
          </ToggleGroup>
        )}
      </header>
      {props.loading && (
        <Skeleton aria-hidden='true' className='m-3 h-24 sm:m-4' />
      )}
      {!props.loading && rows.length === 0 && (
        <p className='text-muted-foreground px-3 py-5 text-xs sm:px-4'>
          {t('No data available')}
        </p>
      )}
      {!props.loading && rows.length > 0 && (
        <UsageRanking
          label={heading}
          entityLabel={t('Model')}
          metricLabel={metricLabels[metric]}
          rows={rows}
          totalDisplay={formatValue(total)}
          metricTone={DASHBOARD_METRIC_TONES[metric]}
          scrollable={rows.length > 6}
        />
      )}
    </section>
  )
}
