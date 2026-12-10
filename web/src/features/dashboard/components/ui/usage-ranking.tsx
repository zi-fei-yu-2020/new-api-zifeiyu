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

import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  CHART_VALUE_CLASSES,
  type ChartTone,
} from '@/features/dashboard/lib/chart-colors'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

export function UsageShare(props: {
  fraction: number | null
  locale?: Intl.LocalesArgument
  color?: string
}) {
  const fraction = props.fraction
  if (
    fraction == null ||
    !Number.isFinite(fraction) ||
    fraction < 0 ||
    fraction > 1
  ) {
    return <span className='text-muted-foreground'>—</span>
  }

  const percent = fraction * 100
  return (
    <span className='grid min-w-0 justify-items-end gap-1 font-medium tabular-nums'>
      <span className='wrap-anywhere whitespace-normal'>
        {percent > 0 && percent < 0.01
          ? `<${formatNumber(0.01, props.locale)}`
          : formatNumber(percent, props.locale)}
        %
      </span>
      <span
        className='bg-muted block h-1 w-full max-w-24 overflow-hidden rounded-full'
        aria-hidden='true'
      >
        <span
          className='bg-muted-foreground block h-full rounded-full'
          style={{ width: `${percent}%`, backgroundColor: props.color }}
        />
      </span>
    </span>
  )
}

type UsageRankingProps = {
  label: string
  entityLabel: string
  metricLabel: string
  rows: readonly {
    id: string
    label: string
    amount: string
    fraction: number | null
    color?: string
  }[]
  totalDisplay: string
  metricTone?: ChartTone
  scrollable?: boolean
}

export function UsageRanking(props: UsageRankingProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const metricColor = props.metricTone && `var(--${props.metricTone})`

  return (
    <div
      role={props.scrollable ? 'region' : undefined}
      aria-label={props.scrollable ? props.label : undefined}
      tabIndex={props.scrollable ? 0 : undefined}
      className={cn(
        'min-w-0',
        props.scrollable &&
          'focus-visible:outline-ring max-h-[28rem] overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2'
      )}
    >
      <Table
        aria-label={props.label}
        withContainer={false}
        className='table-fixed'
      >
        <TableHeader className={cn(props.scrollable && 'sticky top-0 z-10')}>
          <TableRow>
            <TableHead
              scope='col'
              className='text-foreground w-1/2 px-3 wrap-anywhere whitespace-normal sm:px-4'
            >
              {props.entityLabel}
            </TableHead>
            <TableHead
              scope='col'
              className='text-foreground text-end wrap-anywhere whitespace-normal'
            >
              {props.metricLabel}
            </TableHead>
            <TableHead
              scope='col'
              className='text-foreground w-[23%] pe-3 text-end wrap-anywhere whitespace-normal sm:pe-4'
            >
              {t('Share')}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className='[&>tr]:h-auto'>
          {props.rows.map((row) => (
            <TableRow key={row.id}>
              <th
                scope='row'
                className='px-3 py-2.5 text-start font-medium wrap-anywhere sm:px-4'
              >
                <span className='flex min-w-0 items-baseline gap-1.5'>
                  {row.color && (
                    <span
                      className='size-2 shrink-0 rounded-sm'
                      style={{ backgroundColor: row.color }}
                      aria-hidden='true'
                    />
                  )}
                  <span className='min-w-0'>{row.label}</span>
                </span>
              </th>
              <TableCell className='text-end font-semibold wrap-anywhere whitespace-normal'>
                {row.amount}
              </TableCell>
              <TableCell className='pe-3 text-end sm:pe-4'>
                <UsageShare
                  fraction={row.fraction}
                  locale={locale}
                  color={row.color ?? metricColor}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter
          className={cn(props.scrollable && 'bg-muted sticky bottom-0 z-10')}
        >
          <TableRow>
            <th
              scope='row'
              className='px-3 py-2.5 text-start font-semibold sm:px-4'
            >
              {t('Total')}
            </th>
            <TableCell
              colSpan={2}
              className={cn(
                'pe-3 text-end font-semibold wrap-anywhere whitespace-normal sm:pe-4',
                props.metricTone && CHART_VALUE_CLASSES[props.metricTone]
              )}
            >
              {props.totalDisplay}
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  )
}
