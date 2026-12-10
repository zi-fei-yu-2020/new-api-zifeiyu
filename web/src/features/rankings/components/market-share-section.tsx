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
import { PieChart } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useDashboardChartTheme } from '@/features/dashboard/hooks/use-dashboard-chart-theme'
import { getDashboardChartColors } from '@/features/dashboard/lib/chart-colors'
import { VCHART_OPTION } from '@/lib/vchart'

import { formatShare, formatTokens } from '../lib/format'
import type { RankingPeriod, VendorRanking, VendorShareSeries } from '../types'
import { VendorLink } from './entity-links'

const PERIOD_DESCRIPTIONS: Record<RankingPeriod, string> = {
  today: 'Token share by model author across the last 24 hours',
  week: 'Token share by model author across the past few weeks',
  month: 'Token share by model author across the past month',
  year: 'Token share by model author across the past year',
}

const VENDOR_COLOR_ORDER = [
  'OpenAI',
  'Anthropic',
  'Google',
  'DeepSeek',
  'Alibaba',
  'xAI',
  'Meta',
  'Moonshot',
  'Zhipu',
  'Mistral',
  'ByteDance',
  'Tencent',
  'MiniMax',
  'Cohere',
  'Baidu',
]

function buildVendorColourMap(
  names: ReadonlySet<string>,
  palette: readonly string[] | undefined,
  mutedColor: string | undefined
): Record<string, string> {
  const colors = getDashboardChartColors(VENDOR_COLOR_ORDER.length, palette)
  const slots = new Map(VENDOR_COLOR_ORDER.map((name, index) => [name, index]))
  const available = colors.filter(
    (_, index) => !names.has(VENDOR_COLOR_ORDER[index])
  )
  const fallback = available.length ? available : colors
  let fallbackIndex = 0

  return Object.fromEntries(
    [...names].map((name) => {
      if (name === 'Others' && mutedColor) return [name, mutedColor]
      const slot = slots.get(name)
      if (slot !== undefined) return [name, colors[slot]]
      const color = fallback[fallbackIndex % fallback.length]
      fallbackIndex += 1
      return [name, color]
    })
  )
}

const MAX_VENDORS_IN_LIST = 12

type MarketShareSectionProps = {
  history: VendorShareSeries
  rows: VendorRanking[]
  period: RankingPeriod
}

/**
 * Combined "Market Share" card: a 100%-stacked bar chart showing each
 * vendor's slice of total token volume, paired below with a two-column
 * vendor list.
 */
export function MarketShareSection(props: MarketShareSectionProps) {
  const { t } = useTranslation()
  const { chartTheme, palette, mutedColor, themeReady } =
    useDashboardChartTheme()

  const colourMap = useMemo(
    () =>
      buildVendorColourMap(
        new Set([
          ...props.history.vendors.map((vendor) => vendor.name),
          ...props.rows.map((row) => row.vendor),
        ]),
        palette,
        mutedColor
      ),
    [mutedColor, palette, props.history.vendors, props.rows]
  )

  const orderedPoints = useMemo(() => {
    const order = new Map(
      props.history.vendors.map((v, idx) => [v.name, idx] as const)
    )
    return [...props.history.points].sort((a, b) => {
      const tsCmp = a.ts.localeCompare(b.ts)
      if (tsCmp !== 0) return tsCmp
      return (order.get(a.vendor) ?? 999) - (order.get(b.vendor) ?? 999)
    })
  }, [props.history])

  const spec = useMemo(() => {
    if (orderedPoints.length === 0) return null
    return {
      type: 'bar' as const,
      data: [{ id: 'vendor-share', values: orderedPoints }],
      xField: 'label',
      yField: 'share',
      seriesField: 'vendor',
      stack: true,
      paddingInner: 0.12,
      legends: { visible: false },
      color: { specified: colourMap },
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
          min: 0,
          max: 1,
          label: {
            formatMethod: (val: number | string) =>
              `${Math.round(Number(val) * 100)}%`,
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
                String(datum?.vendor ?? ''),
              value: (datum: Record<string, unknown>) =>
                `${(Number(datum?.share) * 100).toFixed(1)}% · ${formatTokens(Number(datum?.tokens) || 0)}`,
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
                String(datum?.vendor ?? ''),
              value: (datum: Record<string, unknown>) =>
                Number(datum?.share) || 0,
            },
          ],
          updateContent: (
            array: Array<{ key: string; value: string | number }>
          ) => {
            return array
              .filter((item) => Number(item.value) > 0.001)
              .sort((a, b) => Number(b.value) - Number(a.value))
              .map((item) => ({
                key: item.key,
                value: `${(Number(item.value) * 100).toFixed(1)}%`,
              }))
          },
        },
      },
      animationAppear: { duration: 500 },
    }
  }, [colourMap, orderedPoints])

  const visible = props.rows.slice(0, MAX_VENDORS_IN_LIST)
  const half = Math.ceil(visible.length / 2)
  const left = visible.slice(0, half)
  const right = visible.slice(half)

  return (
    <section className='border-border bg-card text-card-foreground @container min-w-0 overflow-hidden rounded-xl border'>
      {/* Chart block ----------------------------------------------------- */}
      <header className='border-border border-b px-3 py-4 sm:px-6'>
        <h2 className='text-foreground inline-flex items-center gap-2 text-lg font-semibold tracking-tight'>
          <PieChart
            className='text-muted-foreground size-4 shrink-0'
            aria-hidden='true'
          />
          {t('Market Share')}
        </h2>
        <p className='text-muted-foreground mt-1 text-sm'>
          {t(PERIOD_DESCRIPTIONS[props.period])}
        </p>
      </header>

      <div className='px-3 py-3 sm:px-5 sm:py-4'>
        <div className='h-56 min-w-0 sm:h-64'>
          {themeReady && spec ? (
            <VChart
              key={`vendor-share-${props.period}`}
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

      {/* Vendor list block ----------------------------------------------- */}
      <div className='border-border border-t'>
        <header className='bg-(--table-header) px-3 py-3 sm:px-6'>
          <h3 className='text-foreground text-sm font-semibold'>
            {t('By model author')}
          </h3>
          <p className='text-muted-foreground mt-0.5 text-xs'>
            {t('Vendors ranked by aggregated token volume')}
          </p>
        </header>
        {visible.length === 0 ? (
          <div className='text-muted-foreground px-5 py-8 text-center text-sm'>
            {t('No vendor data available')}
          </div>
        ) : (
          <div className='grid grid-cols-1 gap-x-6 px-3 pt-1 pb-3 sm:px-6 @xl:grid-cols-2'>
            <VendorList rows={left} colourMap={colourMap} />
            {right.length > 0 && (
              <VendorList rows={right} colourMap={colourMap} />
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function VendorList(props: {
  rows: VendorRanking[]
  colourMap: Record<string, string>
}) {
  return (
    <ul className='divide-border/70 divide-y'>
      {props.rows.map((vendor) => {
        const color = props.colourMap[vendor.vendor]
        return (
          <li
            key={vendor.vendor}
            className='grid grid-cols-[1.25rem_0.5rem_minmax(0,1fr)_auto] items-center gap-2 py-2.5 sm:gap-3'
          >
            <span className='text-muted-foreground w-5 shrink-0 text-end text-xs tabular-nums'>
              {vendor.rank}.
            </span>
            <span
              aria-hidden
              className='size-2 rounded-sm'
              style={{ backgroundColor: color }}
            />
            <VendorLink
              vendor={vendor.vendor}
              className='text-foreground min-w-0 text-sm font-medium wrap-anywhere'
            >
              {vendor.vendor}
            </VendorLink>
            <div className='grid justify-items-end gap-0.5 text-end'>
              <div className='text-foreground text-sm font-semibold tabular-nums'>
                {formatTokens(vendor.total_tokens)}
              </div>
              <div className='text-muted-foreground flex items-center gap-2 text-xs tabular-nums'>
                {Number.isFinite(vendor.share) && vendor.share > 0 && (
                  <span
                    className='bg-muted hidden h-1 w-8 overflow-hidden rounded-full sm:block'
                    aria-hidden='true'
                  >
                    <span
                      className='block h-full rounded-full'
                      style={{
                        backgroundColor: color,
                        width: `${Math.min(vendor.share, 1) * 100}%`,
                      }}
                    />
                  </span>
                )}
                {formatShare(vendor.share)}
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
