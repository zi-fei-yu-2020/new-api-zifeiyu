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
import type { LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import type { IconBadgeTone } from '@/components/ui/icon-badge'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

type StatCardTone = 'accent-1' | 'accent-2' | 'accent-3'
type StatCardSparklineVariant = 'bars' | 'line'
type StatCardDetailTone =
  | 'default'
  | 'muted'
  | 'success'
  | 'warning'
  | 'destructive'

export interface StatCardDetail {
  label: string
  value: string
  tone?: StatCardDetailTone
}

interface StatCardProps {
  title: string
  value: string | number
  description: string
  icon: LucideIcon
  sparkline?: number[]
  sparklineVariant?: StatCardSparklineVariant
  details?: StatCardDetail[]
  tone?: StatCardTone
  loading?: boolean
  error?: boolean
  action?: ReactNode
  iconTone?: IconBadgeTone
  prominent?: boolean
  compactMobile?: boolean
}

const TONE_CLASSES: Record<StatCardTone, string> = {
  'accent-1':
    'text-[color:color-mix(in_oklab,var(--overview-accent-1)_62%,var(--foreground))]',
  'accent-2':
    'text-[color:color-mix(in_oklab,var(--overview-accent-2)_62%,var(--foreground))]',
  'accent-3':
    'text-[color:color-mix(in_oklab,var(--overview-accent-3)_62%,var(--foreground))]',
}

const DETAIL_TONE_CLASSES: Record<StatCardDetailTone, string> = {
  default: 'text-foreground',
  muted: 'text-muted-foreground',
  success: 'text-foreground font-semibold',
  warning: 'text-muted-foreground font-semibold',
  destructive: 'text-foreground underline',
}

interface SparklineBucket {
  position: number
  height: number
}

function normalizeSparkline(values?: number[]): SparklineBucket[] {
  if (!values?.length) return []

  const sanitized = values.map((value) => Math.max(0, Number(value) || 0))
  const max = Math.max(...sanitized)
  if (max <= 0) {
    return sanitized.map((_, position) => ({ position, height: 0 }))
  }

  return sanitized.map((value, position) => ({
    position,
    height: Math.max(8, (value / max) * 100),
  }))
}

function buildLineSparkline(values?: number[]) {
  if (!values?.length) return null

  const sanitized = values.map((value) => Math.max(0, Number(value) || 0))
  const width = 160
  const height = 36
  const padding = 3
  const max = Math.max(...sanitized)
  const min = Math.min(...sanitized)
  const range = max - min

  const points = sanitized.map((value, index) => {
    const x =
      sanitized.length === 1
        ? width / 2
        : (index / (sanitized.length - 1)) * width
    let normalized = 0
    if (range > 0) {
      normalized = (value - min) / range
    } else if (max > 0) {
      normalized = 0.5
    }
    const y = height - padding - normalized * (height - padding * 2)

    return { x, y }
  })

  const linePath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ')
  const firstPoint = points.at(0)
  const lastPoint = points.at(-1)
  if (!firstPoint || !lastPoint) return null
  const areaPath = `${linePath} L ${lastPoint.x} ${height} L ${firstPoint.x} ${height} Z`

  return {
    areaPath,
    linePath,
  }
}

function LineSparkline(props: {
  values?: number[]
  tone: StatCardTone
  prominent?: boolean
}) {
  const rawGradientId = useId()
  const gradientId = `stat-card-line-${rawGradientId.replaceAll(':', '')}`
  const paths = buildLineSparkline(props.values)

  if (!paths) return null

  return (
    <div
      className={cn(
        'h-full overflow-hidden',
        props.prominent && 'border-border border-b pb-1',
        TONE_CLASSES[props.tone]
      )}
      aria-hidden='true'
    >
      <svg
        viewBox='0 0 160 36'
        preserveAspectRatio='none'
        className='size-full'
      >
        <defs>
          <linearGradient id={gradientId} x1='0' x2='0' y1='0' y2='1'>
            <stop
              offset='0%'
              stopColor='currentColor'
              stopOpacity={props.prominent ? 0.19 : 0.12}
            />
            <stop offset='100%' stopColor='currentColor' stopOpacity='0' />
          </linearGradient>
        </defs>
        {props.prominent && (
          <path
            d='M0 9H160M0 18H160M0 27H160'
            fill='none'
            stroke='var(--border)'
            strokeDasharray='3 4'
            vectorEffect='non-scaling-stroke'
          />
        )}
        <path d={paths.areaPath} fill={`url(#${gradientId})`} />
        <path
          d={paths.linePath}
          fill='none'
          stroke='currentColor'
          strokeLinecap='round'
          strokeLinejoin='round'
          strokeWidth={props.prominent ? 2.5 : 1.75}
          vectorEffect='non-scaling-stroke'
        />
      </svg>
    </div>
  )
}

function BarSparkline(props: { values?: number[]; tone: StatCardTone }) {
  const sparkline = normalizeSparkline(props.values)

  return (
    <div
      className={cn('flex h-8 items-end gap-1', TONE_CLASSES[props.tone])}
      aria-hidden='true'
    >
      {sparkline.map((bucket) => (
        <span
          key={bucket.position}
          className={cn(
            'flex-1 transition-colors',
            bucket.height <= 0 ? 'bg-muted' : 'bg-current'
          )}
          style={{ height: `${bucket.height}%` }}
        />
      ))}
    </div>
  )
}

function StatCardDetails(props: { details: StatCardDetail[] }) {
  return (
    <div className='grid grid-cols-2 gap-2'>
      {props.details.map((detail) => (
        <div
          key={detail.label}
          className='border-border bg-card rounded-md border px-2.5 py-2'
        >
          <div className='text-muted-foreground truncate text-[10px] leading-none font-semibold tracking-[0.12em] uppercase'>
            {detail.label}
          </div>
          <div
            className={cn(
              'mt-1.5 truncate text-xs font-semibold tabular-nums',
              DETAIL_TONE_CLASSES[detail.tone ?? 'default']
            )}
            title={detail.value}
          >
            {detail.value}
          </div>
        </div>
      ))}
    </div>
  )
}

export function StatCard(props: StatCardProps) {
  const { t } = useTranslation()
  const Icon = props.icon
  const tone = props.tone ?? 'accent-3'
  const sparklineVariant = props.sparklineVariant ?? 'bars'
  const plotHeight = props.prominent ? 'h-28 sm:h-40' : 'h-8'
  let valueContent: ReactNode
  if (props.loading) {
    valueContent = (
      <div className='flex min-w-0 flex-col gap-1.5'>
        <Skeleton className={props.prominent ? 'h-8 w-24' : 'h-5 w-16'} />
        <Skeleton
          className={cn(
            'h-3 w-24 max-w-full sm:w-32',
            props.compactMobile && 'hidden sm:block'
          )}
        />
      </div>
    )
  } else {
    valueContent = (
      <div className='flex min-w-0 flex-col gap-1'>
        <div
          className={cn(
            'text-foreground leading-tight font-semibold tracking-tight wrap-anywhere tabular-nums',
            props.prominent ? 'text-3xl sm:text-4xl' : 'text-lg sm:text-xl'
          )}
        >
          {props.error ? '--' : props.value}
        </div>
        <p
          className={cn(
            'line-clamp-1 text-[11px] leading-relaxed text-muted-foreground sm:text-xs',
            props.compactMobile && 'hidden sm:block'
          )}
        >
          {props.description}
        </p>
      </div>
    )
  }

  let visualization: ReactNode
  if (props.details?.length) {
    visualization = <StatCardDetails details={props.details} />
  } else if (props.prominent && props.loading) {
    visualization = <Skeleton className='h-full w-full' />
  } else if (props.prominent && !props.sparkline?.length) {
    visualization = (
      <div className='border-border text-muted-foreground grid h-full place-items-center border-b text-xs'>
        {t('No data available')}
      </div>
    )
  } else if (sparklineVariant === 'line') {
    visualization = (
      <LineSparkline
        values={props.sparkline}
        tone={tone}
        prominent={props.prominent}
      />
    )
  } else if (props.sparkline?.length) {
    visualization = <BarSparkline values={props.sparkline} tone={tone} />
  }

  return (
    <div
      role='group'
      aria-label={props.title}
      aria-busy={props.loading}
      className={cn(
        'flex min-w-0',
        props.prominent
          ? 'flex-col gap-4 sm:gap-6'
          : 'items-end justify-between gap-3 sm:gap-5'
      )}
    >
      <div className='flex min-w-0 flex-1 flex-col gap-2'>
        <div className='flex items-start justify-between gap-2'>
          <div className='text-muted-foreground flex min-w-0 items-center gap-2 text-sm font-medium'>
            <Icon className='size-3.5 shrink-0' aria-hidden='true' />
            <span className='min-w-0 leading-snug wrap-anywhere'>
              {props.title}
            </span>
          </div>
          {props.action && <div className='shrink-0'>{props.action}</div>}
        </div>
        {valueContent}
      </div>

      {visualization && (
        <div
          className={cn(
            !props.details?.length && plotHeight,
            !props.prominent && 'hidden w-1/3 max-w-32 shrink-0 sm:block'
          )}
        >
          {visualization}
        </div>
      )}
    </div>
  )
}
