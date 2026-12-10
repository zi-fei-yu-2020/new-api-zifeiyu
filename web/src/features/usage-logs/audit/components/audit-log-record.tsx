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
import type { Row } from '@tanstack/react-table'
import { useTranslation } from 'react-i18next'

import {
  LogRecordField,
  LogRecordValue,
} from '../../components/log-record-field'
import type { AuditLog } from '../api'

export function AuditLogRecord(props: {
  row: Row<AuditLog>
  isMobile: boolean
}) {
  const { t } = useTranslation()
  const cells = new Map(
    props.row.getVisibleCells().map((cell) => [cell.column.id, cell])
  )
  const time = cells.get('created_at')
  const outcome = cells.get('success')
  const event = cells.get('event')
  const actor = cells.get('username')
  const request = ['method', 'route', 'status', 'ip'].some((id) =>
    cells.has(id)
  )
  const client = props.isMobile ? undefined : cells.get('user_agent')
  const hasSummary = Boolean(event || actor || request || client)

  return (
    <article className='grid min-w-0 gap-2.5 @min-[44rem]/audit:grid-cols-[9rem_minmax(0,1fr)_auto] @min-[44rem]/audit:items-start @min-[44rem]/audit:gap-5'>
      <div className='col-start-1 flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 @min-[44rem]/audit:flex-col @min-[44rem]/audit:items-start'>
        <LogRecordValue cell={time} className='text-muted-foreground text-xs' />
        <LogRecordValue cell={outcome} />
      </div>
      {hasSummary && (
        <div className='grid min-w-0 gap-2.5'>
          <LogRecordValue cell={event} className='text-sm font-medium' />
          {(actor || request || client) && (
            <dl className='border-border grid min-w-0 grid-cols-2 gap-x-3 gap-y-2 border-s-2 ps-2.5 sm:flex sm:flex-wrap sm:gap-x-4'>
              <LogRecordField label={t('Username')} cell={actor} />
              <LogRecordField label={t('Method')} cell={cells.get('method')} />
              <LogRecordField
                label={t('Route')}
                cell={cells.get('route')}
                className='col-span-2 max-w-full'
              />
              <LogRecordField label='HTTP' cell={cells.get('status')} />
              <LogRecordField label='IP' cell={cells.get('ip')} />
              <LogRecordField label={t('Client')} cell={client} />
            </dl>
          )}
        </div>
      )}
      <LogRecordValue
        cell={cells.get('details')}
        className='flex justify-start @min-[44rem]/audit:col-start-3 @min-[44rem]/audit:row-start-1 @min-[44rem]/audit:justify-end'
      />
    </article>
  )
}
