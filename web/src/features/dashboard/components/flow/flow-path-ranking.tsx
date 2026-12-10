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
import { ArrowRight } from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import type {
  DashboardFlowLink,
  FlowLinkSelection,
} from '@/features/dashboard/types'
import { toIntlLocale } from '@/i18n/languages'
import { cn } from '@/lib/utils'

import { UsageShare } from '../ui/usage-ranking'

export function FlowPathRanking(props: {
  paths: readonly DashboardFlowLink[]
  metricLabel: string
  sourceLabel: string
  targetLabel: string
  activeLink?: FlowLinkSelection
  formatValue: (value: number) => string
  onSelect: (value: FlowLinkSelection) => void
}) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const headingId = useId()

  return (
    <section
      aria-labelledby={headingId}
      className='border-border min-w-0 border-t @5xl/flow:border-s @5xl/flow:border-t-0'
    >
      <header className='border-border flex flex-wrap items-baseline justify-between gap-2 border-b bg-(--table-header) px-3 py-3 sm:px-4'>
        <h3
          id={headingId}
          aria-label={`${props.sourceLabel} → ${props.targetLabel}`}
          className='text-foreground flex min-w-0 items-center gap-1.5 text-sm font-semibold'
        >
          <span className='min-w-0 wrap-anywhere'>{props.sourceLabel}</span>
          <ArrowRight
            className='text-muted-foreground size-3 shrink-0 rtl:rotate-180'
            aria-hidden='true'
          />
          <span className='min-w-0 wrap-anywhere'>{props.targetLabel}</span>
        </h3>
        <span className='text-muted-foreground text-xs'>{t('Share')}</span>
      </header>
      <ol className='divide-border divide-y'>
        {props.paths.map((path) => {
          const isActive =
            props.activeLink?.source === path.source &&
            props.activeLink.target === path.target
          return (
            <li key={`${path.source}\u0000${path.target}`}>
              <Button
                type='button'
                variant='ghost'
                aria-pressed={isActive}
                onClick={() =>
                  props.onSelect({ source: path.source, target: path.target })
                }
                className={cn(
                  'grid h-auto w-full min-w-0 grid-cols-[minmax(0,1fr)_4rem] items-center gap-2 rounded-none px-3 py-2.5 text-start whitespace-normal focus-visible:ring-inset sm:px-4',
                  isActive && 'bg-accent text-accent-foreground hover:bg-accent'
                )}
              >
                <span className='grid min-w-0 gap-0.5'>
                  <span className='min-w-0 text-xs font-semibold wrap-anywhere'>
                    {path.sourceLabel} → {path.targetLabel}
                  </span>
                  <span className='min-w-0 text-xs font-normal wrap-anywhere tabular-nums'>
                    {props.metricLabel} · {props.formatValue(path.value)}
                  </span>
                </span>
                <UsageShare
                  fraction={path.share}
                  locale={locale}
                  color={path.color}
                />
              </Button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
