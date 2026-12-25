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
import { flexRender, type Table as TanstackTable } from '@tanstack/react-table'
import { Database } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  type DataTableColumnClassName,
  DataTablePage,
  DISABLED_ROW_MOBILE,
  useDebouncedColumnFilter,
  useDataTable,
} from '@/components/data-table'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import { createServerError } from '@/lib/server-error-message'
import { cn } from '@/lib/utils'

import { getApiKeys, searchApiKeys } from '../api'
import {
  API_KEY_STATUSES,
  API_KEY_STATUS,
  API_KEY_STATUS_OPTIONS,
  ERROR_MESSAGES,
} from '../constants'
import type { ApiKey } from '../types'
import { ApiKeyQuotaCell } from './api-key-quota-cell'
import { ApiKeysStatusSummary } from './api-key-status'
import { ApiKeyActivityCell } from './api-key-timestamp-cell'
import {
  ApiKeyCell,
  ModelLimitsCell,
  IpRestrictionsCell,
} from './api-keys-cells'
import { useApiKeysColumns } from './api-keys-columns'
import { useApiKeys } from './api-keys-provider'
import { DataTableBulkActions } from './data-table-bulk-actions'
import { DataTableRowActions } from './data-table-row-actions'

const route = getRouteApi('/_authenticated/keys/')
const API_KEYS_COLUMN_VISIBILITY_STORAGE_KEY = 'api-keys:column-visibility'
const API_KEYS_MOBILE_SKELETON_IDS = Array.from(
  { length: 5 },
  (_, index) => `api-key-mobile-skeleton-${index + 1}`
)

const getCredentialColumnClassName: DataTableColumnClassName = (id, kind) => {
  if (id === 'actions') return 'px-3 max-[1535px]:static'
  if (id === 'key') {
    return kind === 'header'
      ? 'bg-[color:color-mix(in_oklch,var(--secondary)_55%,var(--card))]'
      : 'py-2.5'
  }
  if (id === 'activity_time') {
    return 'border-border/75 border-s ps-2 [&_[data-table-text=secondary]]:gap-x-1'
  }
  if (id === 'quota' || id === 'model_limits') {
    return 'border-border/75 border-s ps-3'
  }
}

function ApiKeysMobileSkeleton() {
  return (
    <div className='divide-border min-w-0 divide-y'>
      {API_KEYS_MOBILE_SKELETON_IDS.map((id) => (
        <div key={id} className='grid min-w-0 gap-2.5 px-3.5 py-3.5'>
          <div className='flex min-w-0 items-start justify-between gap-3'>
            <div className='grid min-w-0 flex-1 gap-1.5'>
              <Skeleton className='h-5 w-32 max-w-full' />
              <Skeleton className='h-3 w-14 max-w-full' />
            </div>
            <Skeleton className='h-8 w-24 shrink-0' />
          </div>
          <Skeleton className='h-8 w-full' />
          <Skeleton className='h-20 w-full' />
          <div className='grid grid-cols-2 gap-3'>
            <Skeleton className='h-8 w-full' />
            <Skeleton className='h-8 w-full' />
          </div>
          <Skeleton className='h-7 w-full' />
        </div>
      ))}
    </div>
  )
}

function ApiKeysMobileList({
  table,
  isLoading,
  now,
}: {
  table: TanstackTable<ApiKey>
  isLoading: boolean
  now: number
}) {
  const { t } = useTranslation()
  const rows = table.getRowModel().rows

  if (isLoading) return <ApiKeysMobileSkeleton />

  if (!rows.length) {
    return (
      <Empty className='border-none p-8'>
        <EmptyHeader>
          <EmptyMedia variant='icon'>
            <Database className='size-6' />
          </EmptyMedia>
          <EmptyTitle>{t('No API Keys Found')}</EmptyTitle>
          <EmptyDescription>
            {t(
              'No API keys available. Create your first API key to get started.'
            )}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <div className='divide-border min-w-0 divide-y'>
      {rows.map((row) => {
        const apiKey = row.original
        const status = API_KEY_STATUSES[apiKey.status]
        const cells = row.getAllCells()
        const selectCell = cells.find((cell) => cell.column.id === 'select')
        const statusCell = cells.find((cell) => cell.column.id === 'status')
        const groupCell = cells.find((cell) => cell.column.id === 'group')
        const expiryCell = cells.find(
          (cell) => cell.column.id === 'expired_time'
        )

        return (
          <article
            key={row.id}
            data-state={row.getIsSelected() ? 'selected' : undefined}
            className={cn(
              'grid min-w-0 gap-2.5 border-s-3 border-s-[color:var(--api-key-status-color,transparent)] px-3.5 py-3.5 text-sm leading-normal',
              'data-[state=selected]:bg-primary/10 data-[state=selected]:ring-ring data-[state=selected]:ring-1 data-[state=selected]:ring-inset',
              status?.accentClassName,
              apiKey.status === API_KEY_STATUS.DISABLED
                ? DISABLED_ROW_MOBILE
                : status &&
                    'bg-[color:color-mix(in_oklab,var(--api-key-status-color)_2%,var(--card))]'
            )}
          >
            <header className='grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0.5'>
              {selectCell && (
                <div className='flex h-6 items-center'>
                  {flexRender(
                    selectCell.column.columnDef.cell,
                    selectCell.getContext()
                  )}
                </div>
              )}
              <h3 className='col-span-2 min-w-0 text-base leading-snug font-semibold tracking-tight wrap-anywhere'>
                {apiKey.name}
              </h3>
              <div className='col-start-2 min-w-0'>
                {statusCell &&
                  flexRender(
                    statusCell.column.columnDef.cell,
                    statusCell.getContext()
                  )}
              </div>
              <DataTableRowActions row={row} />
            </header>
            <ApiKeyCell apiKey={apiKey} />

            <div className='flex min-w-0 flex-col gap-2 pt-0.5'>
              <div className='min-w-0'>
                {groupCell &&
                  flexRender(
                    groupCell.column.columnDef.cell,
                    groupCell.getContext()
                  )}
              </div>
              <ApiKeyQuotaCell apiKey={apiKey} now={now} variant='card' />
            </div>

            <dl className='border-border grid min-w-0 grid-cols-2 gap-x-3 gap-y-1.5 border-t pt-2'>
              <ModelLimitsCell apiKey={apiKey} detailsTrigger='click' />
              <IpRestrictionsCell apiKey={apiKey} detailsTrigger='click' />
            </dl>

            <div className='border-border grid grid-cols-3 items-start gap-2 border-t pt-2.5 text-xs leading-normal'>
              <div className='col-span-2 min-w-0'>
                <ApiKeyActivityCell
                  apiKey={apiKey}
                  now={now}
                  layout='columns'
                />
              </div>
              <div className='border-border grid min-w-0 gap-1 border-s ps-2'>
                <div className='text-muted-foreground wrap-anywhere'>
                  {t('Expires')}
                </div>
                {expiryCell &&
                  flexRender(
                    expiryCell.column.columnDef.cell,
                    expiryCell.getContext()
                  )}
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export function ApiKeysTable() {
  const { t } = useTranslation()
  const { refreshTrigger } = useApiKeys()
  const [now, setNow] = useState(() => Date.now())
  const columns = useApiKeysColumns(now)

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(Date.now())
    }, 30_000)

    return () => window.clearInterval(intervalId)
  }, [])

  const {
    globalFilter,
    onGlobalFilterChange,
    columnFilters,
    onColumnFiltersChange,
    pagination,
    onPaginationChange,
    ensurePageInRange,
  } = useTableUrlState({
    search: route.useSearch(),
    navigate: route.useNavigate(),
    pagination: { defaultPage: 1, defaultPageSize: 20 },
    globalFilter: { enabled: true, key: 'filter' },
    columnFilters: [
      { columnId: 'status', searchKey: 'status', type: 'array' },
      { columnId: '_tokenSearch', searchKey: 'token', type: 'string' },
    ],
  })

  const {
    value: tokenFilter,
    inputValue: tokenFilterInput,
    setInputValue: setTokenFilterInput,
  } = useDebouncedColumnFilter({
    columnFilters,
    columnId: '_tokenSearch',
    onColumnFiltersChange,
  })
  const statusFilter =
    (columnFilters.find((filter) => filter.id === 'status')?.value as
      | string[]
      | undefined) ?? []
  const statusFilterValue = statusFilter[0] ?? ''
  const shouldSearch = Boolean(
    globalFilter?.trim() || tokenFilter.trim() || statusFilterValue
  )

  // Fetch data with React Query
  // eslint-disable-next-line @tanstack/query/exhaustive-deps
  const { data, isLoading, isFetching } = useQuery({
    queryKey: [
      'keys',
      pagination.pageIndex + 1,
      pagination.pageSize,
      globalFilter,
      tokenFilter,
      statusFilterValue,
      refreshTrigger,
    ],
    queryFn: async () => {
      const result = shouldSearch
        ? await searchApiKeys({
            keyword: globalFilter,
            token: tokenFilter,
            status: statusFilterValue,
            p: pagination.pageIndex + 1,
            size: pagination.pageSize,
          })
        : await getApiKeys({
            p: pagination.pageIndex + 1,
            size: pagination.pageSize,
          })

      if (!result.success) {
        throw createServerError(
          result,
          t(
            shouldSearch
              ? ERROR_MESSAGES.SEARCH_FAILED
              : ERROR_MESSAGES.LOAD_FAILED
          )
        )
      }

      return {
        items: result.data?.items || [],
        total: result.data?.total || 0,
      }
    },
    placeholderData: (previousData) => previousData,
  })

  const apiKeys = data?.items || []

  const { table } = useDataTable({
    data: apiKeys,
    columns,
    enableRowSelection: true,
    getRowId: (key) => String(key.id),
    columnFilters,
    columnVisibilityStorageKey: API_KEYS_COLUMN_VISIBILITY_STORAGE_KEY,
    globalFilter,
    pagination,
    globalFilterFn: () => true,
    onPaginationChange,
    onGlobalFilterChange,
    onColumnFiltersChange,
    manualFiltering: true,
    manualPagination: true,
    totalCount: data?.total || 0,
    ensurePageInRange,
  })

  const columnVisibility = table.getState().columnVisibility
  useEffect(() => {
    // Restore the dates hidden by the previous default when adopting the combined time column.
    if (
      columnVisibility.activity_time === undefined &&
      columnVisibility.created_time === false &&
      columnVisibility.accessed_time === false &&
      columnVisibility.expired_time === false
    ) {
      table.setColumnVisibility((previous) => ({
        ...previous,
        activity_time: true,
        expired_time: true,
      }))
    }
  }, [columnVisibility, table])

  const activeStatus = API_KEY_STATUS_OPTIONS.find(
    (option) => option.value === statusFilterValue
  )
  const mobileFilterSummary = [
    globalFilter?.trim() ? `${t('Name')}: ${globalFilter.trim()}` : null,
    tokenFilter.trim() ? `${t('API Key')}: ****` : null,
    activeStatus ? `${t('Status')}: ${t(activeStatus.label)}` : null,
  ]
    .filter(Boolean)
    .join(' / ')

  return (
    <DataTablePage
      integrated
      table={table}
      columns={columns}
      isLoading={isLoading}
      isFetching={isFetching}
      emptyTitle={t('No API Keys Found')}
      emptyDescription={t(
        'No API keys available. Create your first API key to get started.'
      )}
      skeletonKeyPrefix='api-keys-skeleton'
      applyHeaderSize
      getColumnClassName={getCredentialColumnClassName}
      getRowClassName={(row) => {
        const status = API_KEY_STATUSES[row.original.status]
        if (!status) return

        const isDisabled = row.original.status === API_KEY_STATUS.DISABLED

        return cn(
          status.accentClassName,
          isDisabled
            ? '[--table-row-bg:var(--table-disabled)] [--table-row-hover-bg:var(--table-disabled-hover)] [--table-row-selected-bg:var(--table-disabled)]'
            : '[--table-row-bg:color-mix(in_oklab,var(--api-key-status-color)_2%,var(--card))] not-data-[state=selected]:[--table-row-hover-bg:color-mix(in_oklab,var(--api-key-status-color)_6%,var(--card))]',
          '[&>td:first-child]:border-s-3 [&>td:first-child]:border-s-(color:--api-key-status-color)'
        )
      }}
      toolbarProps={{
        className: 'max-sm:gap-1.5',
        collapsibleOnMobile: true,
        mobileFiltersInitiallyOpen: false,
        mobileFilterSummary: mobileFilterSummary || undefined,
        searchPlaceholder: t('Filter by name...'),
        searchDebounceMs: 500,
        additionalSearch: (
          <Input
            placeholder={t('Filter by API key...')}
            aria-label={t('Filter by API key...')}
            value={tokenFilterInput}
            onChange={(e) => setTokenFilterInput(e.target.value)}
            className='border-input w-full sm:w-44 lg:w-56'
          />
        ),
        filters: [
          {
            columnId: 'status',
            title: t('Status'),
            options: API_KEY_STATUS_OPTIONS,
            singleSelect: true,
          },
        ],
      }}
      mobile={
        <ApiKeysMobileList table={table} isLoading={isLoading} now={now} />
      }
      afterTable={
        !isLoading && <ApiKeysStatusSummary rows={table.getRowModel().rows} />
      }
      showMobileBulkActions
      bulkActions={<DataTableBulkActions table={table} />}
    />
  )
}
