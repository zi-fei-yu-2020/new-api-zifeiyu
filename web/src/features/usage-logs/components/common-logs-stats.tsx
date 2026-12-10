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
import { useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { formatLogQuota } from '@/lib/format'
import { requireServerSuccess } from '@/lib/server-error-message'

import { getLogStats, getUserLogStats } from '../api'
import { DEFAULT_LOG_STATS } from '../constants'
import { buildApiParams } from '../lib/utils'
import { useLogsViewScope, useUsageLogsContext } from './usage-logs-provider'

const route = getRouteApi('/_authenticated/usage-logs/$section')

function LogRate(props: { label: string; value: number }) {
  return (
    <div className='flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5'>
      <dt className='text-muted-foreground text-xs'>{props.label}</dt>
      <dd className='font-medium wrap-anywhere tabular-nums'>{props.value}</dd>
    </div>
  )
}

export function CommonLogsStats() {
  const { t } = useTranslation()
  const { isAdminView: isAdmin } = useLogsViewScope()
  const searchParams = route.useSearch()
  const { sensitiveVisible } = useUsageLogsContext()

  const { data: stats, isLoading } = useQuery({
    queryKey: ['usage-logs-stats', isAdmin, searchParams],
    queryFn: async () => {
      const params = buildApiParams({
        page: 1,
        pageSize: 1,
        searchParams,
        columnFilters: [],
        isAdmin,
      })

      const result = isAdmin
        ? requireServerSuccess(await getLogStats(params))
        : requireServerSuccess(await getUserLogStats(params))

      return result.success
        ? result.data || DEFAULT_LOG_STATS
        : DEFAULT_LOG_STATS
    },
    placeholderData: (previousData) => previousData,
  })

  if (isLoading) {
    return (
      <div
        className='flex min-w-0 flex-wrap items-center gap-3'
        aria-hidden='true'
      >
        <Skeleton className='h-6 w-28 max-w-full' />
        <Skeleton className='h-4 w-24 max-w-full' />
      </div>
    )
  }

  return (
    <dl className='flex max-w-full min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 text-sm'>
      <div className='flex min-w-0 flex-wrap items-baseline gap-x-2'>
        <dt className='text-muted-foreground text-xs font-medium'>
          {t('Usage')}
        </dt>
        <dd className='text-foreground font-semibold wrap-anywhere tabular-nums'>
          {sensitiveVisible ? formatLogQuota(stats?.quota || 0) : '••••'}
        </dd>
      </div>
      <LogRate label={t('RPM')} value={stats?.rpm || 0} />
      <LogRate label={t('TPM')} value={stats?.tpm || 0} />
    </dl>
  )
}
