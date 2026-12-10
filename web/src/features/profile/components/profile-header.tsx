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

import { CopyButton } from '@/components/copy-button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { getUserAvatarFallback, getUserAvatarStyle } from '@/lib/avatar'
import { formatCompactNumber, formatQuota } from '@/lib/format'
import { getRoleLabel } from '@/lib/roles'

import { getDisplayName } from '../lib'
import type { UserProfile } from '../types'

// ============================================================================
// Profile Header Component
// ============================================================================

interface ProfileHeaderProps {
  profile: UserProfile | null
  loading: boolean
}

const cardClassName = '@container/profile-header gap-0 py-0'
const bodyClassName =
  'grid min-w-0 @2xl/profile-header:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]'
const identityClassName = 'grid min-w-0 content-center gap-4 p-4 sm:p-6'
const metricsClassName =
  'divide-border border-border grid min-w-0 content-center divide-y border-t px-4 py-1 sm:px-6 sm:py-2 @2xl/profile-header:border-s @2xl/profile-header:border-t-0'
const metricClassName =
  'group/profile-metric flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2.5 first:flex-col first:items-start first:py-3'

export function ProfileHeader({ profile, loading }: ProfileHeaderProps) {
  const { t } = useTranslation()

  if (loading) {
    return (
      <Card data-card-hover='false' className={cardClassName}>
        <div className={bodyClassName}>
          <CardContent className={identityClassName}>
            <div className='flex min-w-0 gap-3'>
              <Skeleton className='size-12 shrink-0 rounded-full sm:size-14' />
              <div className='grid min-w-0 flex-1 content-center gap-2'>
                <Skeleton className='h-7 w-48 max-w-full' />
                <Skeleton className='h-4 w-64 max-w-full' />
              </div>
            </div>
            <Skeleton className='h-12 w-60 max-w-full' />
          </CardContent>
          <div className={metricsClassName}>
            {['balance', 'usage', 'requests'].map((key) => (
              <div key={key} className={metricClassName}>
                <Skeleton className='h-5 w-24 max-w-full' />
                <Skeleton className='h-6 w-20 max-w-full group-first/profile-metric:h-7 group-first/profile-metric:w-32' />
              </div>
            ))}
          </div>
        </div>
      </Card>
    )
  }

  if (!profile) return null

  const displayName = getDisplayName(profile)
  const avatarName = profile.username || displayName
  const avatarFallback = getUserAvatarFallback(avatarName)
  const roleLabel = getRoleLabel(profile.role)
  const stats = [
    {
      label: t('Current Balance'),
      value: formatQuota(profile.quota),
    },
    {
      label: t('Total Usage'),
      value: formatQuota(profile.used_quota),
    },
    {
      label: t('API Requests'),
      value: formatCompactNumber(profile.request_count),
    },
  ]

  return (
    <Card data-card-hover='false' className={cardClassName}>
      <div className={bodyClassName}>
        <CardContent className={identityClassName}>
          <div className='flex items-start gap-3 sm:gap-4'>
            <Avatar aria-hidden className='size-12 sm:size-14'>
              <AvatarFallback
                className='text-lg font-semibold'
                style={getUserAvatarStyle(avatarName)}
              >
                {avatarFallback}
              </AvatarFallback>
            </Avatar>
            <div className='grid min-w-0 flex-1 gap-1'>
              <h1
                dir='auto'
                className='text-foreground text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-3xl'
              >
                {displayName}
              </h1>
              <div className='text-muted-foreground flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-sm'>
                <bdi className='min-w-0 wrap-anywhere'>@{profile.username}</bdi>
                {profile.email && (
                  <bdi className='min-w-0 wrap-anywhere'>{profile.email}</bdi>
                )}
              </div>
            </div>
          </div>

          <dl className='border-border text-muted-foreground grid min-w-0 grid-cols-[fit-content(42%)_minmax(0,1fr)] items-center gap-x-4 gap-y-1 border-t pt-3 text-xs wrap-anywhere sm:text-sm'>
            <dt>{t('Role')}</dt>
            <dd className='text-foreground'>{roleLabel}</dd>
            {profile.group && (
              <>
                <dt>{t('Group')}</dt>
                <dd dir='auto' className='text-foreground'>
                  {profile.group}
                </dd>
              </>
            )}
            <dt>{t('User ID')}</dt>
            <dd className='flex min-w-0 flex-wrap items-center gap-x-1'>
              <bdi className='text-foreground tabular-nums'>{profile.id}</bdi>
              <CopyButton
                value={String(profile.id)}
                className='size-11 sm:size-9'
                iconClassName='size-3.5'
              />
            </dd>
          </dl>
        </CardContent>
        <dl aria-label={t('Usage')} className={metricsClassName}>
          {stats.map((item) => (
            <div key={item.label} className={metricClassName}>
              <dt className='text-muted-foreground text-sm wrap-anywhere'>
                {item.label}
              </dt>
              <dd className='text-foreground group-first/profile-metric:text-primary min-w-0 text-base leading-tight font-medium wrap-anywhere tabular-nums group-first/profile-metric:text-2xl group-first/profile-metric:font-semibold group-first/profile-metric:tracking-tight'>
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  )
}
