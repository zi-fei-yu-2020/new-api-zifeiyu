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
import { flexRender, type Row } from '@tanstack/react-table'
import { memo, useContext } from 'react'
import { useTranslation } from 'react-i18next'

import { GroupBadge } from '@/components/group-badge'
import { StatusBadgeTypeContext } from '@/components/status-badge'
import { cn } from '@/lib/utils'

import { isTagAggregateRow, parseGroupsList } from '../lib'
import type { Channel } from '../types'
import { ChannelPriorityContext } from './channel-priority-context'
import { ChannelRowActionsLayoutContext } from './channel-row-actions-context'
import { useChannels } from './channels-provider'

const SENSITIVE_MASK = '••••'

/**
 * Bespoke channel card for the card view. Reuses every column's existing cell
 * renderer via `flexRender`, so the table's information and interactions are
 * preserved: row selection, provider/multi-key/IO.NET type badge, id,
 * name/remark + warning icons, status (with tooltips), groups, inline
 * priority/weight spinners, balance refresh, response/test times, tag
 * expand-collapse, and the per-row (or per-tag) actions menu.
 */
function ChannelCardComponent({
  row,
  isSelected,
  reorderEnabled = false,
}: {
  row: Row<Channel>
  isSelected: boolean
  reorderEnabled?: boolean
}) {
  const { t } = useTranslation()
  const { sensitiveVisible } = useChannels()
  const priorityControls = useContext(ChannelPriorityContext)
  const isTagRow = isTagAggregateRow(row.original)
  const cells = row.getAllCells()

  const renderCell = (id: string) => {
    const cell = cells.find((c) => c.column.id === id)
    if (!cell || !cell.column.columnDef.cell) {
      return null
    }
    return flexRender(cell.column.columnDef.cell, cell.getContext())
  }

  const groups = parseGroupsList(row.original.group ?? '')

  const reorderCell = reorderEnabled ? renderCell('reorder') : null
  const selectCell = renderCell('select')
  const typeCell = renderCell('type')
  const nameCell = renderCell('name')
  const statusCell = renderCell('status')
  const actionsCell = renderCell('actions')
  const priorityCell = renderCell('priority')
  const weightCell = renderCell('weight')
  const balanceCell = renderCell('balance')
  const responseCell = renderCell('response_time')
  const testCell = renderCell('test_time')

  const labelClass =
    'text-muted-foreground text-xs leading-normal font-medium select-none'
  const routingControls = (
    <div
      key='routing-controls'
      className={cn(
        'channel-card-routing grid grid-cols-2 gap-x-2 gap-y-1.5',
        reorderEnabled && 'bg-muted rounded-md px-2.5 py-2'
      )}
    >
      <div
        data-column-id='priority'
        className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'
      >
        <span className={labelClass}>{t('Priority')}</span>
        {priorityCell}
      </div>
      <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
        <span className={labelClass}>{t('Weight')}</span>
        {weightCell}
      </div>
    </div>
  )

  return (
    <ChannelRowActionsLayoutContext.Provider value='card'>
      <div
        data-state={isSelected ? 'selected' : undefined}
        data-reordering={reorderEnabled || undefined}
        className={cn(
          'channel-card flex h-full min-w-0 flex-col gap-2',
          reorderEnabled && 'cursor-grab select-none active:cursor-grabbing'
        )}
        onPointerDown={(event) => {
          if (!reorderEnabled || !priorityControls || priorityControls.reason) {
            return
          }
          const target = event.target
          if (
            target instanceof Element &&
            target.closest(
              'button, a, input, textarea, select, [role="button"], [role="checkbox"], [role="switch"], [contenteditable="true"]'
            )
          ) {
            return
          }
          priorityControls.start(event, row.original.id)
        }}
      >
        <StatusBadgeTypeContext.Provider value='text'>
          <header className='flex min-w-0 items-start gap-2'>
            {reorderCell}
            {!isTagRow && selectCell && (
              <span className='shrink-0 py-0.5'>{selectCell}</span>
            )}
            <div className='min-w-0 flex-1'>
              <div className='min-w-0 text-sm leading-snug tracking-tight'>
                {nameCell}
              </div>
              <div className='text-muted-foreground mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums'>
                {typeCell}
                {!isTagRow && (
                  <span>
                    #{sensitiveVisible ? row.original.id : SENSITIVE_MASK}
                  </span>
                )}
              </div>
            </div>
            <div className='channel-card-status max-w-[46%] min-w-0 text-end'>
              {statusCell}
            </div>
          </header>
          {reorderEnabled && routingControls}
          <div
            key='diagnostics'
            role='group'
            aria-label={t('Response')}
            className='channel-card-metrics channel-card-diagnostics min-w-0'
          >
            <dl className='grid min-w-0 grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] items-end gap-x-3'>
              <div className='grid min-w-0 gap-1'>
                <dt className={labelClass}>{t('Response')}</dt>
                <dd className='channel-card-response min-w-0'>
                  {responseCell ?? (
                    <span className='text-muted-foreground'>-</span>
                  )}
                </dd>
              </div>
              <div className='grid min-w-0 gap-0.5 pb-0.5 text-end'>
                <dt className={labelClass}>{t('Last Tested')}</dt>
                <dd className='min-w-0 leading-normal [&_[data-slot=status-badge]>span]:wrap-anywhere [&_[data-slot=status-badge]>span]:whitespace-normal'>
                  {testCell ?? <span className='text-muted-foreground'>-</span>}
                </dd>
              </div>
            </dl>
          </div>
          <div
            key='routing-metadata'
            className='channel-card-metrics grid min-w-0 gap-2'
          >
            <div className='min-w-0 tabular-nums [&_[data-slot=status-badge]]:ms-0'>
              {balanceCell}
            </div>
            <dl className='flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5'>
              <dt className={labelClass}>{t('Groups')}</dt>
              <dd className='flex min-w-0 flex-wrap gap-1'>
                {groups.length > 0 ? (
                  groups.map((group) => (
                    <GroupBadge
                      key={group}
                      group={sensitiveVisible ? group : undefined}
                      label={sensitiveVisible ? undefined : SENSITIVE_MASK}
                      type='badge'
                      size='sm'
                    />
                  ))
                ) : (
                  <span className='text-muted-foreground text-sm'>-</span>
                )}
              </dd>
            </dl>
          </div>
          <footer className='mt-auto grid min-w-0 gap-2 border-t border-[color:var(--table-row-border)] pt-2'>
            {!reorderEnabled && routingControls}
            {actionsCell}
          </footer>
        </StatusBadgeTypeContext.Provider>
      </div>
    </ChannelRowActionsLayoutContext.Provider>
  )
}

/**
 * Memoized so each card only re-renders when its own react-table row reference
 * changes, instead of every card re-rendering whenever the parent table state
 * (filters, pagination, sensitive toggle, etc.) updates.
 */
export const ChannelCard = memo(ChannelCardComponent)
