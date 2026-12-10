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

import { getVisibleCardCells } from '@/components/data-table'

import type { User } from '../types'

export function UserDirectoryCard(props: { row: Row<User> }) {
  const { t } = useTranslation()
  const cells = getVisibleCardCells(props.row)
  const { aff_count, aff_history_quota, inviter_id } = props.row.original
  return (
    <article className='@container/user-entry flex h-full min-w-0 flex-col'>
      <header className='grid min-w-0 gap-2 px-3.5 pt-3.5 pb-2.5'>
        <div className='flex min-w-0 items-start gap-2.5'>
          <div className='min-w-0 flex-1'>{cells.username?.content}</div>
          <div className='flex max-w-[46%] min-w-0 items-start gap-2 pt-1'>
            <div className='min-w-0 text-end empty:hidden [&_[data-slot=status-badge]]:text-start [&_[data-slot=status-badge]>span:last-child]:wrap-anywhere [&_[data-slot=status-badge]>span:last-child]:whitespace-normal'>
              {cells.status?.content}
            </div>
            <div className='shrink-0 empty:hidden'>{cells.select?.content}</div>
          </div>
        </div>
        <div className='text-muted-foreground flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 ps-10.5 text-xs empty:hidden'>
          {cells.role?.content}
          {cells.group?.content}
        </div>
      </header>
      <div className='flex min-w-0 flex-1 flex-col gap-2.5 px-3.5 pb-3'>
        {(cells.quota || cells.created_at) && (
          <dl className='border-border grid gap-2.5 border-t pt-2.5 @[20rem]/user-entry:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]'>
            {cells.quota && (
              <div className='min-w-0'>
                <dt className='text-muted-foreground mb-1 text-xs'>
                  {cells.quota.label}
                </dt>
                <dd>{cells.quota.content}</dd>
              </div>
            )}
            {cells.created_at && (
              <div className='min-w-0'>
                <dt className='sr-only'>{cells.created_at.label}</dt>
                <dd className='text-sm'>{cells.created_at.content}</dd>
              </div>
            )}
          </dl>
        )}
        {cells.invite_info &&
          (Boolean(aff_count) ||
            Boolean(aff_history_quota) ||
            Boolean(inviter_id)) && (
            <dl className='border-border border-t pt-2.5'>
              <dt className='text-muted-foreground mb-1 text-xs'>
                {cells.invite_info.label}
              </dt>
              <dd>{cells.invite_info.content}</dd>
            </dl>
          )}
      </div>
      <footer className='border-border/70 flex flex-wrap items-center justify-between gap-2 border-t px-3.5 py-1.5'>
        {cells.id && (
          <div className='text-muted-foreground flex items-center gap-1.5 text-xs'>
            <span>{t('ID')}</span>
            {cells.id.content}
          </div>
        )}
        <div className='ms-auto'>{cells.actions?.content}</div>
      </footer>
    </article>
  )
}
