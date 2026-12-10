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

import { getLobeIcon } from '@/lib/lobe-icon'

import { formatTokens } from '../lib/format'
import type { ModelRanking } from '../types'
import { ModelLink, VendorLink } from './entity-links'
import { GrowthText } from './growth-text'

type ModelLeaderboardProps = {
  rows: ModelRanking[]
  colors?: ReadonlyMap<string, string>
  /** Density variant. `compact` is used inside per-category sections; the
   * default fits the larger overall "Top Models" section. */
  variant?: 'default' | 'compact'
  /** Optional cap (rows beyond this are dropped). */
  limit?: number
}

/**
 * Two-column model leaderboard list: "rank · model
 * (with vendor below) · tokens (with growth below)" rendering. Splits
 * `rows` evenly between the two columns so the visual rhythm matches a
 * single ranked list rather than two independent lists.
 *
 * Both the model name and vendor name are clickable: model jumps to
 * `/pricing/{modelName}` and vendor jumps to `/pricing?vendor={vendor}`.
 */
export function ModelLeaderboard(props: ModelLeaderboardProps) {
  const limited = props.limit ? props.rows.slice(0, props.limit) : props.rows
  const half = Math.ceil(limited.length / 2)
  const left = limited.slice(0, half)
  const right = limited.slice(half)
  const variant = props.variant ?? 'default'

  if (limited.length === 0) {
    return null
  }

  return (
    <div className='grid min-w-0 grid-cols-1 gap-x-8 md:grid-cols-2'>
      <ModelList rows={left} variant={variant} colors={props.colors} />
      {right.length > 0 && (
        <ModelList rows={right} variant={variant} colors={props.colors} />
      )}
    </div>
  )
}

function ModelList(props: {
  rows: ModelRanking[]
  variant: 'default' | 'compact'
  colors?: ReadonlyMap<string, string>
}) {
  const { t } = useTranslation()
  const compact = props.variant === 'compact'
  return (
    <ul className='divide-border/70 divide-y'>
      {props.rows.map((row) => (
        <li
          key={row.model_name}
          className={`grid min-w-0 grid-cols-[1.25rem_1.375rem_minmax(0,1fr)_minmax(3.75rem,auto)] items-center gap-2 sm:gap-3 ${compact ? 'py-2' : 'py-2.5'}`}
        >
          <span className='text-muted-foreground w-5 shrink-0 text-end text-xs tabular-nums'>
            {row.rank}.
          </span>
          <span className='shrink-0'>
            {getLobeIcon(row.vendor_icon, compact ? 20 : 22)}
          </span>
          <div className='min-w-0'>
            <div className='flex min-w-0 items-baseline gap-1.5'>
              {props.colors?.has(row.model_name) && (
                <span
                  aria-hidden='true'
                  className='size-2 shrink-0 rounded-sm'
                  style={{ backgroundColor: props.colors.get(row.model_name) }}
                />
              )}
              <ModelLink
                modelName={row.model_name}
                className={
                  compact
                    ? 'text-foreground min-w-0 text-xs font-medium wrap-anywhere'
                    : 'text-foreground min-w-0 text-sm font-medium wrap-anywhere'
                }
              >
                {row.model_name}
              </ModelLink>
            </div>
            <p
              className={
                compact
                  ? 'text-muted-foreground text-[11px] wrap-anywhere'
                  : 'text-muted-foreground text-xs wrap-anywhere'
              }
            >
              by{' '}
              <VendorLink vendor={row.vendor}>
                {row.vendor.toLowerCase()}
              </VendorLink>
            </p>
          </div>
          <div className='min-w-0 text-end'>
            <div
              className={
                compact
                  ? 'text-foreground text-xs font-semibold wrap-anywhere tabular-nums'
                  : 'text-foreground text-sm font-semibold wrap-anywhere tabular-nums sm:text-base'
              }
            >
              {formatTokens(row.total_tokens)}
              {!compact && (
                <span className='text-muted-foreground block text-xs font-normal sm:inline'>
                  {' '}
                  {t('tokens')}
                </span>
              )}
            </div>
            <GrowthText
              value={row.growth_pct}
              className={compact ? 'text-[10px]' : 'text-[11px]'}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
