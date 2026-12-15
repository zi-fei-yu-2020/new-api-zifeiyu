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
import type { Row, Table } from '@tanstack/react-table'
import { Database } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import { LOG_TYPE_ENUM } from '../constants'
import type { UsageLog } from '../data/schema'
import type { LogCategory } from '../types'
import { CommonLogMobileCard } from './common-log-mobile-card'
import { DrawingLogRecord } from './drawing-log-record'
import { LogRecordField, LogRecordValue } from './log-record-field'

const logTypeRowTint: Record<number, string> = {
  [LOG_TYPE_ENUM.ERROR]: 'border-s-destructive',
  [LOG_TYPE_ENUM.REFUND]: 'border-s-info',
}

interface UsageLogsMobileListProps<TData> {
  table: Table<TData>
  isLoading?: boolean
  emptyTitle?: string
  emptyDescription?: string
  logCategory: LogCategory
}

function UsageLogsMobileSkeleton() {
  const { t } = useTranslation()
  return (
    <div
      role='status'
      aria-label={t('Loading')}
      aria-busy='true'
      className='divide-y divide-[color:var(--table-row-border)]'
    >
      {[1, 2, 3].map((i) => (
        <div key={i} className='grid min-w-0 gap-3 px-3 py-4'>
          <div className='flex items-center justify-between gap-3'>
            <Skeleton className='h-5 w-40 rounded-md' />
            <Skeleton className='h-5 w-16 rounded-md' />
          </div>
          <div className='grid grid-cols-2 gap-x-4 gap-y-2'>
            {[1, 2, 3, 4, 5, 6].map((j) => (
              <div key={j} className='min-w-0 space-y-1'>
                <Skeleton className='h-3 w-10 rounded' />
                <Skeleton className='h-4 w-full rounded' />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function TaskLogRecord<TData>(props: { row: Row<TData> }) {
  const { t } = useTranslation()
  const cells = new Map(
    props.row.getVisibleCells().map((cell) => [cell.column.id, cell])
  )
  const progress = cells.get('progress')
  const artifacts = cells.get('artifacts')
  const details = cells.get('fail_reason')

  return (
    <article className='grid min-w-0 gap-3'>
      <header className='flex min-w-0 flex-wrap items-start justify-between gap-2'>
        <LogRecordValue
          cell={cells.get('task_id')}
          className='flex-[1_1_9rem]'
        />
        <LogRecordValue cell={cells.get('status')} className='shrink-0' />
      </header>
      <dl className='grid min-w-0 grid-cols-2 gap-x-3 gap-y-2.5'>
        <LogRecordField
          label={t('Progress')}
          cell={progress}
          className='border-border col-span-2 border-t pt-2.5'
        />
        <LogRecordField
          label={t('Submit Time')}
          cell={cells.get('submit_time')}
        />
        <LogRecordField label={t('Duration')} cell={cells.get('duration')} />
        <LogRecordField label={t('Channel')} cell={cells.get('channel_id')} />
        <LogRecordField label={t('User')} cell={cells.get('user')} />
        <LogRecordField
          label={t('Plugin')}
          cell={cells.get('plugin')}
          className='col-span-2'
        />
      </dl>
      {(artifacts || details) && (
        <dl className='border-border grid grid-cols-2 gap-3 border-t pt-2.5'>
          <LogRecordField label={t('Artifacts')} cell={artifacts} />
          <LogRecordField label={t('Details')} cell={details} />
        </dl>
      )}
    </article>
  )
}

export function UsageLogsMobileList<TData>({
  table,
  isLoading = false,
  emptyTitle,
  emptyDescription,
  logCategory,
}: UsageLogsMobileListProps<TData>) {
  const { t } = useTranslation()

  const resolvedEmptyTitle = emptyTitle ?? t('No Logs Found')
  const resolvedEmptyDescription =
    emptyDescription ??
    (logCategory === 'common'
      ? t(
          'No usage logs available. Logs will appear here once API calls are made.'
        )
      : undefined)

  if (isLoading) {
    return <UsageLogsMobileSkeleton />
  }

  const rows = table.getRowModel().rows

  if (!rows || rows.length === 0) {
    return (
      <div className='p-6'>
        <Empty className='border-none p-0'>
          <EmptyHeader>
            <EmptyMedia variant='icon'>
              <Database className='size-6' />
            </EmptyMedia>
            <EmptyTitle>{resolvedEmptyTitle}</EmptyTitle>
            <EmptyDescription>{resolvedEmptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }

  return (
    <ul className='grid min-w-0 divide-y divide-[color:var(--table-row-border)]'>
      {rows.map((row) => {
        const logType = (row.original as Record<string, unknown>).type as
          | number
          | undefined
        const tintClass =
          logCategory === 'common' && logType != null
            ? logTypeRowTint[logType]
            : undefined

        return (
          <li
            key={row.id}
            className={cn(
              'min-w-0 border-s-2 border-s-transparent p-3.5',
              tintClass
            )}
          >
            {logCategory === 'common' && (
              <CommonLogMobileCard
                log={row.original as UsageLog}
                cells={
                  new Map(
                    row.getVisibleCells().map((cell) => [cell.column.id, cell])
                  )
                }
              />
            )}
            {logCategory === 'task' && <TaskLogRecord row={row} />}
            {logCategory === 'drawing' && <DrawingLogRecord row={row} />}
          </li>
        )
      })}
    </ul>
  )
}
