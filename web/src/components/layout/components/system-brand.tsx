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
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { useStatus } from '@/hooks/use-status'
import { useSystemConfig } from '@/hooks/use-system-config'
import { cn } from '@/lib/utils'

type SystemBrandProps = {
  defaultName?: string
  /**
   * Visual layout:
   * - 'sidebar': brand mark and label in the sidebar header.
   * - 'inline': compact horizontal pill (used inside the top app bar).
   */
  variant?: 'sidebar' | 'inline'
}

/**
 * System brand component
 * Displays current system logo + name.
 * - inline: compact pill in the top app bar; clicking navigates to home (/)
 * - sidebar: brand mark and label in the sidebar header (display only)
 */
export function SystemBrand(props: SystemBrandProps) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const { logo } = useSystemConfig()

  const variant = props.variant ?? 'sidebar'
  const name = status?.system_name || props.defaultName || 'New API'

  if (variant === 'inline') {
    return (
      <Link
        to='/'
        aria-label={t('Go to home')}
        className={cn(
          'text-foreground inline-flex h-7 min-w-0 items-center gap-3 text-sm font-semibold tracking-tight normal-case outline-none select-none',
          'hover:bg-transparent focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-3'
        )}
      >
        <div className='dark:bg-brand-logo-surface flex size-7 shrink-0 items-center justify-center overflow-hidden dark:rounded-md dark:p-1'>
          <img
            src={logo}
            alt={t('Logo')}
            className='size-full object-contain'
          />
        </div>
        <span className='max-w-[12rem] truncate'>{name}</span>
      </Link>
    )
  }

  return (
    <div className='flex min-w-0 items-center gap-2.5' title={name}>
      <div className='border-sidebar-border bg-card dark:bg-brand-logo-surface flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border p-1 group-data-[collapsible=icon]:size-8'>
        <img src={logo} alt={t('Logo')} className='size-full object-contain' />
      </div>
      <span className='text-foreground truncate text-sm font-semibold tracking-tight group-data-[collapsible=icon]:sr-only'>
        {name}
      </span>
    </div>
  )
}
