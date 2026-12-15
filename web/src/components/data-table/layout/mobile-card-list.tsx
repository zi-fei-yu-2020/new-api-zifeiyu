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
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { Checkbox } from '@/components/ui/checkbox'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import { tableHasCompactMeta } from './card-cell-utils'
import { CardRowContent } from './card-row-content'

interface MobileCardListProps<TData> {
  table: Table<TData>
  embedded?: boolean
  enableRowSelection?: boolean
  isLoading?: boolean
  emptyTitle?: string
  emptyDescription?: string
  getRowKey?: (row: Row<TData>) => string | number
  getRowClassName?: (row: Row<TData>) => string | undefined
}

function ListSkeleton(props: { className: string }) {
  return (
    <div className={props.className}>
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className='px-3 py-2.5'>
          <div className='flex items-center justify-between'>
            <Skeleton className='h-4 w-32 rounded-md' />
            <Skeleton className='h-5 w-16 rounded-md' />
          </div>
          <div className='mt-1.5 grid grid-cols-2 gap-2'>
            <div className='flex-1'>
              <Skeleton className='mb-1 h-2 w-8 rounded-md' />
              <Skeleton className='h-4 w-full rounded-md' />
            </div>
            <div className='flex-1'>
              <Skeleton className='mb-1 h-2 w-8 rounded-md' />
              <Skeleton className='h-4 w-full rounded-md' />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function FallbackListSkeleton(props: { className: string }) {
  return (
    <div className={props.className}>
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className='space-y-1.5 px-3 py-2.5'>
          {[1, 2, 3].map((j) => (
            <div key={j} className='flex items-center justify-between'>
              <Skeleton className='h-2.5 w-16 rounded-md' />
              <Skeleton className='h-3.5 w-28 rounded-md' />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

/**
 * Mobile-optimized list view for table data.
 */
export function MobileCardList<TData>(props: MobileCardListProps<TData>) {
  const {
    table,
    enableRowSelection = false,
    isLoading = false,
    emptyTitle,
    emptyDescription,
    getRowKey,
    getRowClassName,
  } = props
  const { t } = useTranslation()

  const resolvedEmptyTitle = emptyTitle ?? t('No Data')
  const resolvedEmptyDescription = emptyDescription ?? t('No data available')
  const frameClassName = props.embedded
    ? undefined
    : 'border-border bg-card text-card-foreground overflow-hidden rounded-xl border'
  const listClassName = cn(
    'divide-y divide-[color:var(--table-row-border)]',
    frameClassName
  )

  const visibleColumns = table.getVisibleLeafColumns()
  const hasCompactMeta = React.useMemo(
    () => tableHasCompactMeta(table),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visibleColumns]
  )

  if (isLoading) {
    return hasCompactMeta ? (
      <ListSkeleton className={listClassName} />
    ) : (
      <FallbackListSkeleton className={listClassName} />
    )
  }

  const rows = table.getRowModel().rows

  if (!rows || rows.length === 0) {
    return (
      <div className={cn('p-6', frameClassName)}>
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
    <div className={listClassName}>
      {enableRowSelection && (
        <label className='flex items-center gap-2 bg-(--table-header) px-3 py-2 text-xs'>
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            indeterminate={table.getIsSomePageRowsSelected()}
            onCheckedChange={(value) =>
              table.toggleAllPageRowsSelected(Boolean(value))
            }
          />
          {t('Select all')}
        </label>
      )}
      {rows.map((row) => {
        const key = getRowKey ? getRowKey(row) : row.id
        const isSelected = enableRowSelection && row.getIsSelected()
        return (
          <div
            key={key}
            data-state={isSelected ? 'selected' : undefined}
            className={cn(
              'px-3 py-2.5 data-[state=selected]:bg-[color:var(--table-row-selected-bg,color-mix(in_oklch,var(--primary)_9%,var(--card)))]',
              getRowClassName?.(row)
            )}
          >
            <div className='flex min-w-0 items-start gap-2'>
              {enableRowSelection && (
                <Checkbox
                  className='mt-0.5'
                  checked={isSelected}
                  onCheckedChange={(value) =>
                    row.toggleSelected(Boolean(value))
                  }
                  aria-label={t('Select row {{number}}', {
                    number: row.index + 1,
                  })}
                />
              )}
              <div className='min-w-0 flex-1'>
                <CardRowContent row={row} compact={hasCompactMeta} />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
