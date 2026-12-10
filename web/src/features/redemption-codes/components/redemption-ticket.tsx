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

import { getVisibleCardCells } from '@/components/data-table'

import type { Redemption } from '../types'

export function RedemptionTicket(props: { row: Row<Redemption> }) {
  const cells = getVisibleCardCells(props.row)
  const dates = [cells.created_time, cells.expired_time]
  if (props.row.original.used_user_id) dates.push(cells.used_user_id)
  return (
    <article className='@container/ticket flex h-full min-w-0 flex-col'>
      <header className='flex min-w-0 items-start gap-2.5 px-3.5 pt-3.5'>
        {cells.name && (
          <h3 className='min-w-0 flex-1 text-sm leading-tight'>
            {cells.name.content}
          </h3>
        )}
        <div className='ms-auto flex max-w-[48%] min-w-0 items-start gap-2'>
          <div className='min-w-0 text-end empty:hidden [&_[data-slot=status-badge]]:text-start [&_[data-slot=status-badge]>span:last-child]:wrap-anywhere [&_[data-slot=status-badge]>span:last-child]:whitespace-normal'>
            {cells.status?.content}
          </div>
          <div className='shrink-0 empty:hidden'>{cells.select?.content}</div>
        </div>
      </header>
      <div className='flex min-w-0 flex-1 flex-col gap-2.5 px-3.5 py-2.5'>
        <div className='flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 empty:hidden'>
          {cells.quota && (
            <div className='min-w-0 flex-1 text-xl leading-tight font-semibold tracking-tight wrap-anywhere tabular-nums'>
              <span className='sr-only'>{cells.quota.label} </span>
              {cells.quota.content}
            </div>
          )}
          {cells.id && (
            <span className='text-muted-foreground ms-auto inline-flex items-baseline gap-1 text-xs'>
              <span>{cells.id.label}</span>
              {cells.id.content}
            </span>
          )}
        </div>
        <dl className='grid gap-x-3 gap-y-2 text-sm leading-normal empty:hidden @[16rem]/ticket:grid-cols-2'>
          {dates.map(
            (field) =>
              field && (
                <div key={field.label} className='min-w-0'>
                  <dt className='text-muted-foreground mb-0.5 wrap-anywhere'>
                    {field.label}
                  </dt>
                  <dd className='text-foreground min-w-0 wrap-anywhere tabular-nums'>
                    {field.content}
                  </dd>
                </div>
              )
          )}
        </dl>
      </div>
      <footer className='border-border flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 border-t border-dashed px-3.5 py-2'>
        <div className='min-w-0 flex-1 basis-48 empty:hidden [&_button:first-child]:max-w-full [&_button:first-child]:truncate'>
          {cells.code?.content}
        </div>
        <div className='ms-auto shrink-0 empty:hidden'>
          {cells.actions?.content}
        </div>
      </footer>
    </article>
  )
}
