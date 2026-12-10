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
import { WalletCards } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Card, CardContent } from '@/components/ui/card'
import { IconBadge } from '@/components/ui/icon-badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber, formatQuota } from '@/lib/format'
import { cn } from '@/lib/utils'

import type { UserWalletData } from '../types'

interface WalletStatsCardProps {
  user: UserWalletData | null
  loading?: boolean
  action?: ReactNode
}

export function WalletStatsCard(props: WalletStatsCardProps) {
  const { t } = useTranslation()
  const user = props.user
  const balance = user ? formatQuota(user.quota ?? 0) : '—'

  const summaries = [
    {
      label: t('Total Usage'),
      value: user ? formatQuota(user.used_quota ?? 0) : '—',
      description: t('Total consumed quota'),
    },
    {
      label: t('API Requests'),
      value: user ? formatNumber(user.request_count ?? 0) : '—',
      description: t('Total requests made'),
    },
  ]

  return (
    <Card data-card-hover='false' className='@container/wallet py-0'>
      <CardContent className='grid px-0'>
        <div className='border-border grid min-w-0 gap-4 border-b p-4 sm:p-5'>
          <div className='min-w-0'>
            <div className='flex min-w-0 items-center gap-2 font-medium'>
              <IconBadge size='sm'>
                <WalletCards />
              </IconBadge>
              <span className='wrap-anywhere'>{t('Current Balance')}</span>
            </div>
            <div
              className={cn(
                'mt-3 text-4xl leading-none font-semibold tracking-tight wrap-anywhere tabular-nums @sm/wallet:text-5xl',
                user && !props.loading ? 'text-info' : 'text-foreground'
              )}
            >
              {props.loading ? (
                <Skeleton className='h-[1em] w-36 max-w-full' />
              ) : (
                balance
              )}
            </div>
            <p className='text-muted-foreground mt-2 text-sm'>
              {t('Remaining quota')}
            </p>
          </div>
          {props.action}
        </div>
        <dl className='divide-border divide-y px-4 sm:px-5'>
          {summaries.map((item) => (
            <div
              key={item.label}
              className='grid min-w-0 grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-baseline gap-x-4 py-2.5'
            >
              <dt className='min-w-0 wrap-anywhere'>
                <span className='block text-sm font-medium'>{item.label}</span>
                <span className='text-muted-foreground block text-sm leading-normal'>
                  {item.description}
                </span>
              </dt>
              <dd className='min-w-0 justify-self-end text-end text-sm font-semibold wrap-anywhere tabular-nums sm:text-base'>
                {props.loading ? (
                  <Skeleton className='h-[1.25em] w-20 max-w-full' />
                ) : (
                  item.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}
