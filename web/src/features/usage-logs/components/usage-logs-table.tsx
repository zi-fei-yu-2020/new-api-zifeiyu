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
import type { ColumnDef } from '@tanstack/react-table'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import {
  DATA_TABLE_VIEW_MODES,
  DataTablePage,
  useDataTable,
  useDataTableViewMode,
} from '@/components/data-table'
import {
  getAdminPlans,
  getSelfSubscriptionFull,
} from '@/features/subscriptions/api'
import { useMediaQuery } from '@/hooks'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import { createServerError } from '@/lib/server-error-message'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

import {
  DEFAULT_LOGS_DATA,
  LOG_TYPE_ALL_VALUE,
  LOG_TYPE_ENUM,
} from '../constants'
import { shouldShowBillingSource } from '../lib/billing-source'
import { useColumnsByCategory } from '../lib/columns'
import { parseLogOther } from '../lib/format'
import { fetchLogsByCategory } from '../lib/utils'
import type { LogCategory } from '../types'
import { CommonLogsFilterBar } from './common-logs-filter-bar'
import { DrawingLogRecord } from './drawing-log-record'
import { TaskLogsFilterBar } from './task-logs-filter-bar'
import { UsageLogsMobileList } from './usage-logs-mobile-card'
import { useLogsViewScope, type LogsViewAccess } from './usage-logs-provider'

import './usage-logs-typography.css'

const route = getRouteApi('/_authenticated/usage-logs/$section')

const logTypeRowTint: Record<number, string> = {
  [LOG_TYPE_ENUM.ERROR]:
    '[--table-row-bg:color-mix(in_oklab,var(--destructive)_3%,var(--card))] [&>td:first-child]:shadow-[inset_3px_0_var(--destructive)]',
  [LOG_TYPE_ENUM.REFUND]: '[&>td:first-child]:shadow-[inset_3px_0_var(--info)]',
}

// A no-output upstream failure is tinted apart from ordinary errors.
const emptyFailureRowTint =
  '[--table-row-bg:color-mix(in_oklab,var(--warning)_5%,var(--card))] [&>td:first-child]:shadow-[inset_3px_0_var(--warning)]'

// Warning tint for logs where a quota conversion saturated (admin-only marker).
// Takes precedence over the per-type tint since it flags a billing anomaly.
const quotaSaturationRowTint =
  '[&>td:first-child]:shadow-[inset_3px_0_var(--warning)]'

function getColumnVisibilityStorageKey(
  logCategory: LogCategory,
  viewAccess: LogsViewAccess
): string {
  return `usage-logs:${logCategory}:${viewAccess}:column-visibility`
}

function deserializeLogTypeFilter(value: unknown): unknown[] {
  // `0` is the legacy "all types" URL sentinel. Normalize it to no filter so
  // requests omit type entirely instead of sending backend type=0.
  if (value === LOG_TYPE_ALL_VALUE || value == null || value === '') return []
  if (Array.isArray(value)) {
    return value.filter((item) => String(item) !== LOG_TYPE_ALL_VALUE)
  }
  return [value]
}

interface UsageLogsTableProps {
  logCategory: LogCategory
}

export function UsageLogsTable({ logCategory }: UsageLogsTableProps) {
  const { t } = useTranslation()
  const getColumnClassName = useCallback(
    (id: string, type: 'header' | 'cell') => {
      const numeric =
        logCategory === 'common' && (id === 'prompt_tokens' || id === 'quota')
      return cn(
        type === 'header' ? 'text-foreground' : 'py-2.5',
        numeric && 'text-end'
      )
    },
    [logCategory]
  )
  const {
    isAdminView: isAdmin,
    isRootView: isRoot,
    viewAccess,
  } = useLogsViewScope()
  const isMobile = useMediaQuery('(max-width: 640px)')
  const [drawingView, setDrawingView] = useDataTableViewMode({
    defaultMode: DATA_TABLE_VIEW_MODES.CARD,
  })
  const searchParams = route.useSearch()
  const userId = useAuthStore((state) => state.auth.user?.id)
  const { data: showBillingSource = false } = useQuery({
    queryKey: ['usage-log-billing-source', isAdmin, userId],
    enabled: logCategory === 'common' && userId != null,
    queryFn: async () => {
      if (isAdmin) {
        const plansResult = await getAdminPlans()
        return shouldShowBillingSource({
          isAdmin,
          plans: plansResult.success ? plansResult.data : undefined,
          subscriptions: undefined,
        })
      }

      const selfResult = await getSelfSubscriptionFull()
      return shouldShowBillingSource({
        isAdmin,
        plans: undefined,
        subscriptions: selfResult.success
          ? selfResult.data?.subscriptions
          : undefined,
      })
    },
  })

  const {
    columnFilters,
    onColumnFiltersChange,
    pagination,
    onPaginationChange,
    ensurePageInRange,
  } = useTableUrlState({
    search: route.useSearch(),
    navigate: route.useNavigate(),
    pagination: { defaultPage: 1, defaultPageSize: isMobile ? 20 : 100 },
    globalFilter: { enabled: false },
    columnFilters: [
      {
        columnId: 'type',
        searchKey: 'type',
        type: 'array' as const,
        deserialize: deserializeLogTypeFilter,
      },
      { columnId: 'model_name', searchKey: 'model', type: 'string' as const },
      { columnId: 'token_name', searchKey: 'token', type: 'string' as const },
      { columnId: 'group', searchKey: 'group', type: 'string' as const },
      ...(isAdmin
        ? [
            {
              columnId: 'channel',
              searchKey: 'channel',
              type: 'string' as const,
            },
            {
              columnId: 'username',
              searchKey: 'username',
              type: 'string' as const,
            },
          ]
        : []),
    ],
  })

  const { data, isLoading, isFetching } = useQuery({
    queryKey: [
      'logs',
      logCategory,
      viewAccess,
      pagination.pageIndex + 1,
      pagination.pageSize,
      columnFilters,
      searchParams,
      t,
    ],
    queryFn: async () => {
      const result = await fetchLogsByCategory({
        logCategory,
        isAdmin,
        page: pagination.pageIndex + 1,
        pageSize: pagination.pageSize,
        searchParams,
        columnFilters,
      })

      if (!result?.success) {
        throw createServerError(result, t('Failed to load logs'))
      }

      return result.data || DEFAULT_LOGS_DATA
    },
    placeholderData: (previousData, previousQuery) => {
      if (
        previousQuery?.queryKey[1] === logCategory &&
        previousQuery.queryKey[2] === viewAccess
      ) {
        return previousData
      }
      return undefined
    },
  })

  const logs = data?.items || []
  const columns = useColumnsByCategory(
    logCategory,
    isAdmin,
    isRoot,
    showBillingSource
  )
  const isLoadingData = isLoading || (isFetching && !data)

  const { table } = useDataTable({
    data: logs as Record<string, unknown>[],
    getRowId: (log) => String(log.id),
    columns: columns as ColumnDef<Record<string, unknown>>[],
    columnFilters,
    columnVisibilityStorageKey: getColumnVisibilityStorageKey(
      logCategory,
      viewAccess
    ),
    pagination,
    enableRowSelection: false,
    onPaginationChange,
    onColumnFiltersChange,
    manualPagination: true,
    manualFiltering: true,
    totalCount: data?.total || 0,
    ensurePageInRange,
  })

  const isCommon = logCategory === 'common'
  const isDrawing = logCategory === 'drawing'
  const emptyTitle = t('No Logs Found')
  const emptyDescription = isCommon
    ? t(
        'No usage logs available. Logs will appear here once API calls are made.'
      )
    : undefined

  return (
    <DataTablePage
      table={table}
      integrated
      className='@container/logs h-full'
      paginationInFooter
      compactPagination={isMobile && isCommon}
      columns={columns as ColumnDef<Record<string, unknown>>[]}
      isLoading={isLoadingData}
      isFetching={isFetching}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      skeletonKeyPrefix='usage-log-skeleton'
      applyHeaderSize
      getColumnClassName={getColumnClassName}
      tableClassName={isCommon ? 'common-usage-log-table' : undefined}
      enableCardView={isDrawing && !isMobile}
      viewMode={drawingView}
      cardGridClassName='grid grid-cols-1 gap-3 p-3 @min-[50rem]/logs:grid-cols-2 [&>[data-slot=data-table-card]]:px-3.5 [&>[data-slot=data-table-card]]:py-3'
      renderCard={(row) => <DrawingLogRecord row={row} />}
      mobile={
        <UsageLogsMobileList
          table={table}
          isLoading={isLoadingData}
          logCategory={logCategory}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
        />
      }
      toolbar={
        isCommon ? (
          <CommonLogsFilterBar table={table} />
        ) : (
          <TaskLogsFilterBar
            table={table}
            logCategory={logCategory}
            drawingView={isDrawing && !isMobile ? drawingView : undefined}
            onDrawingViewChange={setDrawingView}
          />
        )
      }
      getRowClassName={(row) => {
        if (!isCommon) return
        const other = parseLogOther((row.original.other as string) ?? '')
        if (isAdmin && other?.admin_info?.quota_saturation) {
          return quotaSaturationRowTint
        }
        if (other?.empty_failure) {
          return emptyFailureRowTint
        }
        const logType = row.original.type
        return typeof logType === 'number' ? logTypeRowTint[logType] : undefined
      }}
    />
  )
}
