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
import { isAxiosError } from 'axios'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  DATA_TABLE_VIEW_MODES,
  DataTablePage,
  DataTableViewModeToggle,
  useDataTable,
  useDataTableViewMode,
} from '@/components/data-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useMediaQuery } from '@/hooks'
import { requireServerSuccess } from '@/lib/server-error-message'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'

import { getAuditLogs, type AuditFilters, type AuditLog } from '../api'
import { useAuditLogColumns } from './audit-log-columns'
import { AuditLogFilterBar } from './audit-log-filter-bar'
import { AuditLogRecord } from './audit-log-record'

const EMPTY_LOGS: AuditLog[] = []

export function AuditLogViewer(props: {
  scope: 'all' | 'self'
  accessOnly?: boolean
  currentTokenRef?: string
  // The token scope the viewer opens with and returns to on reset.
  defaultTokenScope?: 'all' | 'current'
  onAccessDenied?: () => Promise<void>
}) {
  const { t } = useTranslation()
  const userId = useAuthStore((state) => state.auth.user?.id)
  const isMobile = useMediaQuery('(max-width: 640px)')
  const [desktopView, setDesktopView] = useDataTableViewMode({
    defaultMode: DATA_TABLE_VIEW_MODES.CARD,
  })
  const viewMode = isMobile ? DATA_TABLE_VIEW_MODES.CARD : desktopView
  const showRecords =
    !props.accessOnly && viewMode === DATA_TABLE_VIEW_MODES.CARD
  const [filters, setFilters] = useState<AuditFilters>({ p: 1, page_size: 20 })
  const defaultTokenScope = props.defaultTokenScope ?? 'all'
  const [tokenScope, setTokenScope] = useState<string>(defaultTokenScope)
  const params = { ...filters }
  if (props.accessOnly) params.category = 'access_token'
  if (tokenScope === 'current') params.token_ref = props.currentTokenRef
  if (tokenScope === 'historical') {
    params.exclude_token_ref = props.currentTokenRef
  }
  const canQuery =
    tokenScope === 'all' ||
    (props.currentTokenRef !== undefined &&
      (tokenScope === 'historical' || !!props.currentTokenRef))
  const invalidRange =
    filters.start_timestamp !== undefined &&
    filters.end_timestamp !== undefined &&
    filters.start_timestamp > filters.end_timestamp
  const query = useQuery({
    queryKey: ['audit', userId, props.scope, params],
    queryFn: async () =>
      requireServerSuccess(await getAuditLogs(props.scope, params)),
    enabled: canQuery && !invalidRange,
    retry: false,
  })
  const accessDenied =
    props.scope === 'all' &&
    isAxiosError(query.error) &&
    query.error.response?.status === 403
  const onAccessDenied = props.onAccessDenied
  useEffect(() => {
    if (accessDenied) void onAccessDenied?.()
  }, [accessDenied, onAccessDenied])
  const columns = useAuditLogColumns(props.accessOnly)
  const { table } = useDataTable({
    columns,
    data:
      canQuery && !query.isError
        ? (query.data?.items ?? EMPTY_LOGS)
        : EMPTY_LOGS,
    getRowId: (entry) => entry.event_id,
    totalCount: query.isError ? 0 : (query.data?.total ?? 0),
    pagination: { pageIndex: filters.p - 1, pageSize: filters.page_size },
    onPaginationChange: (updater) => {
      if (query.isFetching || query.isError || invalidRange || !canQuery) return
      setFilters((previous) => {
        const current = {
          pageIndex: previous.p - 1,
          pageSize: previous.page_size,
        }
        const next = typeof updater === 'function' ? updater(current) : updater
        return {
          ...previous,
          p: next.pageSize === previous.page_size ? next.pageIndex + 1 : 1,
          page_size: next.pageSize,
        }
      })
    },
    enableRowSelection: false,
    enableSorting: false,
    manualFiltering: true,
    manualPagination: true,
  })
  const update = (patch: Partial<AuditFilters>) =>
    setFilters((previous) => ({ ...previous, ...patch, p: 1 }))

  return (
    <div className='flex h-full min-h-0 flex-col'>
      <DataTablePage
        table={table}
        columns={columns}
        isLoading={query.isPending && canQuery && !invalidRange}
        isFetching={query.isFetching}
        emptyTitle={
          query.isError ? t('Failed to load audit records') : t('No records')
        }
        hideMobile={props.accessOnly}
        integrated={!props.accessOnly}
        enableCardView={!props.accessOnly}
        viewMode={viewMode}
        renderCard={(row) => <AuditLogRecord row={row} isMobile={isMobile} />}
        cardGridClassName='grid'
        getRowClassName={
          showRecords
            ? (row) =>
                cn(
                  'rounded-none border-0 border-b border-s-2 border-s-transparent px-3 py-3.5 last:border-b-0 sm:px-4',
                  row.original.success === false && 'border-s-destructive'
                )
            : undefined
        }
        paginationInFooter={!props.accessOnly}
        className='@container/audit h-auto min-h-0 flex-1'
        applyHeaderSize
        getColumnClassName={(id, type) =>
          cn(
            type === 'header' ? 'text-foreground' : 'py-2',
            id === 'status' && 'text-end'
          )
        }
        toolbar={
          <div className='grid min-w-0 shrink-0 gap-2'>
            <AuditLogFilterBar
              table={table}
              filters={filters}
              onChange={update}
              scope={props.scope}
              accessOnly={props.accessOnly}
              tokenScope={tokenScope}
              defaultTokenScope={defaultTokenScope}
              currentTokenRef={props.currentTokenRef}
              actionEnd={
                !props.accessOnly &&
                !isMobile && (
                  <DataTableViewModeToggle
                    value={desktopView}
                    onChange={setDesktopView}
                  />
                )
              }
              onTokenScopeChange={(value) => {
                setTokenScope(value)
                update({})
              }}
              isFetching={query.isFetching}
              onSearch={() => {
                if (!invalidRange && canQuery) void query.refetch()
              }}
              onReset={() => {
                setTokenScope(defaultTokenScope)
                setFilters({ p: 1, page_size: filters.page_size })
              }}
            />
            {invalidRange && (
              <Alert variant='destructive'>
                <AlertDescription>
                  {t('End time must be after start time')}
                </AlertDescription>
              </Alert>
            )}
            {query.isError && (
              <Alert variant='destructive'>
                <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
                  <span>{t('Failed to load audit records')}</span>
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() => void query.refetch()}
                  >
                    {t('Retry')}
                  </Button>
                </AlertDescription>
              </Alert>
            )}
          </div>
        }
      />
    </div>
  )
}
