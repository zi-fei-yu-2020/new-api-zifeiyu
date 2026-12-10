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
import { ListChecks, RefreshCw } from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/error-state'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { listSystemTasks } from '@/features/system-settings/api'
import { createServerError } from '@/lib/server-error-message'
import { cn } from '@/lib/utils'

import { SystemTaskHistory } from './system-task-history'
import { SystemTasksList } from './system-tasks-list'

const ACTIVE_POLL_INTERVAL_MS = 8000

export function SystemTasksPanel() {
  const { t } = useTranslation()
  const titleId = useId()
  const activeTasksTitleId = useId()
  const tasksQuery = useQuery({
    queryKey: ['system-info', 'system-tasks', 'active'],
    queryFn: async () => {
      const res = await listSystemTasks(100, { scope: 'active' })
      if (!res.success || !Array.isArray(res.data)) {
        throw createServerError(res, t('We could not load system tasks.'))
      }
      return res.data
    },
    staleTime: 30 * 1000,
    retry: false,
    refetchInterval: (query) =>
      query.state.data?.length ? ACTIVE_POLL_INTERVAL_MS : false,
  })

  const activeTasks = tasksQuery.data ?? []
  const loading = tasksQuery.isLoading
  const refreshing = tasksQuery.isFetching && !loading
  const hasActiveTasks = activeTasks.length > 0

  return (
    <section
      aria-labelledby={titleId}
      className='border-border min-w-0 space-y-4 border-t pt-5 sm:pt-6'
    >
      <header className='flex flex-wrap items-center justify-between gap-x-4 gap-y-3'>
        <div className='flex min-w-0 items-start gap-3'>
          <span className='bg-muted text-muted-foreground inline-flex size-9 shrink-0 items-center justify-center rounded-lg'>
            <ListChecks className='size-4' aria-hidden='true' />
          </span>
          <div className='min-w-0'>
            <h3 id={titleId} className='text-lg font-semibold tracking-tight'>
              {t('System Tasks')}
            </h3>
          </div>
        </div>
        <div className='flex max-w-full flex-wrap items-center gap-2'>
          <span
            className='text-muted-foreground inline-flex items-center gap-1.5 text-xs'
            aria-live='polite'
          >
            <span
              className={cn(
                'size-1.5 rounded-full',
                hasActiveTasks ? 'bg-success' : 'bg-muted-foreground/40'
              )}
              aria-hidden='true'
            />
            {hasActiveTasks
              ? t('Auto-refreshing every {{seconds}}s', {
                  seconds: ACTIVE_POLL_INTERVAL_MS / 1000,
                })
              : t('Live refresh pauses when no task is running')}
          </span>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => void tasksQuery.refetch()}
            disabled={tasksQuery.isFetching}
            aria-label={t('Refresh')}
          >
            <RefreshCw
              data-icon='inline-start'
              className={cn('size-3.5', refreshing && 'animate-spin')}
              aria-hidden='true'
            />
            {refreshing ? t('Refreshing...') : t('Refresh')}
          </Button>
        </div>
      </header>

      <div className='min-w-0 space-y-5'>
        <div aria-busy={tasksQuery.isFetching}>
          {loading && (
            <div className='space-y-2'>
              <Skeleton className='h-9 w-full rounded-md' />
              <Skeleton className='h-9 w-full rounded-md' />
              <Skeleton className='h-9 w-full rounded-md' />
              <Skeleton className='h-9 w-full rounded-md' />
            </div>
          )}
          {!loading && tasksQuery.isError && (
            <ErrorState
              title={t('We could not load system tasks.')}
              description={
                tasksQuery.error instanceof Error
                  ? tasksQuery.error.message
                  : undefined
              }
              onRetry={() => {
                void tasksQuery.refetch()
              }}
              className='min-h-[260px]'
            />
          )}
          {!loading && !tasksQuery.isError && (
            <div className='min-w-0 space-y-3'>
              <h4
                id={activeTasksTitleId}
                className='text-sm font-semibold tracking-tight wrap-anywhere'
              >
                {t('Active Tasks')}
              </h4>
              {activeTasks.length > 0 ? (
                <SystemTasksList
                  tasks={activeTasks}
                  labelledBy={activeTasksTitleId}
                />
              ) : (
                <div className='bg-muted/45 text-muted-foreground rounded-lg px-4 py-6 text-center text-sm'>
                  {t('No active system tasks.')}
                </div>
              )}
            </div>
          )}
        </div>
        <div className='border-border border-t pt-4 sm:pt-5'>
          <SystemTaskHistory activeRefreshAt={tasksQuery.dataUpdatedAt} />
        </div>
      </div>
    </section>
  )
}
