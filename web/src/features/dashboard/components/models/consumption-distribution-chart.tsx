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
import { AreaChart, BarChart3, WalletCards } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { useThemeCustomization } from '@/context/theme-customization-provider'
import {
  CONSUMPTION_DISTRIBUTION_CHART_OPTIONS,
  DEFAULT_TIME_GRANULARITY,
} from '@/features/dashboard/constants'
import { useDashboardChartTheme } from '@/features/dashboard/hooks/use-dashboard-chart-theme'
import { processChartData } from '@/features/dashboard/lib'
import {
  CHART_VALUE_CLASSES,
  DASHBOARD_METRIC_TONES,
} from '@/features/dashboard/lib/chart-colors'
import type {
  ConsumptionDistributionChartType,
  QuotaDataItem,
} from '@/features/dashboard/types'
import type { TimeGranularity } from '@/lib/time'
import { cn } from '@/lib/utils'
import { VCHART_OPTION } from '@/lib/vchart'

interface ConsumptionDistributionChartProps {
  data: QuotaDataItem[]
  loading?: boolean
  timeGranularity?: TimeGranularity
  defaultChartType?: ConsumptionDistributionChartType
}

const CHART_TYPE_ICONS: Record<
  ConsumptionDistributionChartType,
  typeof BarChart3
> = {
  bar: BarChart3,
  area: AreaChart,
}

export function ConsumptionDistributionChart(
  props: ConsumptionDistributionChartProps
) {
  const { t } = useTranslation()
  const { chartTheme, palette, themeReady } = useDashboardChartTheme({
    emphasizeAxisLabels: true,
  })
  const { customization } = useThemeCustomization()
  const [chartType, setChartType] = useState<ConsumptionDistributionChartType>(
    props.defaultChartType ?? 'bar'
  )
  const [appliedDefaultType, setAppliedDefaultType] = useState(
    props.defaultChartType
  )
  if (props.defaultChartType && props.defaultChartType !== appliedDefaultType) {
    setAppliedDefaultType(props.defaultChartType)
    setChartType(props.defaultChartType)
  }
  const timeGranularity = props.timeGranularity ?? DEFAULT_TIME_GRANULARITY

  const chartData = useMemo(
    () =>
      processChartData(
        props.loading ? [] : props.data,
        timeGranularity,
        t,
        undefined,
        palette
      ),
    [props.data, props.loading, timeGranularity, t, palette]
  )
  const spec = chartType === 'bar' ? chartData.spec_line : chartData.spec_area
  const specType = typeof spec?.type === 'string' ? spec.type : chartType
  const chartKey = [
    chartType,
    specType,
    props.loading ? 'loading' : 'ready',
    props.data.length,
    customization.preset,
  ].join('-')

  return (
    <div className='border-border bg-card min-w-0 overflow-hidden rounded-xl border'>
      <div className='border-border flex w-full min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-3 py-3 sm:px-5'>
        <div className='flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1'>
          <WalletCards
            className='text-muted-foreground size-4 shrink-0'
            aria-hidden='true'
          />
          <div className='text-foreground text-sm font-semibold'>
            {t('Quota Distribution')}
          </div>
          <span className='text-muted-foreground text-sm wrap-anywhere'>
            {t('Total:')}{' '}
            <span
              className={cn(
                'font-semibold tabular-nums',
                CHART_VALUE_CLASSES[DASHBOARD_METRIC_TONES.quota]
              )}
            >
              {chartData.totalQuotaDisplay}
            </span>
          </span>
        </div>

        <div className='border-border bg-muted/40 flex w-fit max-w-full flex-wrap gap-0.5 rounded-lg border p-0.5'>
          {CONSUMPTION_DISTRIBUTION_CHART_OPTIONS.map((item) => {
            const Icon = CHART_TYPE_ICONS[item.value]
            const isActive = chartType === item.value
            return (
              <Button
                key={item.value}
                type='button'
                variant='ghost'
                size='sm'
                aria-pressed={isActive}
                onClick={() => setChartType(item.value)}
                className={cn(
                  'h-auto min-h-8 max-w-full min-w-0 shrink-0 gap-1.5 px-2.5 py-1 text-xs leading-tight wrap-anywhere whitespace-normal focus-visible:ring-inset',
                  isActive
                    ? 'border-primary/70 bg-primary/10 text-accent-foreground font-semibold hover:bg-primary/10 hover:text-accent-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className='size-3.5' aria-hidden='true' />
                {t(item.labelKey)}
              </Button>
            )
          })}
        </div>
      </div>

      <div className='h-64 p-1.5 sm:h-72 sm:p-2'>
        {themeReady && spec && (
          <VChart
            key={chartKey}
            spec={{
              ...spec,
              theme: chartTheme,
              background: 'transparent',
            }}
            option={VCHART_OPTION}
          />
        )}
      </div>
    </div>
  )
}
