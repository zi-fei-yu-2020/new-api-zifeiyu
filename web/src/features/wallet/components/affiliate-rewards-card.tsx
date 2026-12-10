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
import { Share2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { IconBadge } from '@/components/ui/icon-badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { formatQuota } from '@/lib/format'

import type { UserWalletData } from '../types'

interface AffiliateRewardsCardProps {
  user: UserWalletData | null
  affiliateLink: string
  onTransfer: () => void
  complianceConfirmed?: boolean
  loading?: boolean
}

export function AffiliateRewardsCard({
  user,
  affiliateLink,
  onTransfer,
  complianceConfirmed = true,
  loading,
}: AffiliateRewardsCardProps) {
  const { t } = useTranslation()
  if (loading) {
    return (
      <Card data-card-hover='false' className='@container/referral py-0'>
        <CardContent className='grid gap-3 p-3 sm:p-4 @3xl/referral:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] @3xl/referral:gap-x-6'>
          <div>
            <Skeleton className='h-5 w-32' />
            <Skeleton className='mt-2 h-4 w-48 max-w-full' />
          </div>
          <Skeleton className='h-8 rounded-lg @3xl/referral:col-start-1' />
          <Skeleton className='h-10 rounded-lg' />
        </CardContent>
      </Card>
    )
  }

  const hasRewards = (user?.aff_quota ?? 0) > 0

  return (
    <Card data-card-hover='false' className='@container/referral py-0'>
      <CardContent className='grid gap-3 p-3 sm:p-4 @3xl/referral:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] @3xl/referral:gap-x-6'>
        <div className='flex min-w-0 items-center gap-2.5'>
          <IconBadge className='bg-accent text-accent-foreground'>
            <Share2 />
          </IconBadge>
          <div className='min-w-0'>
            <h3 className='text-sm font-semibold wrap-anywhere'>
              {t('Referral Program')}
            </h3>
            <p className='text-muted-foreground text-xs leading-relaxed'>
              {t(
                'Earn rewards when users join through your referral link. Transfer accumulated rewards to your balance anytime.'
              )}
            </p>
          </div>
        </div>

        <dl className='flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1.5 text-xs @3xl/referral:col-start-1'>
          {[
            [t('Pending'), user ? formatQuota(user.aff_quota ?? 0) : '—'],
            [
              t('Total Earned'),
              user ? formatQuota(user.aff_history_quota ?? 0) : '—',
            ],
            [t('Invites'), user ? String(user.aff_count ?? 0) : '—'],
          ].map(([label, value]) => (
            <div
              key={label}
              className='flex min-w-0 flex-wrap items-baseline gap-x-1.5'
            >
              <dt className='text-muted-foreground'>{label}</dt>
              <dd className='min-w-0 font-semibold wrap-anywhere tabular-nums'>
                {value}
              </dd>
            </div>
          ))}
        </dl>

        <div className='flex min-w-0 flex-wrap items-center gap-2 @3xl/referral:col-start-2 @3xl/referral:row-span-2 @3xl/referral:row-start-1 @3xl/referral:self-center'>
          <div className='flex min-w-0 grow basis-48 items-center gap-2'>
            <Input
              value={affiliateLink}
              readOnly
              aria-label={t('Your Referral Link')}
              className='h-9 min-w-0 flex-1 font-mono text-xs'
            />
            <CopyButton
              value={affiliateLink}
              variant='outline'
              className='size-9 shrink-0'
              iconClassName='size-4'
              tooltip={t('Copy referral link')}
              aria-label={t('Copy referral link')}
            />
          </div>
          {hasRewards && (
            <Button
              onClick={onTransfer}
              disabled={!complianceConfirmed}
              className='h-auto min-h-9 max-w-full px-3 py-1 whitespace-normal'
              size='sm'
            >
              {t('Transfer to Balance')}
            </Button>
          )}
        </div>
        {!complianceConfirmed ? (
          <p className='text-muted-foreground text-xs @3xl/referral:col-span-2'>
            {t(
              'Referral reward transfer is disabled until the administrator confirms compliance terms.'
            )}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
