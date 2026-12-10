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
import { useTranslation } from 'react-i18next'

import { StaticDataTable } from '@/components/data-table'
import { EmptyState } from '@/components/empty-state'
import { GroupBadge } from '@/components/group-badge'
import { StatusBadge } from '@/components/status-badge'

import type { Model } from '../types'
import { ModelSquareStatus } from './model-square-status'

export function ModelConnections(props: { model: Model }) {
  const { t } = useTranslation()
  return (
    <div className='@container/connections flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-auto px-4 py-3 sm:gap-4 sm:px-6'>
      <div className='bg-secondary/30 flex min-w-0 shrink-0 flex-col gap-2 rounded-lg border p-3'>
        <ModelSquareStatus model={props.model} detail />
        <p className='text-muted-foreground text-xs leading-relaxed'>
          {t(
            'Channel availability and group access are derived from enabled channels. Importing metadata does not create a callable channel.'
          )}
        </p>
      </div>
      <div className='grid min-w-0 shrink-0 items-start gap-3 @min-[38rem]/connections:grid-cols-[minmax(0,1.4fr)_minmax(12rem,1fr)]'>
        <section className='bg-card min-w-0 overflow-hidden rounded-lg border'>
          <h3 className='bg-muted/40 border-b px-3 py-2.5 text-sm font-semibold'>
            {t('Bound Channels')}
          </h3>
          {props.model.bound_channels?.length ? (
            <StaticDataTable
              className='rounded-none border-0'
              data={props.model.bound_channels}
              columns={[
                {
                  id: 'name',
                  header: t('Channel'),
                  cellClassName: 'wrap-anywhere whitespace-normal',
                  cell: (channel) => channel.name,
                },
                {
                  id: 'type',
                  header: t('Type'),
                  cell: (channel) => channel.type,
                },
              ]}
            />
          ) : (
            <EmptyState
              title={t('No available channels')}
              className='min-h-24'
            />
          )}
        </section>
        <div className='bg-card divide-border min-w-0 divide-y rounded-lg border'>
          <section className='flex min-w-0 flex-col gap-2 p-3'>
            <h3 className='text-sm font-semibold'>{t('Enable Groups')}</h3>
            <div className='flex min-w-0 flex-wrap gap-1.5'>
              {props.model.enable_groups?.map((group) => (
                <GroupBadge key={group} group={group} />
              ))}
              {!props.model.enable_groups?.length && (
                <span className='text-muted-foreground text-sm'>
                  {t('No enabled groups')}
                </span>
              )}
            </div>
          </section>
          <section className='flex min-w-0 flex-col gap-2 p-3'>
            <h3 className='text-sm font-semibold'>
              {t('Supported endpoints')}
            </h3>
            <div className='flex min-w-0 flex-wrap gap-1.5'>
              {props.model.supported_endpoints?.map((endpoint) => (
                <StatusBadge
                  key={endpoint}
                  variant='neutral'
                  label={endpoint}
                />
              ))}
              {!props.model.supported_endpoints?.length && (
                <span className='text-muted-foreground text-sm'>
                  {t('No endpoints inferred from channels')}
                </span>
              )}
            </div>
          </section>
          {props.model.name_rule !== 0 && (
            <section className='flex min-w-0 flex-col gap-2 p-3'>
              <h3 className='text-sm font-semibold'>{t('Matched models')}</h3>
              <div className='flex min-w-0 flex-wrap gap-1.5'>
                {props.model.matched_models?.map((name) => (
                  <StatusBadge key={name} variant='neutral' label={name} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
