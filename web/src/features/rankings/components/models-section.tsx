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
import { VChart } from '@visactor/react-vchart'
import { BarChart3, Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useDashboardChartTheme } from '@/features/dashboard/hooks/use-dashboard-chart-theme'
import { getDashboardChartColors } from '@/features/dashboard/lib/chart-colors'
import { VCHART_OPTION } from '@/lib/vchart'

import { formatTokens } from '../lib/format'
import type { ModelHistorySeries, ModelRanking, RankingPeriod } from '../types'
import { ModelLeaderboard } from './model-leaderboard'

const PERIOD_DESCRIPTIONS: Record<RankingPeriod, string> = {
  today: 'Hourly token usage by model across the last 24 hours',
  week: 'Weekly token usage by model across the past few weeks',
  month: 'Daily token usage by model across the past month',
  year: 'Weekly token usage by model across the past year',
}

const TOOLTIP_MAX_ROWS = 10

type ModelsSectionProps = {
  history: ModelHistorySeries
  rows: ModelRanking[]
  period: RankingPeriod
}

/**
 * Combined "Top Models" card: a stacked bar chart showing token usage by
 * model over time, paired below with a two-column LLM Leaderboard. The
 * chart anchors the eye while the leaderboard provides the detailed key.
 */
export function ModelsSection(props: ModelsSectionProps) {
  const { t } = useTranslation()
  const { chartTheme, palette, themeReady } = useDashboardChartTheme()
  const series = useMemo(() => {
    const domain = props.history.models.map((model) => model.name)
    const range = getDashboardChartColors(domain.length, palette)
    return {
      domain,
      range,
      colors: new Map(domain.map((name, index) => [name, range[index]])),
    }
  }, [palette, props.history.models])

  // Order points so the largest model appears at the bottom of every stack.
  const orderedPoints = useMemo(() => {
    const order = new Map(
      props.history.models.map((m, idx) => [m.name, idx] as const)
    )
    return [...props.history.points].sort((a, b) => {
      const tsCmp = a.ts.localeCompare(b.ts)
      if (tsCmp !== 0) return tsCmp
      return (order.get(a.model) ?? 999) - (order.get(b.model) ?? 999)
    })
  }, [props.history])

  const totalTokens = useMemo(
    () => props.rows.reduce((s, r) => s + r.total_tokens, 0),
    [props.rows]
  )

  const spec = useMemo(() => {
    if (orderedPoints.length === 0) return null
    return {
      type: 'bar' as const,
      data: [{ id: 'models-history', values: orderedPoints }],
      xField: 'label',
      yField: 'tokens',
      seriesField: 'model',
      stack: true,
      legends: { visible: false },
      color: { domain: series.domain, range: series.range },
      axes: [
        {
          orient: 'bottom',
          label: {
            style: { fontSize: 12 },
            autoHide: true,
            autoLimit: true,
          },
          tick: { visible: false },
        },
        {
          orient: 'left',
          label: {
            formatMethod: (val: number | string) => formatTokens(Number(val)),
            style: { fontSize: 12 },
          },
          grid: {
            visible: true,
            style: { lineDash: [3, 3] },
          },
        },
      ],
      tooltip: {
        mark: {
          content: [
            {
              key: (datum: Record<string, unknown>) =>
                String(datum?.model ?? ''),
              value: (datum: Record<string, unknown>) =>
                formatTokens(Number(datum?.tokens) || 0),
            },
          ],
        },
        dimension: {
          title: {
            value: (datum: Record<string, unknown>) =>
              String(datum?.label ?? ''),
          },
          content: [
            {
              key: (datum: Record<string, unknown>) =>
                String(datum?.model ?? ''),
              value: (datum: Record<string, unknown>) =>
                Number(datum?.tokens) || 0,
            },
          ],
          updateContent: (
            array: Array<{ key: string; value: string | number }>
          ) => {
            array.sort((a, b) => Number(b.value) - Number(a.value))
            const sum = array.reduce((s, x) => s + (Number(x.value) || 0), 0)
            const visible = array.slice(0, TOOLTIP_MAX_ROWS)
            const overflow = array.slice(TOOLTIP_MAX_ROWS)
            const result = visible.map((item) => ({
              key: item.key,
              value: formatTokens(Number(item.value) || 0),
            }))
            if (overflow.length > 0) {
              const otherSum = overflow.reduce(
                (s, item) => s + (Number(item.value) || 0),
                0
              )
              result.push({
                key: t('+{{count}} more', { count: overflow.length }),
                value: formatTokens(otherSum),
              })
            }
            result.unshift({ key: t('Total:'), value: formatTokens(sum) })
            return result
          },
        },
      },
      animationAppear: { duration: 500 },
    }
  }, [orderedPoints, series, t])

  return (
    <section className='border-border bg-card text-card-foreground min-w-0 overflow-hidden rounded-xl border'>
      {/* Chart block ----------------------------------------------------- */}
      <header className='border-border flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b px-3 py-4 sm:px-7 sm:py-5'>
        <div className='min-w-0'>
          <h2 className='text-foreground inline-flex items-center gap-2.5 text-xl font-semibold tracking-tight'>
            <BarChart3
              className='text-muted-foreground size-4 shrink-0'
              aria-hidden='true'
            />
            {t('Top Models')}
          </h2>
          <p className='text-muted-foreground mt-1 text-sm'>
            {t(PERIOD_DESCRIPTIONS[props.period])}
          </p>
        </div>
        <div className='flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-1 sm:justify-end'>
          <div className='text-foreground min-w-0 text-3xl leading-none font-semibold tracking-tight wrap-anywhere tabular-nums sm:text-4xl'>
            {formatTokens(totalTokens)}
          </div>
          <div className='text-muted-foreground text-xs font-medium'>
            {t('tokens')}
          </div>
        </div>
      </header>

      <div className='px-3 pt-4 pb-3 sm:px-6 sm:py-5'>
        <div className='h-60 min-w-0 sm:h-80'>
          {themeReady && spec ? (
            <VChart
              key={`models-history-${props.period}`}
              spec={{
                ...spec,
                theme: chartTheme,
                background: 'transparent',
              }}
              option={VCHART_OPTION}
            />
          ) : (
            <div className='text-muted-foreground flex h-full items-center justify-center text-xs'>
              {t('No history data available')}
            </div>
          )}
        </div>
      </div>

      {/* Leaderboard block ----------------------------------------------- */}
      <div className='border-border border-t'>
        <header className='bg-(--table-header) px-3 py-3 sm:px-7'>
          <h3 className='text-foreground inline-flex items-center gap-2.5 text-sm font-semibold'>
            <Trophy
              className='text-muted-foreground size-3.5'
              aria-hidden='true'
            />
            {t('LLM Leaderboard')}
          </h3>
          <p className='text-muted-foreground mt-0.5 text-xs'>
            {t('Compare the most popular models on the platform')}
          </p>
        </header>
        {props.rows.length === 0 ? (
          <div className='text-muted-foreground px-5 py-8 text-center text-sm'>
            {t('No models match the selected filters')}
          </div>
        ) : (
          <div className='px-3 pt-1 pb-3 sm:px-7'>
            <ModelLeaderboard rows={props.rows} colors={series.colors} />
          </div>
        )}
      </div>
    </section>
  )
}
