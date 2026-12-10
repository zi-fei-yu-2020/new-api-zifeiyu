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
import { HugeiconsIcon } from '@hugeicons/react'
import type { Row } from '@tanstack/react-table'
import { useTranslation } from 'react-i18next'

import { StatusBadge } from '@/components/status-badge'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

import { API_KEY_STATUSES } from '../constants'
import type { ApiKey } from '../types'

export function ApiKeyStatusBadge(props: { status: number; count?: number }) {
  const { t, i18n } = useTranslation()
  const config = API_KEY_STATUSES[props.status]
  if (!config) return null

  const label = t(config.label)

  return (
    <StatusBadge
      label={label}
      variant={config.variant}
      type='badge'
      size='md'
      copyable={false}
      className={cn(
        'border-(color:--api-key-status-color)/35 bg-(color:--api-key-status-color)/12 h-auto min-h-6 gap-1.5 py-0.5 font-semibold whitespace-normal',
        config.accentClassName
      )}
    >
      <HugeiconsIcon
        icon={config.icon}
        aria-hidden='true'
        className='text-(color:--api-key-status-color) size-3.5 shrink-0'
        strokeWidth={2}
      />
      <span className='min-w-0 leading-snug wrap-anywhere'>
        {label}
        {props.count !== undefined && (
          <>
            {' '}
            <span className='font-bold tabular-nums'>
              {formatNumber(
                props.count,
                toIntlLocale(i18n.resolvedLanguage || i18n.language)
              )}
            </span>
          </>
        )}
      </span>
    </StatusBadge>
  )
}

export function ApiKeysStatusSummary(props: { rows: readonly Row<ApiKey>[] }) {
  const { t } = useTranslation()
  if (props.rows.length === 0) return null

  const counts = new Map<number, number>()
  for (const row of props.rows) {
    const { status } = row.original
    counts.set(status, (counts.get(status) ?? 0) + 1)
  }

  const label = t('Visible')

  return (
    <div
      role='group'
      aria-label={label}
      className='border-border flex min-w-0 shrink-0 flex-wrap items-center gap-x-2.5 gap-y-1.5 border-t px-3 py-2 sm:px-4'
    >
      <span className='text-muted-foreground text-xs font-medium'>{label}</span>
      <ul aria-live='polite' className='flex min-w-0 flex-wrap gap-1.5'>
        {Object.values(API_KEY_STATUSES).map(({ value }) => (
          <li key={value} className='min-w-0'>
            <ApiKeyStatusBadge status={value} count={counts.get(value) ?? 0} />
          </li>
        ))}
      </ul>
    </div>
  )
}
